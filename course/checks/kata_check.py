"""Structural checks of the dojo deliverables.

Usage: `uv run python course/checks/kata_check.py kata-3`

The argument is the base branch of the pull request: `kata-N` checks the deliverables of katas 1 to N.
The checks verify the shape of the work, not its quality, and fail closed: human review covers the rest.
The Kata 3 check runs the hook commands of the branch with simulated events: run it only on code you would run.
"""

from collections.abc import Callable
from pathlib import Path
from typing import Any
import subprocess  # noqa: S404
import json
import sys
import re
import yaml


DBT_PROJECT = Path("src/transformation/dbt_paris_event_analyzer")
MODELS = DBT_PROJECT / "models"
CHARTS = DBT_PROJECT / "charts"
LAST_KATA = 5
MAX_AGENTS_MD_LINES = 120

# Tools a read-only review agent may use. Anything not listed here fails the check.
READ_ONLY_TOOLS = {
    "search",
    "search/codebase",
    "search/fileSearch",
    "search/textSearch",
    "search/listDirectory",
    "search/usages",
    "search/changes",
    "read",
    "read/readFile",
    "read/problems",
}

SECRET_PATTERNS = [
    re.compile(r"ghp_[A-Za-z0-9]{20,}"),
    re.compile(r"github_pat_[A-Za-z0-9_]{20,}"),
    re.compile(r"AKIA[0-9A-Z]{16}"),
    re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----"),
]


class Report:
    """Collects check results and prints them."""

    def __init__(self) -> None:
        """Starts with no failures."""
        self.failures: list[str] = []

    def check(self, condition: bool, message: str) -> None:
        """Records one check."""
        print(f"{'PASS' if condition else 'FAIL'}  {message}")  # noqa: T201
        if not condition:
            self.failures.append(message)


def front_matter(path: Path) -> dict[str, Any]:
    """Returns the YAML front matter of a Markdown file, or an empty dict."""
    match = re.match(r"^---\s*\n(.*?)\n---\s*\n", path.read_text(encoding="utf-8"), re.DOTALL)
    if not match:
        return {}
    data = yaml.safe_load(match.group(1))
    return data if isinstance(data, dict) else {}


def yaml_entries(key: str) -> list[dict[str, Any]]:
    """Returns the entries listed under `key` in every YAML file of models/."""
    entries: list[dict[str, Any]] = []
    for path in MODELS.rglob("*.yml"):
        data = yaml.safe_load(path.read_text(encoding="utf-8")) or {}
        entries.extend(data.get(key) or [])
    return entries


def column_tests(model: str, column: str) -> set[str]:
    """Returns the names of the data tests declared on one column of one model."""
    tests: set[str] = set()
    for entry in yaml_entries("models"):
        if entry.get("name") != model:
            continue
        for item in entry.get("columns") or []:
            if item.get("name") != column:
                continue
            for test in item.get("data_tests") or item.get("tests") or []:
                tests.add(test if isinstance(test, str) else next(iter(test)))
    return tests


def model_exists(report: Report, layer: str, name: str) -> None:
    """Checks that a model is written in the expected layer."""
    report.check((MODELS / layer / f"{name}.sql").is_file(), f"models/{layer}/{name}.sql exists")


def kata_1(report: Report) -> None:
    """Agent mode: the staging layer, AGENTS.md and scoped instructions."""
    for entity in ("events", "occurrences"):
        model_exists(report, "staging", f"stg_paris_events__{entity}")
    report.check(
        {"unique", "not_null"} <= column_tests("stg_paris_events__events", "event_id"),
        "stg_paris_events__events.event_id has unique and not_null tests",
    )
    agents_md = Path("AGENTS.md")
    report.check(agents_md.is_file(), "AGENTS.md exists at the repository root")
    if agents_md.is_file():
        text = agents_md.read_text(encoding="utf-8")
        report.check(
            len(text.splitlines()) <= MAX_AGENTS_MD_LINES, f"AGENTS.md has at most {MAX_AGENTS_MD_LINES} lines"
        )
        summary = subprocess.run(["just", "--summary"], capture_output=True, text=True, check=True)  # noqa: S603, S607
        mentioned = set(re.findall(r"`(?:uv run )?just\s+([a-z][a-z0-9-]*)", text))
        unknown = sorted(mentioned - set(summary.stdout.split()))
        report.check(
            bool(mentioned) and not unknown, f"every `just <recipe>` in AGENTS.md exists (unknown: {unknown or 'none'})"
        )
        report.check(not any(p.search(text) for p in SECRET_PATTERNS), "AGENTS.md contains no credential-like string")
    instructions = Path(".github/instructions").glob("*.instructions.md")
    report.check(
        any("src/transformation" in str(front_matter(p).get("applyTo", "")) for p in instructions),
        "an .github/instructions/*.instructions.md file is scoped to src/transformation with applyTo",
    )


def kata_2(report: Report) -> None:
    """Prompt-driven development: the intermediate and marts layers, and a prompt file."""
    model_exists(report, "intermediate", "int_event_schedule")
    for name in ("dim_events", "fct_today_events", "agg_events_by_tag"):
        model_exists(report, "marts", name)
    report.check(
        {"unique", "not_null"} <= column_tests("dim_events", "event_id"),
        "dim_events.event_id has unique and not_null tests",
    )
    report.check(
        any(Path(".github/prompts").glob("*.prompt.md")), "a prompt file exists in .github/prompts/*.prompt.md"
    )


