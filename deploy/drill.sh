#!/usr/bin/env bash
# Only on disposable GitHub-hosted CI. Never run on the VPS.
set -euo pipefail
[[ "${GITHUB_ACTIONS:-}" == true && "${RUNNER_ENVIRONMENT:-}" == github-hosted ]] || { echo "Disposable CI only"; exit 2; }
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
infra="$work/infra"
git clone --quiet https://github.com/peppa2k3/infra-deploy.git "$infra"
git -C "$infra" checkout --quiet --detach a8e19bb47a7208950d1e11dfab6aeb8e3b6fd4c7
if [[ ! -x /usr/sbin/sshd ]]; then
  sudo apt-get update -qq
  sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq openssh-server
fi
sudo install -d -m 0755 /run/sshd
sudo ssh-keygen -A
if sudo test -f /etc/sudoers.d/runner && sudo test ! -L /etc/sudoers.d/runner; then sudo chmod 0440 /etc/sudoers.d/runner; fi
sudo /usr/sbin/visudo -c
ssh-keygen -q -t ed25519 -N '' -f "$work/pilot"
ssh-keygen -q -t ed25519 -N '' -f "$work/profile"
sudo /usr/bin/python3 -I "$infra/scripts/bootstrap_pilot.py" --public-key "$work/pilot.pub" --apply
cmd=(sudo /usr/bin/python3 -I deploy/enroll_staging.py --infra-dir "$infra" --public-key "$work/profile.pub" --owner-email test@example.com)
"${cmd[@]}"
! getent passwd infra-ci-profile
"${cmd[@]}" --apply
"${cmd[@]}" --apply
sudo -u infra-ci-profile sudo -n /usr/local/sbin/infra-deploy-host personal-profile staging <<'JSON' | python3 -c 'import sys,json; assert json.load(sys.stdin)["current"] is None'
{"version":1,"app":"personal-profile","environment":"staging","operation":"status"}
JSON
if sudo -u infra-ci-profile sudo -n /usr/local/sbin/infra-deploy-host pilot staging </dev/null; then
  echo "Profile key can reach pilot!" >&2; exit 1
fi
# Local registry in the disposable runner allows testing the exact digest protocol.
docker run -d --name profile-drill-registry -p 127.0.0.1:5000:5000 registry:2 >/dev/null
for _ in $(seq 1 30); do curl -fsS http://127.0.0.1:5000/v2/ >/dev/null 2>&1 && break; sleep 1; done
curl -fsS http://127.0.0.1:5000/v2/ >/dev/null
docker build -t localhost:5000/profile/web:a .
docker build -t localhost:5000/profile/migrate:a -f deploy/Dockerfile.migrate .
docker push localhost:5000/profile/web:a >/dev/null
docker push localhost:5000/profile/migrate:a >/dev/null
printf '%s\n' 'FROM localhost:5000/profile/web:a' 'LABEL ci.profile.drill=b' | docker build -t localhost:5000/profile/web:b -
printf '%s\n' 'FROM localhost:5000/profile/migrate:a' 'LABEL ci.profile.drill=b' | docker build -t localhost:5000/profile/migrate:b -
for service in web migrate; do
  for tag in a b; do
    docker push "localhost:5000/profile/$service:$tag" >/dev/null
    docker image inspect --format '{{json .RepoDigests}}' "localhost:5000/profile/$service:$tag" > "$work/$service-$tag.json"
  done
done
# Only on disposable CI: swap manifest registry to local registry, never live server.
sudo python3 - <<'PY'
import json
from pathlib import Path
p=Path("/etc/infra-deploy/apps/personal-profile/staging/manifest.json")
d=json.loads(p.read_text())
for svc in ("web","migrate"): d["images"][svc]["repository"]="localhost:5000/profile/"+svc
p.write_text(json.dumps(d))
PY
python3 - "$work" <<'PY'
import json,sys
from pathlib import Path
p=Path(sys.argv[1])
for tag, release in (("a","a"*40),("b","b"*40)):
    refs = {svc: next(ref for ref in json.loads((p/f"{svc}-{tag}.json").read_text()) if ref.startswith(f"localhost:5000/profile/{svc}@sha256:")) for svc in ("web","migrate")}
    (p/f"{tag}.json").write_text(json.dumps({"version":1,"app":"personal-profile","environment":"staging","operation":"deploy","release":release,"images":refs}))
PY
deploy=(sudo -u infra-ci-profile sudo -n /usr/local/sbin/infra-deploy-host personal-profile staging)
"${deploy[@]}" <"$work/a.json" | python3 -c 'import json,sys; d=json.load(sys.stdin); assert d["status"]=="healthy" and d["current"]["release"]=="a"*40'
pg="$(docker ps -q --filter label=com.docker.compose.project=infra-personal-profile-staging --filter label=com.docker.compose.service=db)"
[[ -n "$pg" ]]
docker exec "$pg" psql -U platform -d platform -v ON_ERROR_STOP=1 -c "UPDATE profile SET name='CI persistence' WHERE id=1" >/dev/null
# Create a disposable owner via the same tools image and runtime config.
# Never print runtime.env; password is fixture only and discarded with runner.
sudo env OWNER_PASSWORD='disposable-ci-owner-password' docker compose --project-name infra-personal-profile-staging \
  --project-directory /etc/infra-deploy/apps/personal-profile/staging \
  -f /etc/infra-deploy/apps/personal-profile/staging/compose.yml \
  --env-file /etc/infra-deploy/apps/personal-profile/staging/runtime.env \
  --env-file /var/lib/infra-deploy/personal-profile/staging/release.env \
  run --rm --no-deps -e OWNER_PASSWORD migrate npm run owner
"${deploy[@]}" <"$work/b.json" | python3 -c 'import json,sys; d=json.load(sys.stdin); assert d["status"]=="healthy" and d["current"]["release"]=="b"*40 and d["previous"]["release"]=="a"*40'
printf '%s' '{"version":1,"app":"personal-profile","environment":"staging","operation":"rollback"}' | "${deploy[@]}" | python3 -c 'import json,sys; d=json.load(sys.stdin); assert d["status"]=="healthy" and d["current"]["release"]=="a"*40 and d["previous"]["release"]=="b"*40'
curl -fsS http://127.0.0.1:19082/health | python3 -c 'import json,sys; assert json.load(sys.stdin)["ok"] is True'
[[ "$(docker exec "$pg" psql -U platform -d platform -Atc 'select name from profile where id=1')" == "CI persistence" ]]
[[ "$(docker exec "$pg" psql -U platform -d platform -Atc 'select count(*) from "user"')" == "1" ]]
echo "PASS: actual profile enroll, scoped sudo, Postgres migration, owner, deploy A/B and rollback with persisted data."
