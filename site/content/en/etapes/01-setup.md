Goal: your machine builds the whole offline warehouse and prints `PREFLIGHT OK`. No Docker, no credentials, no `.env` file.

> **Tip**: do this step **before the session** if you can. The first run downloads several hundred megabytes (dependencies, hooks, DuckDB extensions).

## Check your tools (5 min)

- A GitHub account with a **GitHub Copilot** seat.
- A current [VS Code](https://code.visualstudio.com/) with Copilot signed in: the Chat view must offer **Agent** mode.
- **git** and **[uv](https://docs.astral.sh/uv/getting-started/installation/)**. uv installs Python 3.12 and `just`.
- The **GitHub Copilot app** for the Canvas workshop (optional, there is a fallback).
- Optional: the [GitHub CLI](https://cli.github.com/) (`gh auth login`) to open pull requests from the terminal.

```bash
git --version
uv --version
```

> **Caution**: on Windows, work in WSL or Git Bash. The `just` recipes expect a POSIX shell.

## Get the repository (5 min)

Fork [CAprogs/coding-dojo-devx](https://github.com/CAprogs/coding-dojo-devx) and **uncheck** "Copy the `main` branch only": you need the `kata-*` branches.

```bash
git clone https://github.com/<you>/coding-dojo-devx.git
cd coding-dojo-devx
git remote add upstream https://github.com/CAprogs/coding-dojo-devx.git
git fetch upstream
```

Each kata starts from its branch: `kata-1` to `kata-5`. Branch `kata-N` already holds the solution of the previous kata, so nobody stays stuck from one kata to the next.

## Run the preflight (10 min)

```bash
git switch -c kata-1-<you> upstream/kata-1
uv sync --locked --all-groups
uv run just preflight
```

> **Expected result**: the build ends with `Done. PASS=3 WARN=0 ERROR=0 SKIP=0 NO-OP=0 REUSED=0 TOTAL=3`, then `PREFLIGHT OK`. A single model for now, `raw.raw_events`, and its two tests.

> **If it doesn't work**: a corporate proxy may block PyPI or `extensions.duckdb.org`; try another network. With an old uv, run `uv self update`. Otherwise, work on your partner's machine and show the output to the facilitator.

Then open the folder in VS Code and **trust the workspace** when asked.

## Meet Copilot (5 min)

In the Chat view, pick **Ask** mode and ask:

```text
Explain this repository's data flow in five bullet points, and tell me how I validate a change.
```

Look at the files quoted in the answer. Then switch to **Agent** mode, in a **new chat**:

```text
Run the project's preflight check and tell me whether my machine is ready.
```

Read each command before you approve it.

- [ ] I know which command the agent chose, and whether it found it or guessed it.
- [ ] I found the context window indicator in the chat input.

> **Remember**: without project instructions, the agent rediscovers the commands every time. Kata 1 fixes that.

## Note: commands go through `just`

The `justfile` sets the dbt and dbt-charts directories. A plain `dbt build` or `dct validate` fails. Always use `uv run just <recipe>`; `uv run just` lists the recipes. To read this site offline: `uv run just site`.
