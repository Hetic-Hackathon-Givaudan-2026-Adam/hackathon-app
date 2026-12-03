# Connecter l’API de recommandations fournie

Le contrat fourni est celui de « Givaudan AI API », version 1.0.0. Il expose `GET /`, `GET /health` et `POST /recommend`. Il ne contient pas d’adresse de serveur ni de schéma d’authentification. Un fichier OpenAPI décrit une API : il ne lance pas son serveur.

À la relecture du brief (écran 10), le client dispose du champ modifiable « Votre phrase récapitulative ». La phrase préparée reprend le produit, son idée, les saisons, la présence et le caractère explicitement choisis, les occasions, les exclusions et les exigences connues. Les sons et le podium sont identifiés comme des inspirations à interpréter ; les images ne sont pas automatiquement converties en ingrédients. Le contexte commercial reste dans « Voir le brief complet ». Après confirmation, `query` contient exactement le texte relu, sans ajout caché, et la recherche démarre automatiquement à l’écran 11. Toute modification du projet invalide la confirmation et actualise la phrase à relire. La limite est de 2 000 caractères ; aucun texte n’est tronqué automatiquement.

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

Depuis PowerShell, dans `C:\xampp\htdocs\hackathon-app\atelier-site`, arrêter le serveur du site avec Ctrl+C dans sa console, puis définir l’URL réelle et relancer **dans cette même console**, afin de conserver les autres variables déjà configurées :

```powershell
$env:ATELIER_RECOMMENDATION_API_URL="https://wispy-ripcord-overblown.ngrok-free.dev"
& "C:\xampp\htdocs\RAG\.venv\Scripts\python.exe" server.py
```

Ouvrir http://127.0.0.1:5500/creer-projet, préparer et confirmer le brief, puis cliquer sur **Rechercher les références** à l’écran 11. L’adaptateur envoie le brief confirmé à `/recommend` et adapte les champs de la réponse aux cartes existantes. Les demandes d’échantillons restent simulées. Une URL vide conserve le moteur `/atelier/chat` actuel.

Le navigateur appelle désormais `/recommendation-api/recommend` sur le serveur du site, qui transmet uniquement le JSON validé à l’URL configurée. Aucun cookie ni jeton utilisateur n’est transmis. Ce relais évite le blocage CORS observé sur le serveur distant, sans changer ses permissions. La destination est fixée par la variable du serveur, jamais par un champ envoyé par le navigateur. `/recommendation-api/health` permet de vérifier la disponibilité de ce même serveur. Le délai de recherche est limité à 165 secondes côté relais et 180 secondes côté navigateur.

## Contraintes et échantillon

L’écran 9 propose les souhaits Naturel, Vegan et Biodégradable, ainsi que Aucune exigence ou À définir, avant le récapitulatif. Ils restent des exigences à vérifier, pas des certifications des références proposées.

À l’écran 11, retenir au moins une inspiration permet de préparer une demande à l’écran 12 : destinataire, email, entreprise, adresse souhaitée, quantité facultative et précisions. Le client relit le récapitulatif avant « Confirmer la demande — simulation ». Un reçu `SIM-…` est alors affiché et téléchargeable. Les données restent en mémoire dans la page : aucun appel de commande, paiement ou expédition, aucune persistance des coordonnées. La présente API ne fournit aucune route de commande réelle. Une modification du brief invalide le reçu simulé ; un changement des inspirations impose de relire la demande.

## Périmètre et état

- Cette API recommande des parfums ; le contrat ne décrit aucune route de discussion, d’import de brief ou de commande. Le parcours et la conversation existants ne sont pas remplacés par `/recommend`.
- L’adaptateur respecte la limite de 2000 caractères, signale les critères non reconnus et les erreurs de structure, sans fabriquer de références.
- Le 3 décembre, le lien ngrok fourni a répondu à `/health` (1 479 références) et `/recommend` dans Postman (environ 141 secondes). La fraise figure dans les critères non reconnus ; le texte `answer` a inventé des notes absentes des fiches. Le site affiche donc les fiches structurées et un avertissement sur les critères non reconnus, sans reprendre ce texte généré.
- Les tests automatiques du relais utilisent un serveur de test. L’adresse ngrok peut changer ou cesser de fonctionner si l’API distante est arrêtée ; sa disponibilité ne dépend pas du site.
