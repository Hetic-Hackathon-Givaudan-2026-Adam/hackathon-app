# Atelier — Hackathon HETIC × Givaudan 2026

**URL publique de l’application** — à renseigner après le déploiement. Le déploiement est en préparation.

## Présentation du projet

Atelier est un prototype de plateforme de commande de fragrances. Il aide un client à traduire un besoin produit en brief exploitable, à trouver une composition dans le catalogue Givaudan et à préparer une demande d’échantillon ou un échange avec un expert. L’assistant structure les informations au fil de la conversation et fournit un récapitulatif pour faciliter la reprise du dossier par l’équipe commerciale.

- **Brief** — saisie guidée, réponses en texte libre et import de fichiers PDF textuels, DOCX et TXT. Les champs extraits peuvent être relus et complétés.
- **Recommandations** — une composition à la fois, jusqu’à trois propositions sur demande. Le parcours oriente le client vers un expert quand aucune composition ne convient ou que les propositions sont épuisées.
- **Suivi** — espaces client et commercial, avec des écrans de suivi des projets, des demandes, des commandes et des messages. Les parcours authentifiés dépendent du projet Supabase et de ses droits.

## Architecture technique

| Composant | Implémentation dans le dépôt |
| --- | --- |
| Interface | HTML5, CSS3 et JavaScript Vanilla, servis par un serveur HTTP Python. Le SDK Supabase JS est chargé depuis un CDN. |
| API | Python, FastAPI et Uvicorn. Échanges REST en JSON et import de fichiers en multipart. |
| Identité et données métier | Supabase Auth et PostgreSQL via PostgREST, avec des politiques de sécurité au niveau des lignes (RLS). |
| Recherche et IA | RAG dans FastAPI, catalogue sur le système de fichiers de l’API, Ollama avec `bge-m3` pour les embeddings et `qwen2.5:3b` pour l’extraction et les explications. |
| Versionnement | Git et GitHub. |

```mermaid
flowchart LR
    subgraph Local["Poste de développement"]
        Site["Serveur du site · 5500"]
        Browser["Navigateur"]
        API["FastAPI et moteur RAG · 8001"]
        Data["Catalogue autorisé"]
        Ollama["Ollama · 11434"]
        Site -->|Pages et configuration publique| Browser
        Browser -->|Brief, tours et jeton utilisateur| API
        API --> Data
        API -->|Extraction, explications et embeddings| Ollama
    end
    subgraph Remote["Services distants"]
        Auth["Supabase Auth"]
        DB["PostgREST → PostgreSQL avec RLS"]
    end
    Browser --> Auth
    Browser --> DB
    API -->|Validation du jeton| Auth
    API -->|Requêtes avec le jeton utilisateur| DB
```

Cette architecture décrit le code en place. L’[ADR 001](docs/ADR/001-choix-technologies.md) est toujours au statut « Proposé » et décrit une pile antérieure.

## Structure du monorepo

```text
hackathon-app/
├── atelier-site/
│   ├── *.html, css/, js/       # Pages, styles et logique navigateur
│   ├── server.py              # Serveur HTTP et configuration publique
│   ├── supabase/              # Schéma, migrations et tests SQL
│   └── tests/                 # Tests JavaScript
├── atelier-rag-api/
│   ├── app/                   # FastAPI, authentification et moteur RAG
│   ├── data/                  # Instructions et données autorisées en local
│   ├── tests/                 # Tests Python
│   ├── scripts/, evaluation/ # Outils et cas d’évaluation
│   └── requirements.txt      # Dépendances Python
├── docs/ADR/                  # Décisions techniques
├── .github/ISSUE_TEMPLATE/    # Modèles de tickets GitHub
├── .devcontainer/             # Configuration de conteneur de développement
├── compose.yaml               # Service de développement dev
├── start.sh                   # Préparation et démarrage local
├── check.sh                   # Vérifications de disponibilité
├── stop.sh                    # Arrêt des processus suivis par les scripts
├── AGENTS.md                  # Règles de travail dans le dépôt
├── CLAUDE.md                  # Renvoi à AGENTS.md
└── README.md
```

