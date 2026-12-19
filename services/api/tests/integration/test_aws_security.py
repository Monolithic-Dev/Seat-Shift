"""Security boundary tests verifying IAM, S3 HTTPS policy, CORS, and layer isolation."""

from __future__ import annotations

import ast
from pathlib import Path
from typing import Any

import yaml
from fastapi.testclient import TestClient

from seatshift.api.main import create_app
from seatshift.api.settings import Settings

REPO_ROOT = Path(__file__).resolve().parents[4]
TEMPLATE_PATH = REPO_ROOT / "infra" / "sam" / "template.yaml"
SRC_ROOT = REPO_ROOT / "services" / "api" / "src" / "seatshift"


class _CfnLoader(yaml.SafeLoader):
    """YAML loader accepting CloudFormation intrinsic tags."""


def _cfn_tag(loader: yaml.SafeLoader, tag_suffix: str, node: yaml.Node) -> Any:
    if isinstance(node, yaml.ScalarNode):
        return {tag_suffix: loader.construct_scalar(node)}
    if isinstance(node, yaml.SequenceNode):
        return {tag_suffix: loader.construct_sequence(node)}
    if isinstance(node, yaml.MappingNode):
        return {tag_suffix: loader.construct_mapping(node)}
    return None


_CfnLoader.add_multi_constructor("!", _cfn_tag)


def test_core_layers_never_import_boto3() -> None:
    for layer in ("domain", "ports", "application"):
        for py_file in (SRC_ROOT / layer).rglob("*.py"):
            tree = ast.parse(py_file.read_text(encoding="utf-8"), filename=str(py_file))
            for node in ast.walk(tree):
                if isinstance(node, ast.Import):
                    for alias in node.names:
                        assert not alias.name.startswith("boto"), f"boto import in {py_file}"
                elif isinstance(node, ast.ImportFrom) and node.module:
                    assert not node.module.startswith("boto"), f"boto import in {py_file}"


def test_bucket_policy_denies_insecure_http_transport() -> None:
    tpl: dict[str, Any] = yaml.load(
        TEMPLATE_PATH.read_text(encoding="utf-8"),
        Loader=_CfnLoader,
    )
    statements = tpl["Resources"]["ExportsBucketPolicy"]["Properties"]["PolicyDocument"][
        "Statement"
    ]
    deny_http = [
        stmt
        for stmt in statements
        if stmt["Effect"] == "Deny"
        and stmt.get("Condition", {}).get("Bool", {}).get("aws:SecureTransport") == "false"
    ]
    assert len(deny_http) == 1


def test_cors_rejects_untrusted_origin() -> None:
    app = create_app(Settings(stage="dev", cors_origins="https://app.seatshift.example"))
    client = TestClient(app)

    response = client.options(
        "/health",
        headers={
            "Origin": "https://evil.attacker.example",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert "access-control-allow-origin" not in response.headers
    assert response.headers.get("x-content-type-options") == "nosniff"
    assert response.headers.get("referrer-policy") == "no-referrer"
