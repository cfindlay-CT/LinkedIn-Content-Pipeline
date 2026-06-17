import os
import json
from azure.data.tables import TableServiceClient

connection_string = "UseDevelopmentStorage=true"
table_name = "profiles"

profile = {
    "PartitionKey": "profile",
    "RowKey": "clinton",
    "name": "Clinton Findlay",
    "title": "Azure Developer",
    "site_url": "https://www.clintonfindlay.com",
    "specialty": "Azure Functions and Azure-hosted services for small and mid-sized businesses",
    "target_audience": "Small business owners and non-technical decision makers",
    "services": "I build and maintain Azure Functions, serverless automations, and Azure-hosted apps. I handle hosting and maintenance so clients never have to think about it.",
    "tone": "casual",
    "humor": "light",
    "emoji_use": "sparingly",
    "sentence_style": "short_punchy",
    "post_length_words": "300",
    "include_cta": "true",
    "cta_style": "rotate",
    "link_placement": "first_comment",
    "words_to_avoid": "leverage,synergy,utilize,game-changer,innovative",
    "words_to_use": "straight up, plain and simple, no fuss",
    "topics_to_avoid": "",
    "default_platform": "linkedin",
    "hashtag_preference": "none",
}

table_service = TableServiceClient.from_connection_string(connection_string)
table_client = table_service.create_table_if_not_exists(table_name)
table_client.upsert_entity(profile)

print("Profile seeded successfully.")
print(json.dumps({k: v for k, v in profile.items() if k not in ("PartitionKey", "RowKey")}, indent=2))