Les deux applications contiennent leur propre README et leur modèle `.env.example`. Pour le lancement du monorepo, suivre la procédure ci-dessous.

## Prérequis

- Git et un accès au dépôt officiel.
- Linux, ou WSL avec les outils Linux, pour les scripts. Ils utilisent Bash, `curl`, `nohup`, `setsid`, `ps` et, pour l’arrêt, `/proc`.
- Python 3 avec les modules `venv` et `pip`. Le dépôt ne fixe pas de version minimale et les dépendances Python ne sont pas épinglées. Python 3.14.4 est la version utilisée pour les vérifications locales de cette mise à jour.
- Un navigateur récent et un accès réseau à PyPI pour l’installation, au CDN pour le SDK Supabase et au projet Supabase de l’équipe pour les parcours authentifiés.
- Ollama et un accès autorisé au catalogue du challenge pour le parcours RAG complet. Node.js est utilisé pour les tests JavaScript, avec Node 22 comme version vérifiée.

## Installation

```bash
git clone https://github.com/Hetic-Hackathon-Givaudan-2026-Adam/hackathon-app
cd hackathon-app
cp -n atelier-rag-api/.env.example .env
```

Renseigner le fichier `.env` à la racine avant le premier démarrage. `start.sh` crée l’environnement virtuel `atelier-rag-api/.venv` et installe les dépendances de `requirements.txt` au premier lancement ou lorsque ce fichier change. Le frontend est servi directement, sans compilation ni installation npm.

## Configuration des variables d’environnement

`start.sh` et `check.sh` chargent le `.env` de la racine comme un fichier Bash. Utiliser des affectations `NOM=valeur` sans espaces autour de `=` et des guillemets si nécessaire. Pour un lancement manuel, exporter les variables dans l’environnement des processus. Le [modèle backend](atelier-rag-api/.env.example) couvre les deux applications. Le [modèle du site](atelier-site/.env.example) décrit le sous-ensemble public.

| Variable | Rôle et configuration |
| --- | --- |
| `SUPABASE_URL` | URL du projet commun au site et à l’API, par exemple `https://<projet>.supabase.co`. |
| `SUPABASE_ANON_KEY` | Clé publiable ou clé historique `anon`, par exemple `<clé-publique-du-projet>`. Le serveur du site la transmet au navigateur. Les droits dépendent du jeton utilisateur et des politiques RLS. |
| `SUPABASE_SERVICE_ROLE_KEY` | Secret utilisé par l’API pour la suppression de compte. Laisser vide si ce parcours est inutile. Cette clé peut contourner la RLS et doit rester côté serveur. |
| `ATELIER_API_URL` | URL de FastAPI telle que le navigateur peut la joindre. Par défaut `http://127.0.0.1:8001`. |
| `ALLOWED_ORIGINS` | Origines autorisées par FastAPI, séparées par des virgules. Les valeurs locales par défaut sont `http://localhost:5500,http://127.0.0.1:5500`. |
| `OLLAMA_HOST` | Adresse d’Ollama visible par l’API. Par défaut `http://127.0.0.1:11434`. |
| `CHAT_MODEL`, `EMBED_MODEL` | Modèles installés sur l’instance Ollama. Valeurs par défaut `qwen2.5:3b` et `bge-m3`. |
| `USE_LLM` | `1` par défaut. `0` désactive les appels au modèle conversationnel. La recherche vectorielle reste configurée séparément. |
| `EXPLAIN_TIMEOUT` | Délai de génération de l’explication, 40 s par défaut. Avec `LLM_TIMEOUT` (45 s par défaut), garder une somme inférieure aux 90 s d’attente du site. |
| `ATELIER_DATA_DIR` | Répertoire du catalogue si les fichiers sont stockés hors de `atelier-rag-api/data/`. Utiliser un chemin absolu propre à la machine. |

## Démarrage, diagnostic et arrêt

Depuis la racine du dépôt, lancer le site et l’API, puis contrôler leur disponibilité.

```bash
./start.sh
./check.sh
```

