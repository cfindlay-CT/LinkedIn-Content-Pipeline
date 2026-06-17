import os
import json
import logging

import azure.functions as func
from azure.data.tables import TableServiceClient
from azure.core.exceptions import ResourceNotFoundError
import anthropic


def _load_profile(connection_string: str, table_name: str) -> dict:
    table_service = TableServiceClient.from_connection_string(connection_string)
    table_client = table_service.create_table_if_not_exists(table_name)
    try:
        return dict(table_client.get_entity(partition_key="profile", row_key="clinton"))
    except ResourceNotFoundError:
        return {}


def _build_system_prompt(profile: dict) -> str:
    lines = [
        "You are a LinkedIn ghostwriter. Write posts that sound exactly like the person described below.",
        "",
        "## About the author",
        f"Name: {profile.get('name', 'Unknown')}",
        f"Title: {profile.get('title', '')}",
        f"Specialty: {profile.get('specialty', '')}",
        f"Target audience: {profile.get('target_audience', '')}",
        f"Services: {profile.get('services', '')}",
        f"Website: {profile.get('site_url', '')}",
        "",
        "## Voice and style",
        f"Tone: {profile.get('tone', 'casual')}",
        f"Humor: {profile.get('humor', 'light')}",
        f"Emoji use: {profile.get('emoji_use', 'sparingly')}",
        f"Sentence style: {profile.get('sentence_style', 'short_punchy')}",
        f"Target word count: {profile.get('post_length_words', 300)}",
        "",
        "## Post structure",
        f"Include CTA: {profile.get('include_cta', True)}",
        f"CTA style: {profile.get('cta_style', 'rotate')}",
        f"Link placement: {profile.get('link_placement', 'first_comment')} (if link_placement is 'first_comment', do NOT put a URL in the post body — mention the link is in the first comment)",
        f"Hashtags: {profile.get('hashtag_preference', 'none')}",
        "",
        "## Voice guardrails",
        f"Words/phrases to avoid: {profile.get('words_to_avoid', '')}",
        f"Words/phrases to use: {profile.get('words_to_use', '')}",
        f"Topics to avoid: {profile.get('topics_to_avoid', '')}",
        "",
        "## Instructions",
        "- Write only the post text. No preamble, no commentary, no markdown formatting.",
        "- Do not add a subject line or title.",
        "- Do not wrap the post in quotes.",
        "- Match the word count target closely.",
        "- If a CTA is requested, end with a clear, natural call to action.",
    ]
    return "\n".join(lines)


def main(req: func.HttpRequest) -> func.HttpResponse:
    logging.info("generate_draft triggered")

    try:
        body = req.get_json()
    except ValueError:
        return func.HttpResponse("Invalid JSON body", status_code=400)

    topic = body.get("topic", "").strip()
    if not topic:
        return func.HttpResponse("'topic' is required", status_code=400)

    tone_override = body.get("tone_override", "")
    length_override = body.get("length_override", "")
    revision_notes = body.get("revision_notes", "")
    previous_draft = body.get("previous_draft", "")

    connection_string = os.environ["STORAGE_CONNECTION_STRING"]
    table_name = os.environ["STORAGE_TABLE_NAME"]
    profile = _load_profile(connection_string, table_name)

    # Apply any per-request overrides before building the prompt
    if tone_override:
        profile["tone"] = tone_override
    if length_override:
        try:
            profile["post_length_words"] = int(length_override)
        except ValueError:
            pass

    system_prompt = _build_system_prompt(profile)

    # Build the user message — either a fresh generation or a revision pass
    if revision_notes and previous_draft:
        user_message = (
            f"Here is the previous draft:\n\n{previous_draft}\n\n"
            f"Revision notes: {revision_notes}\n\n"
            f"Rewrite the post applying the revision notes. Keep the same topic and voice."
        )
    else:
        user_message = f"Write a LinkedIn post about: {topic}"

    client = anthropic.Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])

    message = client.messages.create(
        model="claude-sonnet-4-5",
        max_tokens=1024,
        system=system_prompt,
        messages=[{"role": "user", "content": user_message}],
    )

    draft_text = message.content[0].text
    word_count = len(draft_text.split())

    return func.HttpResponse(
        json.dumps({"draft": draft_text, "word_count": word_count}),
        status_code=200,
        mimetype="application/json",
    )
