"""Contract tests for DynamoDB solve-result and idempotency records."""

from unittest.mock import Mock

from seatshift.adapters.dynamodb.solve import (
    DynamoSolveAdapter,
    opt_sk,
    solve_idem_sk,
    solve_sk,
)
from seatshift.api.schemas import SolveResultDTO


def _result() -> SolveResultDTO:
    return SolveResultDTO(
        solveId="solve_123",
        baseRevision=4,
        inputHash="a" * 64,
        status="VERIFIED_OPTIONS",
        options=[],
        runs=[],
        conflict=None,
        postChangeFacts=None,
        elapsedMs=12,
        expiresAt="2026-12-20T12:00:00Z",
        solverVersion="ortools-test",
        discoveredPairs=[],
        message="Every plan was checked against the rules.",
    )


def test_key_builders_keep_solve_records_under_event_prefix() -> None:
    assert solve_sk("event_1", "solve_1") == "EVENT#event_1#SOLVE#solve_1"
    assert opt_sk("event_1", "solve_1", "opt_1") == "EVENT#event_1#OPT#solve_1#opt_1"
    assert solve_idem_sk("event_1", "idem_1") == "EVENT#event_1#IDEM#SOLVE#idem_1"


def test_put_solve_writes_result_and_option_records_transactionally() -> None:
    client = Mock()
    adapter = DynamoSolveAdapter(client=client, table_name="seatshift")

    adapter.put_solve("owner_1", "event_1", _result(), ttl=123)

    transaction = client.transact_write_items.call_args.kwargs["TransactItems"]
    assert len(transaction) == 1
    item = transaction[0]["Put"]["Item"]
    assert item["PK"] == {"S": "owner_1"}
    assert item["SK"] == {"S": "EVENT#event_1#SOLVE#solve_123"}
    assert item["ttl"] == {"N": "123"}


def test_idempotency_record_round_trips_with_consistent_read() -> None:
    client = Mock()
    client.get_item.return_value = {
        "Item": {
            "solveId": {"S": "solve_123"},
            "inputHash": {"S": "b" * 64},
        }
    }
    adapter = DynamoSolveAdapter(client=client, table_name="seatshift")

    adapter.put_idempotency("owner_1", "event_1", "idem_1", "solve_123", "b" * 64)
    assert adapter.get_idempotency("owner_1", "event_1", "idem_1") == ("solve_123", "b" * 64)
    assert client.get_item.call_args.kwargs["ConsistentRead"] is True
