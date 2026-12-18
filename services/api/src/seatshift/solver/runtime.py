"""Runtime capability checks for the native solver dependency."""


def native_solver_version() -> str:
    """Return the installed OR-Tools version or fail with an actionable error."""
    try:
        import ortools
    except ImportError as exc:  # pragma: no cover - exercised in bad deployments
        raise RuntimeError("OR-Tools is required for the production solver runtime") from exc
    return str(getattr(ortools, "__version__", "unknown"))

