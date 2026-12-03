# Déploiement d’Atelier sur Render

Les deux services existants utilisent leur Dockerfile. Render termine TLS et dirige chaque requête vers le port du service. Le navigateur appelle FastAPI en HTTPS et conserve les appels `/sensory/*` sur l’origine du frontend. Le contrôle de session et du rôle client sur les deux routes sensorielles est effectué côté frontend Python auprès de Supabase Auth et de PostgREST, avec le jeton du client et la clé publiable. Le proxy de recommandation envoie uniquement le contrat métier et refuse les redirections. [Ports et TLS sur Render](https://render.com/docs/web-services)

## Réglages des services

| Réglage | Frontend | Backend |
| --- | --- | --- |
| Service HTTPS | `https://atelier-frontend-bs1u.onrender.com` | `https://hackathon-app-8qv4.onrender.com` |
| Runtime | Docker | Docker |
| Root Directory | `atelier-site` | `atelier-rag-api` |
| Dockerfile Path et Build Context relatifs à la racine du service | `./Dockerfile` et `.` | `./Dockerfile` et `.` |
| Docker Command | Laisser vide pour utiliser le CMD | Laisser vide pour utiliser le CMD |
| Health Check Path | `/js/runtime-config.js` | `/health` |
| Branche cible | `main` après validation | `main` après validation |

Le frontend lit `PORT` et son image fixe `ATELIER_BIND_HOST=0.0.0.0`. FastAPI écoute sur `0.0.0.0:8001` selon le CMD de son image. Les deux images utilisent l’UID 10001. [Docker sur Render](https://render.com/docs/docker)

| Variable | Frontend | Backend |
| --- | --- | --- |
| `PORT` | `5500` | `8001` |
| `SUPABASE_URL` | Origine HTTPS du projet Supabase de l’équipe | Même origine |
| `SUPABASE_ANON_KEY` | Clé publiable ou JWT historique `anon` du projet | Même clé publique |
| `SUPABASE_SERVICE_ROLE_KEY` | À retirer de l’environnement du frontend | Secret du projet, uniquement si la suppression de compte est activée |
| `ATELIER_PUBLIC_DEPLOYMENT` | `1`. Render fournit aussi `RENDER=true` | Sans objet |
| `ATELIER_API_URL` | `https://hackathon-app-8qv4.onrender.com` | Sans objet |
| `ALLOWED_ORIGINS` | Sans objet | `https://atelier-frontend-bs1u.onrender.com` sans slash final |
| `ATELIER_RECOMMEND_API_URL` | Base HTTPS approuvée par l’équipe et accessible depuis Render. Vide tant qu’elle reste inconnue | Sans objet |
| `USE_LLM` | Sans objet | `0` sans Ollama opérationnel. `1` après validation du moteur |
| `OLLAMA_HOST` | Sans objet | URL réseau atteignable et approuvée si Ollama est disponible. Laisser absent pour le déploiement dégradé |
| `CHAT_MODEL` et `EMBED_MODEL` | Sans objet | `qwen2.5:3b` et `bge-m3`, valeurs par défaut |
| `LLM_TIMEOUT`, `LLM_IMPORT_TIMEOUT`, `EXPLAIN_TIMEOUT` | Sans objet | Défauts respectifs `45`, `60` et `40` secondes. Le navigateur attend 90 s pour le chat et l’import |
| `ATELIER_DATA_DIR` | Sans objet | Par défaut `/app/data`. Renseigner un chemin autorisé lorsque le catalogue est fourni |

Retirer les anciennes valeurs de `ATELIER_CHAT_URL`, `ATELIER_SENSORY_CHAT_URL`, `ATELIER_RAG_TEST_API_URL`, `ATELIER_RAG_TEST_MODE`, `ATELIER_PERSONAL_RAG_MODE` et `ATELIER_CHRISTELLE_RAG_MODE` sur le frontend Render. Les deux modes de test sont désactivés sur un déploiement public. `/sensory-api` reste réservé au Compose avec Caddy et au service sensoriel approuvé. `/api/health` sert ce même Compose. Le frontend Render interroge directement `/health` sur FastAPI. [Variables fournies par Render](https://render.com/docs/environment-variables)

FastAPI autorise les méthodes GET et POST et les en-têtes de prévol, dont `Authorization`. CORS règle les accès navigateur. L’authentification de chaque route reste nécessaire pour les appels directs. Les deux Dockerfiles copient par liste ciblée et leurs contextes excluent les fichiers d’environnement. Le frontend copie les images, photos, sons, frames et la vidéo, et installe `pypdf` pour les PDF textuels. Le backend installe notamment `pypdf`, `python-docx`, `python-multipart`, `httpx`, `numpy` et le client Ollama. Son image inclut uniquement `display_names.json` dans le dossier de données. Le catalogue et les modèles doivent être mis à disposition séparément.

## Contrats consommés

| Route | Requête et réponse | Dépendances |
| --- | --- | --- |
| `POST /atelier/chat` | JSON `{projectState,userInput,context}`. `userInput` peut être nul au premier tour. Réponse `Turn` avec `message`, `step`, `projectUpdates` et, selon l’étape, choix, `blends` ou action | Client Supabase, projets visibles via RLS, catalogue pour les références, Ollama pour extraction, explications et embeddings |
| `POST /atelier/question` | JSON `{projectState,question}`. Réponse `{answer,answered}` | Client Supabase, modèle conversationnel. L’appel est indépendant de `USE_LLM` et renvoie `answered:false` si le modèle échoue |
| `POST /atelier/brief/import` | Multipart `file` TXT, DOCX ou PDF textuel, 10 Mio max. Réponse `{fileName,summary,projectName,fields,found,missing}` | Client Supabase, bibliothèques de lecture. Extraction par mots-clés si le modèle est indisponible |
| `POST /atelier/projects/save` | JSON `{project,expected_revision,snapshot}`. Renvoie le résultat de la RPC `atelier_save_project`. Révision obsolète en 409 | Client Supabase, RPC et permissions. Le navigateur peut appeler la même RPC en cas d’indisponibilité réseau reconnue |
| `GET /health` | État Ollama, modèles installés, catalogue et type de recherche | Accessible publiquement. HTTP 200 peut coexister avec l’absence du catalogue ou d’Ollama |
| `POST /sensory/brief` | Fichier brut avec `X-Filename` encodé, 10 Mio max. Réponse `{text}` | Client Supabase sur déploiement public. Extraction locale sans appel IA |
| `POST /sensory/recommend` | JSON avec `query` validé (3 à 2 000 caractères). Le relayage produit `{query,top_k:3}` vers `POST /recommend`. Le navigateur envoie aussi `semantic_weight:0.4`, le proxy existant laisse le moteur utiliser son défaut. Réponse attendue avec `answer`, `criteria`, `invalid_criteria`, `recommendations` | Client Supabase sur déploiement public et moteur externe approuvé. Les critères comprennent les tableaux `characters`, `seasons`, `times_of_day`, `required_notes`, `excluded_notes`. Chaque référence contient `name`, `description`, `family`, `character`, `seasons`, `times_of_day`, `top_notes`, `heart_notes`, `base_notes` |
| `POST /sensory-api/atelier/chat` | Contrat alternatif Caddy. `projectState.step=reveal`, texte du brief dans `userInput` et `context`. Le site lit `message` et `blends` | Service sensoriel séparé, image et données approuvées, Ollama du Compose |

Les erreurs d’authentification des routes sensorielles renvoient 401, les profils non clients 403 et l’indisponibilité de la vérification 503. Le moteur de recommandation absent, inaccessible ou produisant du JSON illisible entraîne 503. Un statut HTTP d’erreur amont entraîne 502, et un timeout direct 504. Une réponse de structure invalide est rejetée par le navigateur. En cas d’échec, l’écran garde le brief pour réessayer et ne présente aucune référence issue de la requête échouée.

Sans Ollama, le backend utilise la recherche lexicale si le catalogue est présent, des règles d’extraction et des explications fixes selon le parcours. Sans catalogue exploitable, une recherche qui requiert la banque peut échouer avec 503. L’interface conserve son mode de simulation existant après validation de session et selon le type d’erreur. Les références du scénario simulé sont signalées comme telles. Une erreur de catalogue 503 générique ne déclenche pas automatiquement ce mode.

## Cache

Le cache de recommandations est une Map de l’onglet. Une réponse doit respecter le schéma pour y entrer. La clé comprend l’endpoint, le texte confirmé et les paramètres demandés par l’adaptateur. Le cache expire après 30 minutes, garde au plus 20 réponses et partage les requêtes simultanées identiques. Changement de compte, événement d’authentification ou fermeture/navigation de la page réinitialisent le cache. Un résultat déjà obtenu peut être relu dans son onglet avant expiration. Une nouvelle recherche exige une session vérifiée côté serveur.

L’API RAG dispose aussi d’un cache mémoire d’extraction et d’un fichier `embeddings_cache.npz` pour les vecteurs non lexicaux, réutilisé si l’empreinte du catalogue, des textes et de l’embedder correspond. L’UID d’exécution doit pouvoir écrire dans le dossier de données pour générer le fichier. Celui-ci est éphémère sur Render gratuit. Aucun de ces caches ne constitue un stock persistant de réponses précalculées. [Limites du plan gratuit](https://render.com/docs/free)

## Mise en ligne et validation

1. Faire relire la branche dédiée, puis suivre le circuit PR vers `develop` et promotion vers `main`. Vérifier que `main` contient l’intégration `39a0d50` et la correction validée.
2. Préparer les réglages ci-dessus sur les services existants. Vérifier le projet Supabase et les redirections Auth vers l’origine du site et `/profil` si nécessaire. Déployer le backend depuis `main`, puis le frontend depuis le même commit.
3. Vérifier le chargement du site, de `/js/runtime-config.js`, de la vidéo, d’une photo et d’un son. Tester le prévol CORS backend depuis l’origine exacte, puis une origine tiers. Vérifier la connexion, les deux imports, un tour Nota et l’enregistrement avec un compte client de test. Vérifier 401 sans session ou avec jeton expiré, 403 avec un compte commercial, et 404 sur les ponts de test.
4. Si les moteurs sont autorisés et disponibles, tester le catalogue, les références sensorielles et la récupération après erreur avec des briefs fictifs. Laisser le mode dégradé explicite si une dépendance manque. En cas de retour arrière, sélectionner une version revue qui conserve les contrôles d’accès.

L’équipe IA doit fournir une origine autorisée pour `/recommend`, confirmer son contrat et ses dépendances et fournir l’accès à Ollama et au catalogue si Nota doit produire des références. Le service tiers reçoit le texte confirmé, qui peut contenir des informations client. Son autorisation doit couvrir cet usage. L’équipe backend doit traiter l’exposition directe de `/docs`, `/redoc`, `/openapi.json` et les diagnostics détaillés de `/health`, dont certaines raisons d’échec peuvent contenir un message d’exception amont. Proposer une sonde publique minimale, un diagnostic privé et la désactivation de la documentation interactive en production. Réévaluer aussi les plafonds de requête et de concurrence quand Caddy est absent, notamment sur l’import FastAPI et les appels IA authentifiés. L’équipe Supabase doit confirmer les droits en place sur `profiles.role`, la RPC et les redirections. Render gratuit impose des démarrages à froid et un système de fichiers éphémère.
