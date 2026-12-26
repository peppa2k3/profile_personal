#!/usr/bin/env python3
"""Admin-only enrollment of personal-profile/staging using the already installed infra-deploy v1 controller."""
import argparse
import hashlib
import importlib.util
import json
import os
import pwd
import re
import secrets
import shutil
import socket
import stat
import subprocess
import sys
import tempfile
from pathlib import Path

# -I does not add the script directory. Both code files must be reviewed at the pinned app revision.
# Running as root from an admin checkout must not leave root-owned bytecode behind.
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from staging_config import APP, ENVIRONMENT, USER, PROJECT, PORT, config, bytes_json

INFRA_SHA = "a8e19bb47a7208950d1e11dfab6aeb8e3b6fd4c7"
ROOT = Path("/etc/infra-deploy")
HOME = Path("/var/lib") / USER
CONF = ROOT / "apps" / APP / ENVIRONMENT
STATE = Path("/var/lib/infra-deploy")
MARKER = STATE / "personal-profile-staging-enrollment.json"
SUDOERS = Path("/etc/sudoers.d") / USER
EMAIL = re.compile(r"[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9.-]{1,190}\.[A-Za-z]{2,63}\Z")


def load_helpers(infra):
    # The operator pins and reviews the same infra repo used to enroll the pilot.
    output = subprocess.check_output(["/usr/bin/git", "-c", f"safe.directory={infra}", "-C", str(infra),
                                      "rev-parse", "HEAD"], text=True).strip()
    if output != INFRA_SHA:
        raise ValueError(f"infra-deploy checkout must be {INFRA_SHA}")
    path = infra / "scripts/bootstrap_pilot.py"
    # Refuse altered tracked helper/controller code before importing as root.
    for file in ("scripts/bootstrap_pilot.py", "infra_deploy/__init__.py", "infra_deploy/protocol.py",
                 "infra_deploy/engine.py", "infra_deploy/host.py", "bin/infra-deploy-host", "bin/infra-deploy-key"):
        original = subprocess.check_output(["/usr/bin/git", "-c", f"safe.directory={infra}", "-C", str(infra),
                                            "show", f"{INFRA_SHA}:{file}"])
        if (infra / file).is_symlink() or (infra / file).read_bytes() != original:
            raise ValueError("Modified infra controller/helper file; use a clean checkout")
    spec = importlib.util.spec_from_file_location("infra_pilot_helpers", path)
    helper = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(helper)
    return helper


