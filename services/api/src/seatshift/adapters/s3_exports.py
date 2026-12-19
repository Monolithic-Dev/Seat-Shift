"""Private SSE-S3 adapter implementing StoragePort."""

from __future__ import annotations

from typing import Any


class S3ExportsAdapter:
    """Stores deterministic exports with SSE-S3 AES256 and <=300s presigned URLs."""

    def __init__(self, *, client: Any, bucket_name: str) -> None:
        self._client = client
        self._bucket_name = bucket_name

    def put_export(self, *, key: str, body: bytes, content_type: str) -> None:
        self._client.put_object(
            Bucket=self._bucket_name,
            Key=key,
            Body=body,
            ContentType=content_type,
            ServerSideEncryption="AES256",
        )

    def presign_get(self, *, key: str, expires_seconds: int = 300) -> str:
        bounded = min(300, max(1, expires_seconds))
        url: str = self._client.generate_presigned_url(
            "get_object",
            Params={"Bucket": self._bucket_name, "Key": key},
            ExpiresIn=bounded,
        )
        return url

    def delete_prefix(self, *, prefix: str) -> int:
        deleted = 0
        token: str | None = None
        while True:
            kwargs: dict[str, Any] = {"Bucket": self._bucket_name, "Prefix": prefix}
            if token is not None:
                kwargs["ContinuationToken"] = token
            resp = self._client.list_objects_v2(**kwargs)
            contents = resp.get("Contents", [])
            if contents:
                objects = [{"Key": item["Key"]} for item in contents]
                self._client.delete_objects(
                    Bucket=self._bucket_name,
                    Delete={"Objects": objects, "Quiet": True},
                )
                deleted += len(objects)
            if not resp.get("IsTruncated"):
                break
            token = resp.get("NextContinuationToken")
        return deleted