| Point d’accès | Adresse locale |
| --- | --- |
| Site | http://localhost:5500 |
| Santé de FastAPI | http://127.0.0.1:8001/health |
| Documentation interactive FastAPI | http://127.0.0.1:8001/docs |
| Ollama, si local | http://127.0.0.1:11434 |

Les ports du site et de FastAPI sont fixés à 5500 et 8001. `start.sh` peut démarrer un Ollama local disponible dans le `PATH` si l’URL configurée ne répond pas. Il vérifie ensuite seulement que les deux services HTTP répondent. `check.sh` est plus strict. Il renvoie un code non nul si le site, FastAPI, le catalogue, les deux modèles, l’index vectoriel ou l’accès aux paramètres de Supabase Auth échouent. Il contrôle toujours l’API locale, même si le navigateur cible une API distante. Le contrôle Auth vérifie l’accès à l’endpoint de configuration, sans tester de connexion utilisateur ou de politique RLS.

En cas d’échec, vérifier que les ports sont libres, puis consulter `.atelier-run/frontend.log`, `.atelier-run/api.log` et, si lancé par le script, `.atelier-run/ollama.log`. Si l’API répond, consulter `/health` pour distinguer l’absence de catalogue, de modèles ou de recherche vectorielle. Lors de la première indexation, le délai de démarrage peut être dépassé alors que le processus travaille encore. Consulter le journal avant de relancer.

```bash
./stop.sh
```

Le script consulte les fichiers PID de `.atelier-run/` et vérifie les processus dans `/proc` avant de les arrêter. Une instance Ollama déjà lancée séparément se gère avec son propre mode de lancement.

## Configuration de Supabase

Utiliser le projet de développement fourni par l’équipe. Supabase Auth gère les sessions. Le navigateur et FastAPI utilisent le jeton de l’utilisateur pour les opérations PostgREST qui lui sont permises. PostgreSQL conserve notamment les profils, les projets, l’état des briefs et les données de suivi. Les politiques RLS encadrent les accès selon le propriétaire, le rôle et les relations métier.

Sur un projet vierge autorisé, appliquer les scripts de [`atelier-site/supabase/`](atelier-site/supabase/) dans cet ordre. Sur le projet partagé, confirmer avec l’équipe les scripts déjà appliqués avant toute intervention.

1. `schema.sql` — profils et projets.
2. `policies.sql` — politiques d’accès initiales.
3. `02_domain_tables.sql` — tables métier.
4. `03_security_policies.sql` — politiques de sécurité métier.
5. `04_fix_security.sql` — correction des droits d’envoi de messages.
6. `05_auth_trigger.sql` — création du profil à l’inscription.
7. `06_grant_permissions.sql` — permissions SQL.
8. `07_integration.sql` — intégration des parcours authentifiés.
9. `08_profile_integration.sql` — intégration du profil.

`tests/isolation.sql` est un test SQL à réserver à un environnement de test autorisé. Pour la confirmation de changement d’adresse, autoriser l’URL exacte du site suivie de `/profil` dans les redirections Supabase Auth. Garder la clé de rôle de service dans l’environnement privé de l’API.

## Configuration du RAG et de l’IA

Obtenir le catalogue par le canal autorisé de l’équipe. Placer `compositions_parfumees.json` dans `atelier-rag-api/data/` ou dans `ATELIER_DATA_DIR`. Le référentiel `referentiel_ingredients.csv` complète la validation des notes lors de l’import. Le CSV des compositions sert de référence. Voir la [documentation des données](atelier-rag-api/data/README.md) pour les formats.

Pour utiliser un Ollama local lancé séparément, démarrer `ollama serve` si aucun service ne tourne déjà, puis installer les modèles dans cette instance avant de lancer Atelier.

```bash
ollama pull qwen2.5:3b
ollama pull bge-m3
```

`start.sh` ne télécharge aucun modèle et utilise par défaut `.atelier-run/models` comme stockage lorsqu’il démarre lui-même Ollama. Dans ce cas, installer les modèles dans l’instance démarrée par le script, puis redémarrer l’API afin qu’elle charge l’index vectoriel. FastAPI classe les compositions avec les embeddings, applique les règles métier et fournit au modèle le contexte de la composition retenue pour rédiger une explication.

