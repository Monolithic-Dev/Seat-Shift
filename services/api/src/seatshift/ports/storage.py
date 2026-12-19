"""Object storage port for private deterministic exports."""

from __future__ import annotations

from typing import Protocol


class StoragePort(Protocol):
    """Abstracts private object storage without leaking AWS client types."""

    def put_export(self, *, key: str, body: bytes, content_type: str) -> None: ...

    def presign_get(self, *, key: str, expires_seconds: int = 300) -> str: ...

    def delete_prefix(self, *, prefix: str) -> int: ...
