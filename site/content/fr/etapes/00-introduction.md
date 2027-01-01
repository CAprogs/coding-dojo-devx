Tu rejoins l'équipe **DataNova** : son produit montre ce qui se passe à Paris aujourd'hui, à partir des données ouvertes « Que Faire à Paris ». Le pipeline d'ingestion existe. Les modèles métier, les tests, le tableau de bord et tout ce qui guide un agent restent à construire.

Le but du dojo n'est pas d'écrire du SQL plus vite. C'est d'apprendre à **cadrer un agent** pour que son travail soit vérifiable.

## Te situer sur l'échelle du vibe coding (5 min)

Six façons de travailler avec une IA. Choisis celle qui décrit le mieux ta semaine dernière, sans tricher.

| Niveau | Ta façon de faire | Ta preuve que ça marche |
|---|---|---|
| 1. Autocomplétion | Tu écris, l'IA termine tes lignes | tu lis chaque ligne |
| 2. Chat | Tu demandes, tu copies, tu adaptes | tu lis et tu essaies |
| 3. Agent accompagné | L'agent modifie, tu approuves chaque action | tu suis ce qu'il fait |
| 4. Vibe coding | L'agent fait, tu juges au résultat | « ça a l'air de marcher » |
| 5. Spec d'abord | Spec et plan approuvés avant le code | tests et relecture du diff |
| 6. Orchestration | Plusieurs agents, garde-fous automatiques | CI, hooks, revue, décision humaine |

> **À retenir** : aucun niveau n'est « le bon ». Un prototype jetable peut se faire au niveau 4. Un modèle qui alimente un produit demande au moins le niveau 5.

## La boucle PDD (10 min)

PDD, pour *Prompt-Driven Development*, veut dire que la demande est un livrable : on l'écrit, on la relit, on la versionne.

1. **Spécifier** : la question métier, le grain, les colonnes, les règles, les cas limites.
2. **Planifier** : l'agent propose ses étapes, tu corriges avant qu'il écrive.
3. **Générer** : l'agent implémente ce qui a été approuvé, rien de plus.
4. **Prouver** : une commande dit oui ou non (tests, lint, build). L'agent la lance lui-même.

Si la preuve échoue, on revient à la spec ou au code, pas au « essaie encore ».

## Les briques agentiques (15 min)

Tu vas les poser une par une. Ensemble, elles forment le **harnais** : tout ce qui entoure le modèle.

| Brique | Fichier | Ce qu'elle apporte | Posée au |
|---|---|---|---|
| Instructions du repo | `AGENTS.md` | les commandes, la définition de « fini », les interdits | Kata 1 |
| Instructions ciblées | `.github/instructions/*.instructions.md` | des conventions chargées seulement pour certains fichiers | Kata 1 |
| Prompt file | `.github/prompts/*.prompt.md` | une demande réutilisable, appelée avec `/` | Kata 2 |
| Canvas | application GitHub Copilot | co-rédiger un document avec l'agent | Atelier |
| Hooks | `.github/hooks/*.json` | un script qui s'exécute avant ou après une action | Kata 3 |
| Model router | `~/.agents/model-routers/` | le bon modèle selon la tâche | Kata 3 |
| Skill | `.github/skills/*/SKILL.md` | une procédure que l'agent charge quand elle est utile | Kata 4 |
| Agent personnalisé | `.github/agents/*.agent.md` | un rôle avec des outils limités | Labo |
| Sessions et worktrees | Agents window | plusieurs tâches en parallèle sans se gêner | Labo, Kata 5 |

> **Attention** : une consigne dans un fichier Markdown oriente le modèle, elle ne l'empêche de rien. Ce qui doit être garanti passe par un test, un hook, des permissions ou la CI.
