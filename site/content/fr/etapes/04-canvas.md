Le Kata 2 a produit des marts qui passent leurs tests. Ils affichent pourtant des lignes étranges, parce que des règles n'ont jamais été dites. Cet atelier les écrit, **avec** l'agent, dans un **canvas** : un document que vous modifiez tous les deux en direct.

> **Si ça ne marche pas** : le canvas est une fonctionnalité récente de l'application GitHub Copilot. Sans elle, faites l'atelier dans VS Code : créez `docs/business-rules.md` et rédigez-le avec le mode **Agent**. Le livrable est le même.

## Ouvrir le canvas (5 min)

Dans l'application GitHub Copilot, ouvrez le repo cloné, puis :

```text
/create-canvas Un canvas pour co-rédiger les règles métier du projet : un glossaire (terme, définition) et un tableau de règles (identifiant, règle, story, modèle), exportables dans docs/business-rules.md
```

Une extension de canvas peut être créée dans `.github/extensions/`. C'est un outil d'atelier : elle n'a pas à entrer dans votre pull request.

## Écrire le glossaire (5 min)

Définissez, en une phrase chacun, les mots sur lesquels l'équipe pourrait se tromper : **événement**, **gabarit** (`template_id`), **créneau**, **événement permanent** (une période, aucun créneau), **événement en cours**.

- [ ] Deux personnes qui lisent une définition comprennent la même chose.

## Trouver les règles dans les données (10 min)

Demandez à l'agent d'enquêter, sans corriger quoi que ce soit :

```text
Compare dim_events et fct_today_events avec data/sample/generate_sample.py.
Regarde les lignes sample-007, 008, 010 à 013. Qu'est-ce qui surprendrait une personne qui visite le site ?
```

Puis décidez, en tant que métier. Numérotez vos règles `BR-1`, `BR-2`, etc. Au minimum :

- quand affiche-t-on une **adresse** ? et un **point sur la carte** ?
- quand un événement **sans créneau** a-t-il lieu aujourd'hui ?
- quand un événement est-il **accessible** ?

> **À retenir** : une règle est bonne si l'on peut écrire le test qui échoue quand elle est violée. « Les adresses doivent être propres » n'est pas une règle.

## Enregistrer les règles et le dictionnaire (10 min)

Exportez le canvas dans `docs/business-rules.md`, avec pour chaque règle la story et le modèle concernés, et un tableau des cas limites repérés dans l'échantillon. Demandez ensuite à l'agent de reporter les définitions dans les `description` des fichiers `_<couche>__models.yml`.

> **Résultat attendu** : `docs/business-rules.md` contient le glossaire, des règles numérotées et les cas limites. Les colonnes clés ont une description dans les YAML.

```bash
git add docs src/transformation
git commit -m "docs: write the business rules and data dictionary"
git push
```

La branche du Kata 3 contient une version de référence de ce document : comparez-la avec la vôtre.
