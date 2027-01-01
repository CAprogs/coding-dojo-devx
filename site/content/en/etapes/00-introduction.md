You are joining the **DataNova** team: its product shows what is happening in Paris today, based on the "Que Faire à Paris" open data. The ingestion pipeline exists. The business models, the tests, the dashboard and everything that guides an agent are yours to build.

The goal of the dojo is not to write SQL faster. It is to learn to **frame an agent** so that its work can be verified.

## Place yourself on the vibe coding scale (5 min)

Six ways of working with an AI. Pick the one that best describes your last week, honestly.

| Level | How you work | Your proof that it works |
|---|---|---|
| 1. Autocomplete | You write, the AI finishes your lines | you read every line |
| 2. Chat | You ask, you copy, you adapt | you read and you try |
| 3. Guided agent | The agent edits, you approve each action | you follow what it does |
| 4. Vibe coding | The agent does it, you judge by the result | "looks like it works" |
| 5. Spec first | Spec and plan approved before any code | tests and diff review |
| 6. Orchestration | Several agents, automatic guardrails | CI, hooks, review, human decision |

> **Remember**: no level is "the right one". A throwaway prototype can be built at level 4. A model that feeds a product needs level 5 at least.

## The PDD loop (10 min)

PDD, *Prompt-Driven Development*, means the request is a deliverable: you write it, review it and version it.

1. **Specify**: the business question, the grain, the columns, the rules, the edge cases.
2. **Plan**: the agent proposes its steps, you correct them before it writes.
3. **Generate**: the agent implements what was approved, nothing more.
4. **Prove**: a command says yes or no (tests, lint, build). The agent runs it itself.

When the proof fails, you go back to the spec or the code, not to "try again".

## The agentic building blocks (15 min)

You will add them one by one. Together they form the **harness**: everything around the model.

| Block | File | What it brings | Added in |
|---|---|---|---|
| Repository instructions | `AGENTS.md` | commands, definition of done, hard limits | Kata 1 |
| Scoped instructions | `.github/instructions/*.instructions.md` | conventions loaded only for some files | Kata 1 |
| Prompt file | `.github/prompts/*.prompt.md` | a reusable request, called with `/` | Kata 2 |
| Canvas | GitHub Copilot app | writing a document together with the agent | Workshop |
| Hooks | `.github/hooks/*.json` | a script that runs before or after an action | Kata 3 |
| Model router | `~/.agents/model-routers/` | the right model for each task | Kata 3 |
| Skill | `.github/skills/*/SKILL.md` | a procedure the agent loads when useful | Kata 4 |
| Custom agent | `.github/agents/*.agent.md` | a role with limited tools | Lab |
| Sessions and worktrees | Agents window | several tasks in parallel without collisions | Lab, Kata 5 |

> **Caution**: a line in a Markdown file steers the model, it prevents nothing. What must be guaranteed goes through a test, a hook, permissions or CI.
