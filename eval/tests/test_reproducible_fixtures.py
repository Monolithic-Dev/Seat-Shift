import importlib.util
from pathlib import Path


def load_generator():
    path = Path(__file__).parents[1] / "fixtures" / "generate.py"
    spec = importlib.util.spec_from_file_location("fixture_generator", path)
    assert spec and spec.loader
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def test_fixture_seed_reproduces_35_dev_and_15_held_out() -> None:
    generator = load_generator()
    fixtures = generator.generate()
    assert len(fixtures) == 50
    assert fixtures[:35] == generator.generate()[:35]
    assert fixtures[35:] == generator.generate()[35:]
    assert len({item["seed"] for item in fixtures}) == 50

