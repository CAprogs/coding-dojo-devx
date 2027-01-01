"""Shared helpers for the agent hooks: read the event on stdin, walk the tool arguments."""

from collections.abc import Iterator
from typing import Any
import json
import sys


def read_event() -> dict[str, Any]:
    """Returns the hook event, or an empty dict when stdin is not a JSON object."""
    try:
        event = json.load(sys.stdin)
    except ValueError:
        return {}
    return event if isinstance(event, dict) else {}


def tool_name(event: dict[str, Any]) -> str:
    """Returns the tool name, whatever the casing used by the harness."""
    return str(event.get("toolName") or event.get("tool_name") or "")


def tool_args(event: dict[str, Any]) -> Any:
    """Returns the tool arguments, decoded when the harness sends them as a JSON string."""
    args = event.get("toolArgs", event.get("tool_input"))
    if isinstance(args, str):
        try:
            return json.loads(args)
        except ValueError:
            return args
    return args


def strings(value: Any) -> Iterator[str]:
    """Yields every string found in the tool arguments."""
    if isinstance(value, str):
        yield value
    elif isinstance(value, dict):
        for item in value.values():
            yield from strings(item)
    elif isinstance(value, list):
        for item in value:
            yield from strings(item)
