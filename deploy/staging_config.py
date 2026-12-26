"""Fixed staging configuration; no production or existing stack adoption."""
import json
import re

APP = "personal-profile"
ENVIRONMENT = "staging"
USER = "infra-ci-profile"
PROJECT = "infra-personal-profile-staging"
WEB_REPO = "ghcr.io/peppa2k3/profile_personal/web"
MIGRATE_REPO = "ghcr.io/peppa2k3/profile_personal/migrate"
POSTGRES = "docker.io/library/postgres@sha256:b05ed042e6779f57c6a9b67eb475035c254a7ac8b6dfb1280491aa5bd83da3b8"
PORT = 19082
IDENT = re.compile(r"[A-Za-z0-9][A-Za-z0-9_-]{0,63}\Z")
DOMAIN = re.compile(r"(?=.{1,253}\Z)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?\Z")


def config(domain=None, network=None, entrypoint=None, resolver=None, port=PORT):
    if type(port) is not int or not 18000 <= port <= 29999:
        raise ValueError("Invalid staging loopback port")
    if domain:
        if not DOMAIN.fullmatch(domain) or not all(IDENT.fullmatch(x or "") for x in (network, entrypoint, resolver)):
            raise ValueError("HTTPS requires a hostname and existing proxy network, entrypoint, resolver")
    elif any((network, entrypoint, resolver)):
        raise ValueError("Proxy configuration requires an HTTPS domain")
    origin = f"https://{domain}" if domain else f"http://127.0.0.1:{port}"
    logging = {"driver": "json-file", "options": {"max-size": "10m", "max-file": "3"}}
    common = {
        "environment": {
            "DATABASE_URL": "postgres://platform:${POSTGRES_PASSWORD:?missing DB password}@db:5432/platform",
            "SITE_URL": "${SITE_URL:?missing SITE_URL}",
            "OWNER_EMAIL": "${OWNER_EMAIL:?missing OWNER_EMAIL}",
            "BETTER_AUTH_SECRET": "${BETTER_AUTH_SECRET:?missing auth secret}",
        },
        "security_opt": ["no-new-privileges:true"],
        "networks": ["app"],
        "logging": logging,
    }
    db = {
        "image": POSTGRES,
        "environment": {
            "POSTGRES_DB": "platform",
            "POSTGRES_USER": "platform",
            "POSTGRES_PASSWORD": "${POSTGRES_PASSWORD:?missing DB password}",
        },
        "command": ["postgres", "-c", "shared_buffers=64MB", "-c", "max_connections=20"],
        "volumes": ["data:/var/lib/postgresql/data"],
        "networks": ["app"],
        "healthcheck": {"test": ["CMD-SHELL", "pg_isready -U platform -d platform"], "interval": "5s", "timeout": "3s", "retries": 20},
        "restart": "unless-stopped",
        "mem_limit": "320m", "cpus": 0.5, "pids_limit": 128, "logging": logging,
        "security_opt": ["no-new-privileges:true"],
    }
    migrate = {
        **common, "image": "${DEPLOY_IMAGE_MIGRATE:?missing migration digest}",
        "depends_on": {"db": {"condition": "service_healthy"}},
        "restart": "no", "mem_limit": "384m", "cpus": 0.5, "pids_limit": 128,
    }
    web = {
        **common, "image": "${DEPLOY_IMAGE_WEB:?missing web digest}",
        "depends_on": {"migrate": {"condition": "service_completed_successfully"}},
        "restart": "unless-stopped", "mem_limit": "512m", "cpus": 0.75, "pids_limit": 128,
        "ports": [f"127.0.0.1:{port}:3000"],
        "healthcheck": {"test": ["CMD", "node", "-e", "fetch('http://127.0.0.1:3000/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"],
                        "interval": "10s", "timeout": "6s", "retries": 12, "start_period": "15s"},
    }
    networks = {"app": {"driver": "bridge"}}
    if domain:
        router = PROJECT
        web["networks"] = ["app", "proxy"]
        web["labels"] = {
            "traefik.enable": "true",
            "traefik.docker.network": network,
            f"traefik.http.routers.{router}.rule": f"Host(`{domain}`)",
            f"traefik.http.routers.{router}.entrypoints": entrypoint,
            f"traefik.http.routers.{router}.tls": "true",
            f"traefik.http.routers.{router}.tls.certresolver": resolver,
            f"traefik.http.routers.{router}.service": router,
            f"traefik.http.services.{router}.loadbalancer.server.port": "3000",
            f"traefik.http.routers.{router}.middlewares": router,
            f"traefik.http.middlewares.{router}.headers.customresponseheaders.X-Robots-Tag": "noindex, nofollow",
        }
        networks["proxy"] = {"external": True, "name": network}
    # Never expose the database or migration service through Traefik.
    db["labels"] = {"traefik.enable": "false"}
    migrate["labels"] = {"traefik.enable": "false"}
    if not domain:
        web["labels"] = {"traefik.enable": "false"}
    compose = {"services": {"db": db, "migrate": migrate, "web": web},
               "volumes": {"data": {}}, "networks": networks}
    manifest = {
        "version": 1,
        "images": {"web": {"repository": WEB_REPO, "variable": "DEPLOY_IMAGE_WEB"},
                   "migrate": {"repository": MIGRATE_REPO, "variable": "DEPLOY_IMAGE_MIGRATE"}},
        "static_images": {"db": POSTGRES},
        "health_url": origin + "/health",
        "health_timeout": 180 if domain else 60, "wait_timeout": 240, "minimum_free_mib": 4096,
    }
    return compose, manifest, origin


def bytes_json(value):
    return (json.dumps(value, indent=2, sort_keys=True) + "\n").encode()
