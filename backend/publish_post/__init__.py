import os
import json
import logging
import urllib.request
import urllib.parse

import azure.functions as func


def _publish_post(access_token: str, author_urn: str, post_text: str) -> str:
    payload = {
        "author": author_urn,
        "commentary": post_text,
        "visibility": "PUBLIC",
        "distribution": {
            "feedDistribution": "MAIN_FEED",
            "targetEntities": [],
            "thirdPartyDistributionChannels": [],
        },
        "lifecycleState": "PUBLISHED",
        "isReshareDisabledByAuthor": False,
    }
    data = json.dumps(payload).encode()
    req = urllib.request.Request(
        "https://api.linkedin.com/rest/posts",
        data=data,
        headers={
            "Authorization": f"Bearer {access_token}",
            "Content-Type": "application/json",
            "LinkedIn-Version": "202601",
            "X-Restli-Protocol-Version": "2.0.0",
        },
    )
    with urllib.request.urlopen(req) as resp:
        post_id = resp.headers.get("x-restli-id", "")
    return post_id


def _post_comment(access_token: str, author_urn: str, post_urn: str, comment_text: str) -> None:
    encoded_urn = urllib.parse.quote(post_urn, safe="")
    payload = {
        "actor": author_urn,
        "message": {
            "text": comment_text,
            "attributes": [],
        },
    }
    data = json.dumps(payload).encode()
    url = f"https://api.linkedin.com/v2/socialActions/{encoded_urn}/comments"
    req = urllib.request.Request(
        url,
        data=data,
        headers={
            "Authorization": f"Bearer {access_token}",
            "Content-Type": "application/json",
            "X-Restli-Protocol-Version": "2.0.0",
        },
    )
    with urllib.request.urlopen(req) as resp:
        resp.read()


def main(req: func.HttpRequest) -> func.HttpResponse:
    logging.info("publish_post triggered")

    try:
        body = req.get_json()
    except ValueError:
        return func.HttpResponse("Invalid JSON body", status_code=400)

    post_text = body.get("post_text", "").strip()
    if not post_text:
        return func.HttpResponse("'post_text' is required", status_code=400)

    first_comment = body.get("first_comment", "").strip()
    access_token = os.environ["LINKEDIN_ACCESS_TOKEN"]
    author_urn = os.environ["LINKEDIN_PERSON_URN"]

    try:
        post_id = _publish_post(access_token, author_urn, post_text)

        if first_comment:
            _post_comment(access_token, author_urn, post_id, first_comment)

        return func.HttpResponse(
            json.dumps({"post_id": post_id}),
            status_code=200,
            mimetype="application/json",
        )

    except urllib.error.HTTPError as e:
        error_body = e.read().decode()
        logging.error("LinkedIn API error: %s — %s", e.code, error_body)
        return func.HttpResponse(
            json.dumps({"error": f"LinkedIn API error {e.code}", "detail": error_body}),
            status_code=502,
            mimetype="application/json",
        )