- Avec un catalogue lisible, une indisponibilité des embeddings fait basculer le classement en recherche lexicale.
- Si l’extraction par le modèle échoue, l’API utilise les mots-clés. À l’import, les champs manquants restent à compléter. Si l’explication échoue ou ne passe pas les contrôles, l’API affiche un texte fixe.
- Sans catalogue, FastAPI démarre avec une banque vide. Une demande de recommandation qui requiert la banque peut retourner une erreur HTTP 503.
- Si l’API est injoignable, dépasse le délai ou signale l’erreur spécifique `ollama_unavailable`, le chat peut passer en simulation dans le navigateur après vérification de la session. Les tours simulés sont signalés et ne produisent ni enregistrement métier ni envoi. Les erreurs d’authentification, de droits et de persistance restent visibles. L’import de brief nécessite l’API.

Avec une API distante autorisée, renseigner son URL HTTPS dans `ATELIER_API_URL`. Cette API doit autoriser l’origine du site dans `ALLOWED_ORIGINS` et utiliser le même projet Supabase. Elle traite les briefs sur son propre hôte et doit y avoir accès au catalogue et à son instance Ollama. L’API utilisée localement écoute uniquement sur l’interface de boucle locale.

## Tests et qualité

Après installation des dépendances Python, lancer depuis la racine.

```bash
(cd atelier-rag-api && .venv/bin/python -m pytest -q)
node --test atelier-site/tests/*.test.cjs
./check.sh
```

Les tests Python simulent le modèle et la recherche selon les cas. Les tests qui nécessitent les données du challenge peuvent être ignorés si le catalogue est absent. Les tests JavaScript couvrent des comportements ciblés et peuvent être lancés sans serveur. `check.sh` complète ces suites par des sondes sur les services démarrés.

## Workflow Git et collaboration

| Branche | Usage |
| --- | --- |
| `main` | Version stable |
| `develop` | Intégration |
| `feature/*` | Nouvelles fonctionnalités et travaux sur branche dédiée |
| `hotfix/*` | Corrections urgentes |

Créer un ticket GitHub à l’aide des modèles de `.github/ISSUE_TEMPLATE/`, travailler sur une branche dédiée et proposer les changements par Pull Request. Faire relire la PR avant toute fusion vers une branche protégée. Consigner les décisions techniques dans `docs/ADR/` et suivre les règles d’[AGENTS.md](AGENTS.md).

## Sécurité et confidentialité

- Garder les fichiers `.env` hors du versionnement et utiliser uniquement des valeurs fictives dans les exemples. Vérifier en particulier que les secrets n’apparaissent ni dans le frontend, ni dans les journaux partagés, ni dans les tickets.
- Réserver la clé de rôle de service à l’environnement privé de l’API. Les politiques RLS restent indispensables avec une clé publique.
- Conserver les données du catalogue dans les emplacements autorisés. Les fichiers sources du challenge et les caches d’embeddings `.npz` dans le dossier de données sont ignorés par Git. Les règles excluent également les environnements virtuels, les caches de tests et `.atelier-run/`. Vérifier les exclusions si le catalogue est déplacé.
- Utiliser des données fictives pour les tests et les captures partagées. L’API lit les fichiers de brief en mémoire. La validation peut enregistrer les champs extraits et le nom du fichier dans Supabase. Utiliser uniquement des services autorisés pour traiter ces données.

## Déploiement et état du projet

Le déploiement public est en préparation. Le README du site référence une démo simulée distincte du monorepo connecté. `compose.yaml` définit uniquement un service de développement. Le dev container conserve des ports et une commande npm liés à l’ancienne arborescence. Son démarrage reste à valider. Aucun workflow de CI/CD n’est présent dans `.github/`.

Le RAG peut produire un fichier local d’embeddings. Le Cache IA applicatif reste à implémenter.

## Organisation de l’équipe

- **Tech** — architecture et développement de l’application.
- **Data/IA** — collecte, préparation et analyse des données.
- **Product** — besoins utilisateurs, fonctionnalités et expérience.
- **Évaluation** — tests et évaluation de la solution.
