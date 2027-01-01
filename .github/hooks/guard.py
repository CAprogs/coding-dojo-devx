"""preToolUse hook: refuse production runs and hand edits of uv.lock.

A guardrail, not a security boundary: it reads the tool arguments as text, so approvals still matter.
"""

from hook_io import strings, tool_args, tool_name, read_event
import json
import sys
import re


PROD_TARGET = re.compile(r"\b(dbt|dct|just)\b[^\n;&|]*(--target|-t)[ =]+['\"]?prod\b")
LOCK_FILE = re.compile(r"(^|[\\/])uv\.lock$")
LOCK_PATCH = re.compile(r"^\*\*\* (Update|Add|Delete) File: .*uv\.lock\s*$", re.MULTILINE)
# These recipes run on the default target, which is prod
PROD_RECIPE = re.compile(r"\bjust\s+(dbt-run|final-workflow|duckdb-ui)\b")
READ_ONLY = ("read", "view", "grep", "glob", "search", "list")


def denial(name: str, args: object) -> str:
    """Returns why the tool call is refused, or an empty string."""
    values = list(strings(args))
    if any(PROD_TARGET.search(value) or PROD_RECIPE.search(value) for value in values):
        return "The `prod` dbt target is reserved for humans. Use `uv run just dbt-build-ci`."
    if not any(word in name.lower() for word in READ_ONLY):
        if any(LOCK_FILE.search(value) or LOCK_PATCH.search(value) for value in values):
            return "Never edit uv.lock by hand: change pyproject.toml and run `uv lock`."
    return ""


def main() -> None:
    """Prints the permission decision expected by the harness."""
    event = read_event()
    reason = denial(tool_name(event), tool_args(event))
    decision = {"permissionDecision": "deny", "permissionDecisionReason": reason} if reason else {}
    json.dump(decision, sys.stdout)


if __name__ == "__main__":
    main()
