**Stories** : [DN-2](#/backlog) (jamais d'adresse incomplète) et [DN-3](#/backlog) (les événements permanents ont lieu aujourd'hui). Vous transformez les règles du canvas en **tests unitaires**, puis vous posez des **garde-fous** qui agissent tout seuls.

```bash
git fetch upstream
git switch -c kata-3-<toi> upstream/kata-3
uv run just dbt-build-ci
```

## Écrire les tests, et les voir échouer (15 min)

Nouveau chat, mode **Agent** :

```text
Lis docs/business-rules.md. Écris des tests unitaires dbt pour les règles de DN-2 et DN-3 sur dim_events,
dans models/marts/_marts__unit_tests.yml. Lignes minimales, dates en 2000 ou 2099.
Ne modifie aucun modèle. Lance uv run just dbt-unit et montre-moi les échecs.
```

Relisez les tests avant tout : ils sont désormais la définition de la règle.

> **Résultat attendu** : **rouge**. Avec un test par story, la sortie se termine par `Done. PASS=0 WARN=0 ERROR=2 SKIP=0 NO-OP=0 REUSED=0 TOTAL=2`. Collez cette sortie dans la pull request.

> **Attention** : un test écrit après le correctif, et jamais vu rouge, ne prouve rien. Il peut très bien ne rien tester.

## Corriger jusqu'au vert (10 min)

```text
Corrige dim_events pour que les tests passent, sans modifier les tests.
Puis lance uv run just dbt-build-ci et uv run just lint-sql.
```

Vérifiez ensuite avec les tests d'acceptation de la responsable produit, que l'agent n'a pas écrits :

```bash
uv run python course/checks/acceptance/run.py kata-3
```

> **Résultat attendu** : `dbt-unit` affiche `PASS=2`, le build complet passe (référence : `PASS=25`) et les tests d'acceptation aussi.

> **Si ça ne marche pas** : des tests de référence sont dans `course/fallbacks/kata-3/`.

## Poser un hook de garde (15 min)

Un hook est un script que le harnais exécute avant ou après une action de l'agent. Il ne dépend pas de la bonne volonté du modèle.

**1. Le script d'abord.** Demandez à l'agent :

```text
Écris .github/hooks/guard.py, un hook preToolUse en bibliothèque standard. Il lit un événement JSON sur stdin
(toolName et toolArgs, ou tool_name et tool_input ; toolArgs peut être une chaîne JSON).
S'il s'agit d'une commande dbt, dct ou just visant la cible prod, ou d'une modification de uv.lock,
il affiche {"permissionDecision": "deny", "permissionDecisionReason": "..."} ; sinon {}.
```

**2. Testez-le à la main**, dans votre terminal :

```bash
echo '{"toolName":"run_in_terminal","toolArgs":"{\"command\":\"uv run dbt run --target prod\"}"}' | uv run python .github/hooks/guard.py
```

**3. Déclarez-le ensuite** :

```bash
cp course/templates/guardrails.json .github/hooks/
```

Le modèle déclare aussi un `postToolUse`, `dbt_parse.py`, qui renvoie les erreurs de `dbt parse` à l'agent. Écrivez-le si vous avez le temps, sinon retirez ce bloc.

> **Attention** : un `preToolUse` qui plante **refuse toutes les actions**. Si l'agent ne peut plus rien faire, retirez `guardrails.json`, corrigez le script, puis remettez-le.

**4. Vérifiez en vrai**, sans danger : demandez à l'agent de lancer `echo dbt run --target prod`. La commande ne fait qu'afficher du texte, et le hook doit la refuser.

> **Si ça ne marche pas** : les hooks sont en préversion et une organisation peut les désactiver. `uv run python course/checks/kata_check.py kata-3` rejoue le hook avec des événements simulés : c'est votre preuve.

> **À retenir** : ce hook lit du texte, il se contourne. C'est un garde-fou, pas une frontière de sécurité.

## Router les modèles (10 min)

Tout ne demande pas le modèle le plus cher. Un **model router** choisit selon la tâche.

```bash
mkdir -p ~/.agents/model-routers
cp course/templates/dojo.model-router.yaml ~/.agents/model-routers/
```

Sous Windows, le dossier est `%USERPROFILE%\.agents\model-routers\`. Activez le réglage `chat.copilot.modelRouter.enabled`, puis choisissez **Dojo router** dans le sélecteur de modèles. Posez une question de conception, puis demandez un renommage, et regardez quel modèle a répondu.

- [ ] J'ai vu deux modèles différents répondre, ou je sais pourquoi non.

> **Si ça ne marche pas** : le routeur est en préversion. Choisissez le modèle à la main, ou **Auto**.

Terminez par la pull request :

```bash
uv run python course/checks/kata_check.py kata-3
git add src/transformation .github/hooks docs
git commit -m "fix(dbt): complete addresses and ongoing events, guard the prod target"
git push -u origin kata-3-<toi>
gh pr create --repo CAprogs/coding-dojo-devx --base kata-3
```
