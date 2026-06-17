import os
import json
import logging

import azure.functions as func
from azure.data.tables import TableServiceClient
from azure.core.exceptions import ResourceNotFoundError


def main(req: func.HttpRequest) -> func.HttpResponse:
    logging.info("get_profile triggered")

    connection_string = os.environ["STORAGE_CONNECTION_STRING"]
    table_name = os.environ["STORAGE_TABLE_NAME"]

    # Connect to Table Storage (Azurite locally, real Azure Storage in production)
    table_service = TableServiceClient.from_connection_string(connection_string)

    # create_table_if_not_exists avoids errors on first run, before seed_profile.py
    # has been executed
    table_client = table_service.create_table_if_not_exists(table_name)

    try:
        entity = table_client.get_entity(partition_key="profile", row_key="clinton")
        # Convert to a plain dict so it serializes cleanly to JSON
        profile = dict(entity)
    except ResourceNotFoundError:
        # No profile saved yet - return an empty object rather than erroring,
        # so the frontend can render an empty form
        profile = {}

    return func.HttpResponse(
        json.dumps(profile),
        status_code=200,
        mimetype="application/json",
    )
