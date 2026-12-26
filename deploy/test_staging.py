"""Tests for the generated profile host configuration."""
import unittest
from staging_config import APP, PROJECT, WEB_REPO, MIGRATE_REPO, POSTGRES, config

class ConfigTest(unittest.TestCase):
    def test_local(self):
        compose, spec, origin = config()
        self.assertEqual(origin, "http://127.0.0.1:19082")
        self.assertEqual(spec["health_url"], origin + "/health")
        self.assertEqual(spec["static_images"], {"db": POSTGRES})
        self.assertEqual(spec["images"]["web"]["repository"], WEB_REPO)
        self.assertEqual(spec["images"]["migrate"]["repository"], MIGRATE_REPO)
        services = compose["services"]
        self.assertEqual(services["web"]["ports"], ["127.0.0.1:19082:3000"])
        self.assertEqual(services["migrate"]["depends_on"]["db"]["condition"], "service_healthy")
        self.assertEqual(services["web"]["depends_on"]["migrate"]["condition"], "service_completed_successfully")
        self.assertNotIn("ports", services["db"])
        self.assertEqual(set(compose["volumes"]), {"data"})
        for item in services.values():
            self.assertTrue(all(item.get(key) for key in ("mem_limit", "cpus", "pids_limit")))
            self.assertEqual(item["labels"]["traefik.enable"], "false")

    def test_https(self):
        compose, spec, origin = config("profile-stage.example.com", "traefik", "websecure", "letsencrypt")
        self.assertEqual(origin, "https://profile-stage.example.com")
        self.assertEqual(spec["health_url"], origin + "/health")
        self.assertEqual(compose["networks"]["proxy"], {"external": True, "name": "traefik"})
        self.assertEqual(compose["services"]["web"]["networks"], ["app","proxy"])
        self.assertNotIn("proxy", compose["services"]["db"]["networks"])
        labels = compose["services"]["web"]["labels"]
        self.assertEqual(labels[f"traefik.http.routers.{PROJECT}.rule"], "Host(`profile-stage.example.com`)")
        self.assertEqual(labels[f"traefik.http.middlewares.{PROJECT}.headers.customresponseheaders.X-Robots-Tag"], "noindex, nofollow")

    def test_refuse_bad_values(self):
        for args in [("https://example.com", "traefik","websecure","le"),
                     ("x.example.com`\n", "traefik","websecure","le"),
                     ("x.example.com","traefik","websecure",None),
                     (None, "traefik",None,None),
                     ("x.example.com", "proxy\n", "websecure","le")]:
            with self.subTest(args=args), self.assertRaises(ValueError):
                config(*args)
        for port in (80, 5432, 30000, "19082"):
            with self.assertRaises(ValueError):
                config(port=port)

if __name__ == "__main__":
    unittest.main()
