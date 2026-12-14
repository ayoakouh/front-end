import asyncio
import unittest
from pathlib import Path

from slowapi.util import get_remote_address
from starlette.requests import Request
from uvicorn.middleware.proxy_headers import ProxyHeadersMiddleware

PROJECT_ROOT = Path(__file__).resolve().parents[2]
TRUST_ALL = "*"
TRUST_DEFAULT = "127.0.0.1,::1"


class _Capture:
    def __init__(self):
        self.scope = None

    async def __call__(self, scope, receive, send):
        self.scope = scope


def limiter_key(trusted_hosts, client, forwarded_for=None, forwarded_proto=None):
    """Run a request through uvicorn's middleware and return slowapi's key."""
    headers = []
    if forwarded_for is not None:
        values = forwarded_for if isinstance(forwarded_for, list) else [forwarded_for]
        headers.extend((b"x-forwarded-for", value) for value in values)
    if forwarded_proto is not None:
        headers.append((b"x-forwarded-proto", forwarded_proto))

    scope = {
        "type": "http",
        "http_version": "1.1",
        "method": "GET",
        "scheme": "http",
        "path": "/auth/login",
        "raw_path": b"/auth/login",
        "query_string": b"",
        "root_path": "",
        "headers": headers,
        "client": client,
        "server": (client[0], 8000),
    }
    capture = _Capture()
    middleware = ProxyHeadersMiddleware(capture, trusted_hosts=trusted_hosts)
    asyncio.run(middleware(scope, None, None))
    return get_remote_address(Request(capture.scope))


class ProxyHeaderRateLimitTests(unittest.TestCase):
    def test_star_trusts_forwarded_ip_from_any_proxy(self):
        # nginx running in another container/host namespace than uvicorn.
        self.assertEqual(
            limiter_key(TRUST_ALL, ("172.18.0.9", 41000), b"203.0.113.7"),
            "203.0.113.7",
        )

    def test_default_trust_reproduces_the_global_bucket_bug(self):
        # Without --forwarded-allow-ips='*', a non-local nginx peer is ignored,
        # so every client is limited under nginx's own address.
        self.assertEqual(
            limiter_key(TRUST_DEFAULT, ("172.18.0.9", 41000), b"203.0.113.7"),
            "172.18.0.9",
        )

    def test_local_nginx_peer_is_trusted_even_with_defaults(self):
        self.assertEqual(
            limiter_key(TRUST_DEFAULT, ("127.0.0.1", 41000), b"203.0.113.7"),
            "203.0.113.7",
        )

    def test_appended_chain_keys_on_first_hop(self):
        # $proxy_add_x_forwarded_for appends the peer; uvicorn with '*' takes the first entry.
        self.assertEqual(
            limiter_key(TRUST_ALL, ("127.0.0.1", 41000), b"198.51.100.4, 203.0.113.7"),
            "198.51.100.4",
        )

    def test_multiple_forwarded_for_headers_key_on_first_hop(self):
        self.assertEqual(
            limiter_key(
                TRUST_ALL,
                ("127.0.0.1", 41000),
                [b"198.51.100.4", b"203.0.113.7"],
            ),
            "198.51.100.4",
        )

    def test_port_is_stripped_from_forwarded_ip(self):
        self.assertEqual(
            limiter_key(TRUST_ALL, ("127.0.0.1", 41000), b"203.0.113.7:51234"),
            "203.0.113.7",
        )

    def test_ipv6_forwarded_ip(self):
        self.assertEqual(
            limiter_key(TRUST_ALL, ("127.0.0.1", 41000), b"2001:db8::1"),
            "2001:db8::1",
        )

    def test_missing_or_empty_header_falls_back_to_peer(self):
        self.assertEqual(
            limiter_key(TRUST_ALL, ("127.0.0.1", 41000)),
            "127.0.0.1",
        )
        self.assertEqual(
            limiter_key(TRUST_ALL, ("127.0.0.1", 41000), b""),
            "127.0.0.1",
        )

    def test_forwarded_proto_is_applied(self):
        capture = _Capture()
        scope = {
            "type": "http",
            "http_version": "1.1",
            "method": "GET",
            "scheme": "http",
            "path": "/auth/login",
            "raw_path": b"/auth/login",
            "query_string": b"",
            "root_path": "",
            "headers": [(b"x-forwarded-proto", b"https")],
            "client": ("127.0.0.1", 41000),
            "server": ("127.0.0.1", 8000),
        }
        asyncio.run(ProxyHeadersMiddleware(capture, trusted_hosts=TRUST_ALL)(scope, None, None))
        self.assertEqual(capture.scope["scheme"], "https")

    def test_startup_commands_pass_proxy_header_flags(self):
        compose = (PROJECT_ROOT / "docker-compose.yml").read_text()
        dockerfile = (PROJECT_ROOT / "backend" / "Dockerfile").read_text()
        for source in (compose, dockerfile):
            self.assertIn("--proxy-headers", source)
            self.assertIn("--forwarded-allow-ips='*'", source)


if __name__ == "__main__":
    unittest.main()