def bootstrap(o):
    if os.geteuid() != 0:
        raise ValueError("Run reviewed script as administrator using sudo")
    h = load_helpers(o.infra_dir.resolve())
    compose, manifest, origin = config(o.domain, o.network, o.entrypoint, o.resolver, o.port)
    if not EMAIL.fullmatch(o.owner_email):
        raise ValueError("Invalid owner email")
    with o.public_key.open("rb") as file:
        key = h.public_key(file.read(4097))
    # Do not modify the shared controller. Require exact files from the verified pilot revision.
    for path, (content, mode) in h.controller_files().items():
        h.need(h.verify_file(path, content, mode), "Installed infra-deploy controller missing")
    for path in (ROOT, ROOT / "apps", ROOT / "docker", STATE):
        h.need(h.check_dir(path, private=path in (ROOT / "docker", STATE)), "Missing pilot infrastructure")
    marker = bytes_json({"version": 1, "project": PROJECT, "account": USER, "origin": origin,
                         "owner_email": o.owner_email.lower(), "public_key_sha256": hashlib.sha256(key.encode()).hexdigest(),
                         "compose_sha256": hashlib.sha256(bytes_json(compose)).hexdigest()})
    registered = h.verify_file(MARKER, marker, 0o600)
    dirs = [(CONF.parent, 0o755), (CONF, 0o755), (HOME, 0o755), (HOME / ".ssh", 0o755)]
    for path, _ in dirs:
        h.check_parents(path)
        h.check_dir(path)
    try:
        account = pwd.getpwnam(USER)
    except KeyError:
        account = None
    if account is not None:
        h.need(registered and account.pw_uid != 0 and account.pw_dir == str(HOME) and account.pw_shell == "/bin/sh",
               "Unexpected existing account; no reuse")
        h.need(h.run(["/usr/bin/id", "-Gn", USER]).split() == [USER], "Unexpected account groups")
        h.need(h.run(["/usr/bin/passwd", "-S", USER]).split()[1] in ("L", "LK"), "Account not password-locked")
    if not registered:
        h.need(not CONF.exists() and not HOME.exists(), "Existing app or account directory; no adoption")
        for command in (["ps", "-aq"], ["volume", "ls", "-q"], ["network", "ls", "-q"]):
            h.need(not h.run(["/usr/bin/docker", *command, "--filter", f"label=com.docker.compose.project={PROJECT}"]),
                   "Existing project resources; no adoption")
    authorized = f'restrict,command="/usr/local/sbin/infra-deploy-key {APP} {ENVIRONMENT}" {key} {USER}\n'.encode()
    sudoers = f"{USER} ALL=(root) NOPASSWD: /usr/local/sbin/infra-deploy-host {APP} {ENVIRONMENT}\n".encode()
    files = {CONF / "compose.yml": (bytes_json(compose), 0o644),
             CONF / "manifest.json": (bytes_json(manifest), 0o644),
             HOME / ".ssh/authorized_keys": (authorized, 0o644), SUDOERS: (sudoers, 0o440)}
    for path, (data, mode) in files.items():
        h.verify_file(path, data, mode)
    runtime = CONF / "runtime.env"
    if runtime.exists() or runtime.is_symlink():
        h.need(registered and stat.S_IMODE(runtime.lstat().st_mode) == 0o600 and stat.S_ISREG(runtime.lstat().st_mode)
               and runtime.lstat().st_uid == 0, "Unsafe runtime configuration")
        # Keep original secrets on identical enrollment retry. Reject manual changes.
        values = dict(line.split("=", 1) for line in runtime.read_text().splitlines())
        h.need(set(values) == {"SITE_URL","OWNER_EMAIL","POSTGRES_PASSWORD","BETTER_AUTH_SECRET"}
               and values["SITE_URL"] == origin and values["OWNER_EMAIL"] == o.owner_email.lower()
               and all(re.fullmatch(r"[0-9a-f]{64}", values[x]) for x in ("POSTGRES_PASSWORD","BETTER_AUTH_SECRET")),
               "Runtime configuration differs; operator review required")
        runtime_data = runtime.read_bytes()
    else:
        runtime_data = (f"SITE_URL={origin}\nOWNER_EMAIL={o.owner_email.lower()}\n"
                        f"POSTGRES_PASSWORD={secrets.token_hex(32)}\nBETTER_AUTH_SECRET={secrets.token_hex(32)}\n").encode()
    h.check_engine_version(h.run(["/usr/bin/docker", "version", "--format", "{{.Server.Version}}"]))
    h.run(["/usr/bin/docker", "compose", "version"])
    if not registered:
        h.preflight_port(o.port)
        h.need(not re.search(rf":{o.port}->",h.run(["/usr/bin/docker","ps","--format","{{.Ports}}"])), "Port already published")
    h.need(shutil.disk_usage("/").free >= 4096 * 1024 * 1024, "Need at least 4 GiB free disk")
    if o.domain:
        h.run(["/usr/bin/docker", "network", "inspect", o.network])
        # A name collision must not give this app the route of an existing container.
        for ident in h.run(["/usr/bin/docker", "ps", "-aq"]).split():
            labels = json.loads(h.run(["/usr/bin/docker", "inspect", "--format", "{{json .Config.Labels}}", ident])) or {}
            if labels.get("com.docker.compose.project") == PROJECT:
                continue
            h.need(not any(o.domain.lower() in str(v).lower() or k.startswith(f"traefik.http.routers.{PROJECT}.")
                           for k,v in labels.items() if k.startswith("traefik.http.routers.")),
                   "Existing Docker router may use the requested hostname; operator review required")
    ssh_check = ["/usr/sbin/sshd", "-T", "-C", f"user={USER},host={socket.gethostname()},addr=127.0.0.1"]
    h.check_ssh(h.run(ssh_check))
    h.run(["/usr/sbin/visudo", "-c"])
    with tempfile.NamedTemporaryFile(prefix="infra-profile-sudoers-") as tmp:
        tmp.write(sudoers); tmp.flush(); os.fchmod(tmp.fileno(), 0o440)
        h.run(["/usr/sbin/visudo", "-cf", tmp.name])
    print(f"PLAN: {PROJECT}, {origin}, account {USER}; new database volume only. No changes to SSH daemon, existing containers or DNS.")
    if not o.apply:
        print("DRY RUN PASS. Rerun with --apply after review.")
        return
    # Marker first, so identical retry after partial setup can recover without adopting an unrelated account.
    h.install_file(MARKER, marker, 0o600)
    for path, mode in dirs:
        h.ensure_dir(path, mode)
    if account is None:
        h.run(["/usr/sbin/useradd", "--system", "--user-group", "--no-create-home", "--home-dir", str(HOME),
               "--shell", "/bin/sh", USER])
        h.need(h.run(["/usr/bin/id", "-Gn", USER]).split() == [USER], "Unexpected new account groups")
        h.need(h.run(["/usr/bin/passwd", "-S", USER]).split()[1] in ("L", "LK"), "New account not locked")
    for path,(data,mode) in {**files, runtime: (runtime_data, 0o600)}.items():
        h.install_file(path,data,mode)
    h.run(["/usr/sbin/visudo","-c"])
    h.check_ssh(h.run(ssh_check))
    h.need(f"/usr/local/sbin/infra-deploy-host {APP} {ENVIRONMENT}" in h.run(["/usr/bin/sudo","-l","-U",USER]),
           "Sudo policy not effective")
    print(f"BOOTSTRAP PASS: SSH user {USER}; configure profile_personal staging secrets.")


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--infra-dir", type=Path, required=True)
    p.add_argument("--public-key", type=Path, required=True)
    p.add_argument("--owner-email", required=True)
    p.add_argument("--domain")
    p.add_argument("--network")
    p.add_argument("--entrypoint")
    p.add_argument("--resolver")
    p.add_argument("--port", type=int, default=PORT)
    p.add_argument("--apply", action="store_true")
    try:
        bootstrap(p.parse_args())
    except (ValueError, OSError, subprocess.SubprocessError) as exc:
        p.exit(1, f"Enrollment refused: {exc}\n")
    except Exception as exc:
        # Infra helper's Refused is not a public dependency; it contains safe diagnostics only.
        if type(exc).__name__ == "Refused":
            p.exit(1, f"Enrollment refused: {exc}\n")
        raise

if __name__ == "__main__":
    main()
