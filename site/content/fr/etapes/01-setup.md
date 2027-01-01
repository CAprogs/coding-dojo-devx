Objectif : ton poste construit tout l'entrepôt hors ligne et affiche `PREFLIGHT OK`. Aucun Docker, aucun identifiant, aucun fichier `.env`.

> **Astuce** : fais cette étape **avant la séance** si tu peux. Le premier lancement télécharge plusieurs centaines de mégaoctets (dépendances, hooks, extensions DuckDB).

## Vérifier les outils (5 min)

- Un compte GitHub avec un siège **GitHub Copilot**.
- [VS Code](https://code.visualstudio.com/) à jour, Copilot connecté : la vue Chat doit proposer le mode **Agent**.
- **git** et **[uv](https://docs.astral.sh/uv/getting-started/installation/)**. uv installe Python 3.12 et `just`.
- L'application **GitHub Copilot** pour l'atelier Canvas (facultative, un repli existe).
- Facultatif : la [CLI GitHub](https://cli.github.com/) (`gh auth login`) pour ouvrir les pull requests depuis le terminal.

```bash
git --version
uv --version
```

> **Attention** : sous Windows, travaille dans WSL ou Git Bash. Les recettes `just` supposent un shell POSIX.

## Récupérer le repo (5 min)

Fais un fork de [CAprogs/coding-dojo-devx](https://github.com/CAprogs/coding-dojo-devx) en **décochant** « Copy the `main` branch only » : tu as besoin des branches `kata-*`.

```bash
git clone https://github.com/<toi>/coding-dojo-devx.git
cd coding-dojo-devx
git remote add upstream https://github.com/CAprogs/coding-dojo-devx.git
git fetch upstream
```

Chaque kata part de sa branche : `kata-1` à `kata-5`. La branche `kata-N` contient déjà la solution du kata précédent, donc personne ne reste bloqué d'un kata à l'autre.

## Lancer le preflight (10 min)

```bash
git switch -c kata-1-<toi> upstream/kata-1
uv sync --locked --all-groups
uv run just preflight
```

> **Résultat attendu** : la construction se termine par `Done. PASS=3 WARN=0 ERROR=0 SKIP=0 NO-OP=0 REUSED=0 TOTAL=3`, puis `PREFLIGHT OK`. Un seul modèle pour l'instant, `raw.raw_events`, et ses deux tests.

> **Si ça ne marche pas** : un proxy d'entreprise peut bloquer PyPI ou `extensions.duckdb.org` ; essaie un autre réseau. Avec un vieux uv, lance `uv self update`. Sinon, travaille sur le poste de ton binôme et montre la sortie à l'animateur.

Ouvre ensuite le dossier dans VS Code et **approuve l'espace de travail** (*Trust*) quand il le demande.

## Faire connaissance avec Copilot (5 min)

Dans la vue Chat, choisis le mode **Ask** et demande :

```text
Explique le flux de données de ce repo en cinq puces, et dis-moi comment je valide un changement.
```

Regarde les fichiers cités dans la réponse. Passe ensuite en mode **Agent**, dans un **nouveau chat** :

```text
Lance le preflight du projet et dis-moi si ma machine est prête.
```

Lis chaque commande avant de l'approuver.

- [ ] Je sais quelle commande l'agent a choisie, et s'il l'a trouvée ou devinée.
- [ ] J'ai repéré l'indicateur de fenêtre de contexte dans la zone de saisie du chat.

> **À retenir** : sans instructions de projet, l'agent redécouvre les commandes à chaque fois. Le Kata 1 corrige ça.

## Note : les commandes passent par `just`

Le `justfile` fixe les dossiers de dbt et de dbt-charts. Un `dbt build` ou un `dct validate` tapé directement échoue. Utilise toujours `uv run just <recette>` ; `uv run just` liste les recettes. Pour suivre ce site hors ligne : `uv run just site`.
