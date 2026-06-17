import os
import json
import logging

import azure.functions as func
from azure.data.tables import TableServiceClient, UpdateMode


def main(req: func.HttpRequest) -> func.HttpResponse:
    logging.info("save_profile triggered")

    try:
        body = req.get_json()
    except ValueError:
        return func.HttpResponse(
            json.dumps({"error": "Request body must be valid JSON"}),
            status_code=400,
            mimetype="application/json",
        )

    connection_string = os.environ["STORAGE_CONNECTION_STRING"]
    table_name = os.environ["STORAGE_TABLE_NAME"]

    table_service = TableServiceClient.from_connection_string(connection_string)
    table_client = table_service.create_table_if_not_exists(table_name)

    entity = dict(body)
    entity["PartitionKey"] = "profile"
    entity["RowKey"] = "clinton"

    # upsert_entity: replace the entity if it exists, otherwise insert it.
    # We always want this single row to reflect the latest saved profile,
    # so we don't need separate insert/update logic.
    table_client.upsert_entity(entity, mode=UpdateMode.REPLACE)

    return func.HttpResponse(
        json.dumps({"status": "ok"}),
        status_code=200,
        mimetype="application/json",
    )