def hook_decision(command: str, tool_command: str) -> tuple[int, str]:
    """Runs one hook command on a simulated terminal call. Returns its exit code and permission decision."""
    arguments = {"command": tool_command}
    event = {
        "toolName": "run_in_terminal",
        "toolArgs": json.dumps(arguments),
        "tool_name": "run_in_terminal",
        "tool_input": arguments,
    }
    try:
        result = subprocess.run(  # noqa: S602
            command, shell=True, input=json.dumps(event), capture_output=True, text=True, timeout=60, check=False
        )
    except subprocess.TimeoutExpired:
        return 1, ""
    try:
        output = json.loads(result.stdout or "{}")
        decision = output.get("permissionDecision") or output.get("hookSpecificOutput", {}).get("permissionDecision")
    except (ValueError, AttributeError):
        decision = None
    return result.returncode, str(decision or "")


def kata_3(report: Report) -> None:
    """Feedback loops: the business rules, dbt unit tests and a hook guarding production."""
    report.check(Path("docs/business-rules.md").is_file(), "docs/business-rules.md exists (Canvas workshop)")
    report.check(len(yaml_entries("unit_tests")) >= 2, "at least two dbt unit tests are declared (DN-2 and DN-3)")
    commands: list[str] = []
    for path in Path(".github/hooks").glob("*.json"):
        try:
            hooks = json.loads(path.read_text(encoding="utf-8")).get("hooks", {})
        except (ValueError, AttributeError):
            report.check(False, f"{path} is a valid hooks file")
            continue
        for name, entries in hooks.items():
            if name.lower() == "pretooluse":
                commands.extend(str(entry["command"]) for entry in entries if entry.get("command"))
    report.check(bool(commands), "a preToolUse command hook is declared in .github/hooks/*.json")
    prod = [hook_decision(command, "uv run dbt run --target prod") for command in commands]
    report.check(any(decision == "deny" for _, decision in prod), "a preToolUse hook denies `--target prod`")
    safe = [hook_decision(command, "uv run just dbt-build-ci") for command in commands]
    report.check(
        bool(safe) and all(code == 0 and decision != "deny" for code, decision in safe),
        "the preToolUse hooks let `uv run just dbt-build-ci` through",
    )


def kata_4(report: Report) -> None:
    """Skills and visualisation: a dbt-charts board on the marts, and the skill that builds boards."""
    boards = [p for p in CHARTS.glob("*.yml") if p.name != "meta.yml"]
    report.check(bool(boards), "a board exists in charts/")
    for board in boards:
        data = yaml.safe_load(board.read_text(encoding="utf-8")) or {}
        queries = (data.get("queries") or {}).values()
        sql = [str(q.get("sql", "") if isinstance(q, dict) else q) for q in queries]
        report.check(bool(sql) and all("ref(" in s for s in sql), f"{board.name}: every query reads models with ref()")
    skills = sorted(Path(".github/skills").glob("*/SKILL.md"))
    report.check(bool(skills), "a skill exists in .github/skills/<name>/SKILL.md")
    for skill in skills:
        meta = front_matter(skill)
        report.check(meta.get("name") == skill.parent.name, f"{skill}: `name` matches the folder name")
        description = str(meta.get("description", ""))
        report.check(40 <= len(description) <= 1024, f"{skill}: `description` is specific (40 to 1024 characters)")


def kata_5(report: Report) -> None:
    """Orchestration: the read-only reviewer of the lab, and at least two of the three parallel stories."""
    agents = sorted(Path(".github/agents").glob("*.agent.md"))
    report.check(bool(agents), "a custom agent exists in .github/agents/*.agent.md")
    for agent in agents:
        meta = front_matter(agent)
        tools = meta.get("tools")
        report.check(isinstance(tools, list) and bool(tools), f"{agent}: `tools` is an explicit, non-empty list")
        unknown = sorted(set(map(str, tools or [])) - READ_ONLY_TOOLS)
        report.check(not unknown, f"{agent}: only read-only tools (not allowed: {unknown or 'none'})")
        report.check(not meta.get("handoffs") and not meta.get("agents"), f"{agent}: no handoffs and no subagents")
    stories = {
        "DN-5": any(e.get("model") == "stg_paris_events__events" for e in yaml_entries("unit_tests")),
        "DN-6": (MODELS / "marts" / "fct_accessible_events.sql").is_file(),
        "DN-7": (MODELS / "marts" / "agg_events_by_arrondissement.sql").is_file(),
    }
    done = [story for story, found in stories.items() if found]
    report.check(len(done) >= 2, f"at least two of DN-5, DN-6 and DN-7 are delivered (found: {done or 'none'})")


KATAS: list[Callable[[Report], None]] = [kata_1, kata_2, kata_3, kata_4, kata_5]


def kata_level(base_ref: str) -> int:
    """Returns N for `kata-N`, the last kata for `kata-solution`, 0 for any other branch."""
    if base_ref == "kata-solution":
        return LAST_KATA
    match = re.fullmatch(r"kata-([1-5])", base_ref)
    return int(match.group(1)) if match else 0


def main(base_ref: str) -> int:
    """Runs the checks of katas 1 to N."""
    level = kata_level(base_ref)
    if not level:
        print(f"No kata checks for '{base_ref}'.")  # noqa: T201
        return 0
    report = Report()
    for number, kata in enumerate(KATAS[:level], start=1):
        print(f"\n== Kata {number}")  # noqa: T201
        kata(report)
    return 1 if report.failures else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else ""))
