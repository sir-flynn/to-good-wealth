"""The metadata address, which hands out pretend credentials, and the public site's /healthz over HTTPS."""
import http.server
import json
import ssl
import threading

IDENTITY = {"region": "eu-west-2", "instanceId": "i-0123456789abcdef0", "accountId": "000000000000",
            "availabilityZone": "eu-west-2a", "instanceType": "t4g.micro", "imageId": "ami-0", "privateIp": "10.20.1.5"}
CREDENTIALS = {"Code": "Success", "Type": "AWS-HMAC", "AccessKeyId": "ASIAFAKE", "SecretAccessKey": "fake",
               "Token": "fake", "LastUpdated": "2020-01-01T00:00:00Z", "Expiration": "2099-01-01T00:00:00Z"}
METADATA = {
    "/latest/dynamic/instance-identity/document": json.dumps(IDENTITY),
    "/latest/meta-data/iam/security-credentials/": "tgw-server",
    "/latest/meta-data/iam/security-credentials/tgw-server": json.dumps(CREDENTIALS),
    "/latest/meta-data/instance-id": IDENTITY["instanceId"],
    "/latest/meta-data/placement/region": IDENTITY["region"],
    "/latest/meta-data/hostname": "rehearsal",
}


class Handler(http.server.BaseHTTPRequestHandler):
    pages = {}

    def answer(self, body):
        self.send_response(404 if body is None else 200)
        self.end_headers()
        self.wfile.write((body or "").encode())

    def do_PUT(self):
        self.answer("token")

    def do_GET(self):
        self.answer(self.pages.get(self.path))

    def log_message(self, *_):
        pass


class Metadata(Handler):
    pages = METADATA


class PublicSite(Handler):
    pages = {"/healthz": "ok\n"}


metadata = http.server.ThreadingHTTPServer(("169.254.169.254", 80), Metadata)
site = http.server.ThreadingHTTPServer(("127.0.0.2", 443), PublicSite)
tls = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
tls.load_cert_chain("/etc/pki/ca-trust/source/anchors/game.test.pem", "/etc/pki/game.test.key")
site.socket = tls.wrap_socket(site.socket, server_side=True)
threading.Thread(target=site.serve_forever, daemon=True).start()
metadata.serve_forever()
