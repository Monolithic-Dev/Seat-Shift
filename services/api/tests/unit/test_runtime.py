from seatshift.solver.runtime import native_solver_version


def test_native_solver_dependency_is_importable() -> None:
    assert native_solver_version()

