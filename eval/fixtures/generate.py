"""Generate deterministic synthetic fixtures for Role A evaluation."""

import json
import random
from pathlib import Path


def generate(seed: int = 20261218, count: int = 50) -> list[dict[str, object]]:
    rng = random.Random(seed)
    return [
        {
            "id": f"synthetic-{index:03d}",
            "seed": rng.randrange(0, 2**31),
            "guests": 2 + (index % 5),
            "family": ("baseline", "accessibility", "lock", "infeasible", "preference")[
                index % 5
            ],
        }
        for index in range(count)
    ]


if __name__ == "__main__":
    output = Path("eval/fixtures/manifest.json")
    output.write_text(
        json.dumps({"seed": 20261218, "fixtures": generate()}, indent=2) + "\n"
    )
