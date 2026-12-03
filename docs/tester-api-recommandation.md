# Connecter l’API de recommandations fournie

Le contrat fourni est celui de « Givaudan AI API », version 1.0.0. Il expose `GET /`, `GET /health` et `POST /recommend`. Il ne contient pas d’adresse de serveur ni de schéma d’authentification. Un fichier OpenAPI décrit une API : il ne lance pas son serveur.

Dans le parcours sensoriel, l’écran 9 « Avons-nous bien compris votre projet ? » assemble tout le parcours en un texte (produit, idée, saisons, caractère, sons, podium, occasions, cible, exclusions, exigences). Le client le valide ou le modifie, puis voit le récapitulatif et clique sur **Voir ma recommandation**. L’écran 10 envoie exactement ce texte validé (2 000 caractères maximum) et affiche les trois parfums proposés, avec leur pyramide olfactive. **Commander un échantillon** enregistre le projet (Mes projets) et la commande (Mes commandes), puis affiche l’écran de remerciement.

## Tester dans Postman

1. Importer le fichier `openapi.json` avec **Import → Files**.
2. Créer une variable `baseUrl` contenant l’adresse réelle du serveur, sans `/docs` et sans `/openapi.json`.
3. Envoyer **GET** `{{baseUrl}}/health` : attendre une réponse HTTP 200.
4. Envoyer **POST** `{{baseUrl}}/recommend`, onglet **Body → raw → JSON** :

```json
{
  "query": "Je souhaite un parfum boisé discret pour le quotidien, sans vanille.",
  "top_k": 3,
  "semantic_weight": 0.4
}
```

La réponse attendue contient `recommendations`, `criteria`, `invalid_criteria`, `answer` et les temps d’exécution. Les recommandations contiennent notamment `name`, `description`, `family`, `top_notes`, `heart_notes`, `base_notes`. Un statut 422 indique un corps invalide : `query` doit contenir 3–2000 caractères, `top_k` 1–20 et `semantic_weight` 0–1.

## Brancher le site

Le navigateur appelle `POST /sensory/recommend` sur le serveur du site (`server.py`), qui transmet uniquement `{"query": …, "top_k": 3}` à `POST /recommend`. Aucun cookie ni jeton utilisateur n’est transmis, et ce relais évite le blocage CORS. La destination est fixée par la variable `ATELIER_RECOMMEND_API_URL` (par exemple `http://127.0.0.1:8000` en local), jamais par le navigateur. Sans adresse configurée, le relais renvoie HTTP 503.

```powershell
$env:ATELIER_RECOMMEND_API_URL="https://wispy-ripcord-overblown.ngrok-free.dev"
python server.py
```

Le délai est de 300 secondes côté relais et 330 secondes côté navigateur. Le moteur (Ollama sur CPU) met souvent 1 à 2 minutes, et ngrok coupe les requêtes au-delà de 5 minutes.

## Périmètre et état

- Cette API recommande des parfums ; le contrat ne décrit aucune route de discussion, d’import de brief ou de commande. Le parcours et la conversation existants ne sont pas remplacés par `/recommend`.
- Le site respecte la limite de 2 000 caractères et n’invente aucune référence : en cas d’erreur, il propose de réessayer.
- Le 3 décembre, le lien ngrok fourni a répondu à `/health` (1 479 références) et à `/recommend` (environ 141 secondes). Les cartes affichent les fiches structurées (famille, notes de tête, de cœur et de fond). Le texte « Pourquoi cette piste » vient du champ `answer`, généré par le modèle ; à défaut, la description de la fiche est affichée.
- Les tests automatiques du relais utilisent un serveur de test. L’adresse ngrok peut changer ou cesser de fonctionner si l’API distante est arrêtée ; sa disponibilité ne dépend pas du site.


## Cache du site

Le module `atelier-site/js/recommendation-api.js` est conservé et raccordé à
`/sensory/recommend` dans le nouveau parcours. Il conserve les réponses valides
30 minutes en mémoire dans l'onglet (20 entrées maximum), et regroupe les appels
identiques simultanés. Il ne conserve ni les erreurs ni les réponses incomplètes.
Le compte, la phrase et l'adresse du relais séparent les résultats ; une
 déconnexion ou un changement de compte vide le cache. Aucun brief n'est stocké
par ce cache dans `localStorage`. Recharger la page le vide. La première recherche
et les recherches entre plusieurs ordinateurs dépendent toujours du moteur distant.
