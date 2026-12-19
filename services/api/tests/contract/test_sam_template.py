"""Static contract checks for infra/sam/template.yaml security and runtime caps."""

from __future__ import annotations

from pathlib import Path
from typing import Any

import yaml

REPO_ROOT = Path(__file__).resolve().parents[4]
TEMPLATE_PATH = REPO_ROOT / "infra" / "sam" / "template.yaml"


class _CfnLoader(yaml.SafeLoader):
    """YAML loader supporting CloudFormation intrinsic tags (!Ref, !Sub, !GetAtt)."""


def _cfn_tag(loader: yaml.SafeLoader, tag_suffix: str, node: yaml.Node) -> Any:
    if isinstance(node, yaml.ScalarNode):
        return {tag_suffix: loader.construct_scalar(node)}
    if isinstance(node, yaml.SequenceNode):
        return {tag_suffix: loader.construct_sequence(node)}
    if isinstance(node, yaml.MappingNode):
        return {tag_suffix: loader.construct_mapping(node)}
    return None


_CfnLoader.add_multi_constructor("!", _cfn_tag)


def _load_template() -> dict[str, Any]:
    return yaml.load(TEMPLATE_PATH.read_text(encoding="utf-8"), Loader=_CfnLoader)  # type: ignore[no-any-return]


def test_sam_template_lambda_runtime_and_architecture() -> None:
    tpl = _load_template()
    fn = tpl["Resources"]["ApiFunction"]["Properties"]
    assert fn["PackageType"] == "Image"
    assert fn["Architectures"] == ["x86_64"]
    assert fn["MemorySize"] == 2048
    assert fn["Timeout"] == 25
    env_vars = fn["Environment"]["Variables"]
    assert env_vars["AI_ENABLED"] == "false"
    assert env_vars["AUTH_MODE"] == "cognito"


def test_sam_template_storage_and_cognito_security_defaults() -> None:
    tpl = _load_template()
    resources = tpl["Resources"]

    table = resources["SeatShiftTable"]["Properties"]
    assert table["BillingMode"] == "PAY_PER_REQUEST"
    assert table["PointInTimeRecoverySpecification"]["PointInTimeRecoveryEnabled"] is True
    assert table["TimeToLiveSpecification"]["Enabled"] is True

    bucket = resources["ExportsBucket"]["Properties"]
    pub = bucket["PublicAccessBlockConfiguration"]
    assert pub["BlockPublicAcls"] is True
    assert pub["BlockPublicPolicy"] is True
    assert pub["IgnorePublicAcls"] is True
    assert pub["RestrictPublicBuckets"] is True

    client = resources["UserPoolClient"]["Properties"]
    assert client["GenerateSecret"] is False


def test_sam_template_has_no_wildcard_iam_resources() -> None:
    tpl = _load_template()
    policies = tpl["Resources"]["ApiFunction"]["Properties"]["Policies"]
    for policy in policies:
        for statement in policy["Statement"]:
            resource = statement["Resource"]
            resources = resource if isinstance(resource, list) else [resource]
            for entry in resources:
                assert entry != "*", f"Wildcard IAM resource forbidden in {statement}"
