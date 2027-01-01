You built a pipeline, and above all a **harness** around an agent. Now say what helped, and what you take home.

## Score your harness (10 min)

In pairs, a score from 0 to 2 per line.

| Dimension | 0 | 1 | 2 |
|---|---|---|---|
| Context | none | generic or long | short, verifiable, scoped |
| Proof | manual checks | commands exist | fast, deterministic, run by the agent |
| Permissions | allow all | broad list | exact commands, a hook on the irreversible |
| Procedures | none | prompt pasted each time | prompt file and well-described skill |
| Roles | none | agent with broad tools | read-only role, human decision |
| Cost | not tracked | tracked | model chosen per task, fresh chats |

- [ ] We have a score per dimension, and we know which one to improve first.

## Look at two pull requests (10 min)

Two teams show their diff: what the reviewer agent found, what a person finds on top, what CI had already blocked.

Also compare the numbers reported in the pull requests: model, number of requests, context. Which task really needed a strong model?

## Commit to Monday (10 min)

For your real project, write down:

- [ ] the single command that tells an agent "done";
- [ ] three lines that belong in its `AGENTS.md`;
- [ ] one procedure worth a skill;
- [ ] one command no agent may run, and what stops it.

> **Remember**: you do not trust an agent, you build the means to check its work.

## Note: going further

Undelivered stories stay in the [backlog](#/backlog), including DN-4 as a bonus. The full solution is on the `kata-solution` branch. Export your progress from the footer if you want to pick it up elsewhere.
