# Course files

The course itself is the participant website: <https://caprogs.github.io/coding-dojo-devx/>
(sources in [`site/`](../site/), or run `uv run just site` to serve it locally).

| Folder | Content |
|---|---|
| `checks/` | `kata_check.py` (deliverables of a kata) and the product owner's acceptance tests |
| `templates/` | Skeletons to start from: `AGENTS.md`, instructions, prompt file, skill, agent, hooks, model router |
| `fallbacks/` | What to copy when an agent cannot get there in time |
| `examples/` | MCP server configuration used in the lab demo |

Check your work on a kata branch, for example the Kata 3 deliverables:

```bash
uv run python course/checks/kata_check.py kata-3
uv run python course/checks/acceptance/run.py kata-3
```
