"""
Run this script once to get a LinkedIn OAuth access token for your own account.
It will print the token so you can paste it into local.settings.json.

Usage:
    python get_linkedin_token.py
"""

import json
import urllib.parse
import urllib.request
import http.server
import threading
import webbrowser

# --- Paste your credentials here or load from local.settings.json ---
with open("local.settings.json") as f:
    settings = json.load(f)["Values"]

CLIENT_ID = settings["LINKEDIN_CLIENT_ID"]
CLIENT_SECRET = settings["LINKEDIN_CLIENT_SECRET"]

REDIRECT_URI = "http://localhost:8000/callback"
SCOPES = "openid profile w_member_social"

auth_code_holder = {}


class CallbackHandler(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        params = urllib.parse.parse_qs(parsed.query)

        if "code" in params:
            auth_code_holder["code"] = params["code"][0]
            self.send_response(200)
            self.end_headers()
            self.wfile.write(b"<h2>Authorization complete. You can close this tab.</h2>")
        else:
            error = params.get("error_description", ["Unknown error"])[0]
            self.send_response(400)
            self.end_headers()
            self.wfile.write(f"<h2>Error: {error}</h2>".encode())

    def log_message(self, format, *args):
        pass  # suppress request logs


def exchange_code_for_token(code):
    data = urllib.parse.urlencode({
        "grant_type": "authorization_code",
        "code": code,
        "redirect_uri": REDIRECT_URI,
        "client_id": CLIENT_ID,
        "client_secret": CLIENT_SECRET,
    }).encode()

    req = urllib.request.Request(
        "https://www.linkedin.com/oauth/v2/accessToken",
        data=data,
        headers={"Content-Type": "application/x-www-form-urlencoded"},
    )

    with urllib.request.urlopen(req) as resp:
        return json.loads(resp.read())


if __name__ == "__main__":
    if CLIENT_ID == "REPLACE_WITH_YOUR_LINKEDIN_CLIENT_ID":
        print("ERROR: Fill in LINKEDIN_CLIENT_ID and LINKEDIN_CLIENT_SECRET in local.settings.json first.")
        exit(1)

    # Step 1 — build the authorization URL
    auth_url = (
        "https://www.linkedin.com/oauth/v2/authorization?"
        + urllib.parse.urlencode({
            "response_type": "code",
            "client_id": CLIENT_ID,
            "redirect_uri": REDIRECT_URI,
            "scope": SCOPES,
        })
    )

    # Step 2 — start a local server to catch the redirect
    server = http.server.HTTPServer(("localhost", 8000), CallbackHandler)
    thread = threading.Thread(target=server.handle_request)
    thread.start()

    print("\nOpening LinkedIn authorization page in your browser...")
    print("If it doesn't open automatically, visit this URL:\n")
    print(auth_url)
    print()
    webbrowser.open(auth_url)

    # Step 3 — wait for the callback
    thread.join(timeout=120)

    if "code" not in auth_code_holder:
        print("ERROR: Timed out waiting for authorization. Try again.")
        exit(1)

    # Step 4 — exchange the code for a token
    print("Authorization code received. Exchanging for access token...")
    token_data = exchange_code_for_token(auth_code_holder["code"])

    access_token = token_data.get("access_token")
    expires_in = token_data.get("expires_in", "unknown")

    if not access_token:
        print(f"ERROR: Token exchange failed: {token_data}")
        exit(1)

    # Step 5 — fetch the person URN via userinfo (requires openid profile scope)
    person_urn = None
    try:
        req = urllib.request.Request(
            "https://api.linkedin.com/v2/userinfo",
            headers={"Authorization": f"Bearer {access_token}"},
        )
        with urllib.request.urlopen(req) as resp:
            me = json.loads(resp.read())
        person_urn = f"urn:li:member:{me['sub']}"
    except Exception as e:
        pass

    print("\n" + "=" * 60)
    print("SUCCESS — copy these values into local.settings.json")
    print("=" * 60)
    print(f"\nLINKEDIN_ACCESS_TOKEN={access_token}\n")
    if person_urn:
        print(f"LINKEDIN_PERSON_URN={person_urn}\n")
    else:
        print("Could not fetch person URN — make sure 'Sign In with LinkedIn using OpenID Connect' is added to your app.\n")
    print(f"Token expires in: {int(expires_in) // 86400} days")
    print("=" * 60 + "\n")
