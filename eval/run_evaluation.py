"""Run the fixed synthetic evaluation and write raw reproducible results."""

import json
from pathlib import Path

from baselines.run import run_baselines
from seatshift.domain.models import Guest, Seat, Snapshot, Table


def make_snapshot(index: int) -> Snapshot:
    count = 2 + (index % 5)
    tables = tuple(Table(f"t{table}", 2) for table in range((count + 1) // 2))
    seats = tuple(Seat(f"s{seat}", f"t{seat // 2}") for seat in range(len(tables) * 2))
    guests = tuple(Guest(f"g{guest}", f"s{guest}") for guest in range(count))
    return Snapshot(tables, seats, guests)


def main() -> None:
    records: list[dict[str, object]] = []
    for index in range(50):
        split = "dev" if index < 35 else "held-out"
        for row in run_baselines(make_snapshot(index)):
            records.append({"case": f"synthetic-{index:03d}", "split": split, **row})
    output = Path("eval/results/raw_results.json")
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(
        json.dumps({"seed": 20261218, "records": records}, indent=2) + "\n"
    )
    print(f"wrote {len(records)} rows for 35 dev / 15 held-out cases to {output}")


if __name__ == "__main__":
    main()
