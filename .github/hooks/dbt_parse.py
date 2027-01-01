"""postToolUse hook: after a dbt file is edited, run `dbt parse` and hand the errors back to the agent.

This event cannot block anything: it only adds context.
"""

from hook_io import strings, tool_args, tool_name, read_event
import subprocess  # noqa: S404
import json
import sys
import os
import re


DBT_FILE = re.compile(r"src[\\/]transformation[\\/][^\n]*?\.(sql|yml|yaml)\b")
READ_ONLY = ("read", "view", "grep", "glob", "search", "list")


def main() -> None:
    """Adds the parse error to the conversation when the edited project no longer parses."""
    event = read_event()
    name = tool_name(event).lower()
    edited = any(DBT_FILE.search(value) for value in strings(tool_args(event)))
    output: dict[str, str] = {}
    if edited and not any(word in name for word in READ_ONLY):
        result = subprocess.run(  # noqa: S603
            ["uv", "run", "--no-sync", "just", "dbt-parse"],  # noqa: S607
            capture_output=True,
            text=True,
            check=False,
            env={**os.environ, "DBT_USE_COLORS": "false"},
        )
        if result.returncode != 0:
            log = f"{result.stdout}\n{result.stderr}".strip()
            output = {"additionalContext": f"`dbt parse` fails after this change. Fix it first:\n{log[-2000:]}"}
    json.dump(output, sys.stdout)


if __name__ == "__main__":
    main()
