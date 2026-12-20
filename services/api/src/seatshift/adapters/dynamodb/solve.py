"""DynamoDB single-table key builders and persistence adapter for solve records."""

from __future__ import annotations

import json
from typing import Any

from seatshift.api.schemas import SolveResultDTO


def solve_sk(event_id: str, solve_id: str) -> str:
    return f"EVENT#{event_id}#SOLVE#{solve_id}"


def opt_sk(event_id: str, solve_id: str, candidate_id: str) -> str:
    return f"EVENT#{event_id}#OPT#{solve_id}#{candidate_id}"


def solve_idem_sk(event_id: str, idem_key: str) -> str:
    return f"EVENT#{event_id}#IDEM#SOLVE#{idem_key}"


class DynamoSolveAdapter:
    """Persists verified solve results and candidate options in single-table DynamoDB."""

    def __init__(self, *, client: Any, table_name: str) -> None:
        self._client = client
        self._table_name = table_name

    def put_solve(self, owner_id: str, event_id: str, result: SolveResultDTO, ttl: int) -> None:
        tx_items: list[dict[str, Any]] = [
            {
                "Put": {
                    "TableName": self._table_name,
                    "Item": {
                        "PK": {"S": owner_id},
                        "SK": {"S": solve_sk(event_id, result.solveId)},
                        "status": {"S": result.status},
                        "baseRevision": {"N": str(result.baseRevision)},
                        "inputHash": {"S": result.inputHash},
                        "resultJson": {"S": result.model_dump_json()},
                        "ttl": {"N": str(ttl)},
                    },
                }
            }
        ]
        for option in result.options:
            tx_items.append(
                {
                    "Put": {
                        "TableName": self._table_name,
                        "Item": {
                            "PK": {"S": owner_id},
                            "SK": {"S": opt_sk(event_id, result.solveId, option.candidateId)},
                            "candidateJson": {"S": option.model_dump_json()},
                            "verified": {"BOOL": True},
                            "ttl": {"N": str(ttl)},
                        },
                    }
                }
            )
        self._client.transact_write_items(TransactItems=tx_items)

    def get_solve(self, owner_id: str, event_id: str, solve_id: str) -> SolveResultDTO | None:
        item = self._client.get_item(
            TableName=self._table_name,
            Key={"PK": {"S": owner_id}, "SK": {"S": solve_sk(event_id, solve_id)}},
            ConsistentRead=True,
        ).get("Item")
        if item is None:
            return None
        return SolveResultDTO.model_validate(json.loads(item["resultJson"]["S"]))

    def get_idempotency(
        self, owner_id: str, event_id: str, idempotency_key: str
    ) -> tuple[str, str] | None:
        item = self._client.get_item(
            TableName=self._table_name,
            Key={"PK": {"S": owner_id}, "SK": {"S": solve_idem_sk(event_id, idempotency_key)}},
            ConsistentRead=True,
        ).get("Item")
        if item is None:
            return None
        return item["solveId"]["S"], item["inputHash"]["S"]

    def put_idempotency(
        self, owner_id: str, event_id: str, idempotency_key: str, solve_id: str, input_hash: str
    ) -> None:
        self._client.put_item(
            TableName=self._table_name,
            Item={
                "PK": {"S": owner_id},
                "SK": {"S": solve_idem_sk(event_id, idempotency_key)},
                "solveId": {"S": solve_id},
                "inputHash": {"S": input_hash},
            },
            ConditionExpression="attribute_not_exists(PK)",
        )
