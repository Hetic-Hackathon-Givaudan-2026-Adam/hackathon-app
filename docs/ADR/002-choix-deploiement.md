# ADR 002 — Choix de la stratégie de déploiement

**Projet :** Atelier — Nota  
**Établissement :** HETIC  
**Partenaire :** Givaudan  
**Événement :** Hackathon 2026  
**Responsable technique :** Adam HUSSEIN IDRIS

## Membres de l'équipe

| Nom et prénom | Rôle |
|---|---|
| Adam HUSSEIN IDRIS | Tech |
| Clarisse LIBER | Product |
| Trésor OKONDA NKOY | Product |
| Gloire De Merveille MABA NGOLI | Data |
| Christelle Samira TANOH | Data |

## 1. Statut

Décision mise en œuvre — déploiement du prototype réalisé sur Render.

La disponibilité et l'autonomie complète des services d'intelligence artificielle restent des points d'amélioration.

## 2. Contexte

Dans le cadre du hackathon HETIC × Givaudan 2026, notre équipe a développé Nota, une plateforme intelligente destinée à accompagner les clients dans la création de projets olfactifs.

Après une première phase de développement local, nous devions rendre notre prototype accessible publiquement afin de permettre sa présentation, son évaluation et sa consultation après le hackathon.

L'application devait rester accessible jusqu'au 31 décembre 2026.

L'architecture technique développée repose sur les composants suivants :

- HTML, CSS et JavaScript pour le frontend.
- Python et FastAPI pour le backend.
- Supabase pour l'authentification et la persistance des données.
- PostgreSQL pour le stockage des données.
- Des mécanismes de recommandation et de recherche de type RAG.
- Docker pour la conteneurisation.
- GitHub pour la gestion du code source.

Nous devions choisir une solution de déploiement adaptée à cette architecture, aux contraintes budgétaires et au temps disponible.

## 3. Contraintes et critères de décision

La solution de déploiement devait répondre aux critères suivants :

- Rendre l'application accessible publiquement.
- Respecter un objectif budgétaire de 0 €.
- Maintenir l'application accessible jusqu'à la fin du mois de décembre.
- Permettre l'hébergement du frontend et du backend indépendamment des ordinateurs personnels.
- Être compatible avec Docker.
- Faciliter le déploiement depuis GitHub.
- Protéger les variables d'environnement et les clés d'accès.
- Permettre la communication avec Supabase.
- Limiter la complexité de configuration et de maintenance.
- Prendre en compte les besoins spécifiques des services d'intelligence artificielle.

Le délai limité du hackathon constituait également un critère déterminant.

## 4. Solutions étudiées

### 4.1. Solution A — Oracle Cloud Infrastructure

Notre première approche consistait à utiliser une machine virtuelle Oracle Cloud Infrastructure dans le cadre de son offre gratuite.

L'objectif était d'héberger les différents composants de l'application sur une infrastructure commune :

- Frontend.
- Backend FastAPI.
- Services d'intelligence artificielle.
- Conteneurs Docker.
- Reverse proxy pour la gestion des accès HTTP et HTTPS.

#### Avantages

- Contrôle important sur l'environnement d'exécution.
- Possibilité de personnaliser l'infrastructure.
- Possibilité d'héberger plusieurs services sur une même machine.
- Potentiel d'autonomie des services d'intelligence artificielle.
- Compatibilité avec Docker Compose.

#### Inconvénients

- Configuration et administration plus complexes.
- Responsabilité supplémentaire concernant la sécurité du serveur.
- Nécessité de gérer les mises à jour et la disponibilité de l'infrastructure.
- Dépendance à la disponibilité des ressources gratuites.
- Temps de mise en place plus important.

#### Résultat de l'expérimentation

Nous avons tenté de créer une machine virtuelle utilisant une instance Ampere A1 dans la région de Paris.

Cependant, plusieurs tentatives ont échoué en raison d'une capacité insuffisante dans la zone de disponibilité sélectionnée.

Cette contrainte nous empêchait de garantir la mise en place de l'infrastructure dans les délais du hackathon.

Nous avons donc décidé de ne pas poursuivre cette solution pour le déploiement immédiat du prototype.

### 4.2. Solution B — Render

La deuxième approche consistait à utiliser Render pour héberger séparément le frontend et le backend de l'application.

Render permet de déployer des services à partir d'un dépôt GitHub et d'utiliser des images Docker adaptées à chaque composant.

Supabase reste utilisé comme service externe pour l'authentification et la base de données.

#### Avantages

- Mise en place relativement rapide.
- Intégration avec GitHub.
- Compatibilité avec Docker.
- Gestion simplifiée des variables d'environnement.
- Accès public sécurisé en HTTPS.
- Consultation des journaux de déploiement.
- Séparation des services frontend et backend.
- Réduction des tâches d'administration système.
- Offre gratuite adaptée aux besoins immédiats du prototype.

#### Inconvénients

- Ressources limitées dans le cadre de l'offre gratuite.
- Mise en veille possible des services en cas d'inactivité.
- Temps de réponse potentiellement plus long lors du redémarrage.
- Dépendance aux quotas et aux conditions de l'hébergeur.
- Ressources insuffisantes pour garantir l'exécution autonome de certains modèles d'intelligence artificielle.
- Contrôle moins important sur l'infrastructure qu'avec une machine virtuelle dédiée.

## 5. Comparaison des solutions

| Critère | Oracle Cloud Infrastructure | Render |
|---|---|---|
| Coût envisagé | 0 € | 0 € |
| Compatibilité Docker | Oui | Oui |
| Rapidité de mise en place | Moyenne à faible | Élevée |
| Administration système | À notre charge | Principalement gérée par la plateforme |
| Intégration GitHub | Configuration nécessaire | Intégration disponible |
| Gestion HTTPS | À configurer | Intégrée |
| Contrôle de l'infrastructure | Élevé | Limité |
| Hébergement autonome de l'IA | Potentiellement possible | Limité par les ressources gratuites |
| Disponibilité des ressources | Création de l'instance bloquée | Services déployés avec succès |
| Adaptation aux délais du hackathon | Insuffisante dans notre situation | Satisfaisante |

Oracle Cloud présentait un potentiel intéressant pour construire une infrastructure plus autonome. Cependant, son indisponibilité au moment du déploiement constituait un obstacle majeur.

Render représentait un compromis plus adapté aux contraintes immédiates du projet.

## 6. Décision retenue

Nous avons retenu Render comme solution de déploiement du prototype Nota.

Cette décision repose principalement sur les éléments suivants :

- La nécessité de disposer rapidement d'une application accessible publiquement.
- L'indisponibilité des ressources Oracle Cloud lors de nos tentatives.
- La compatibilité avec notre infrastructure Docker.
- La simplicité d'intégration avec GitHub.
- La possibilité de séparer le frontend et le backend.
- L'objectif de respecter les contraintes budgétaires du hackathon.

Nous avons conservé Supabase comme service d'authentification et de gestion des données.

Cette décision privilégie la faisabilité et la rapidité de déploiement plutôt que le contrôle complet de l'infrastructure.

## 7. Architecture de déploiement retenue

L'architecture repose sur plusieurs services distincts.

```mermaid
flowchart TD
    U[Utilisateur] -->|HTTPS| F[Frontend - Render]
    F -->|API REST / HTTPS| B[Backend FastAPI - Render]
    F -->|Authentification et données autorisées| S[Supabase]
    B -->|Accès aux données| S
    F -->|Passerelle de recommandation| R[Service IA externe]
    S --> P[PostgreSQL]
    G[GitHub - branche main] -->|Déploiement Docker| F
    G -->|Déploiement Docker| B
```

### 7.1. Frontend

Le frontend est hébergé dans un service Docker sur Render.

Il assure :

- L'affichage de l'interface utilisateur.
- Le parcours de création de projets.
- La communication avec le backend.
- L'accès aux fonctionnalités d'authentification.
- La présentation des recommandations et des demandes d'échantillons.

Adresse publique :

https://atelier-frontend-bs1u.onrender.com/

### 7.2. Backend

Le backend Python utilise FastAPI et est hébergé dans un service Docker distinct.

Il assure notamment :

- Le traitement des requêtes API.
- La gestion de certaines opérations métier.
- La validation des sessions utilisateur pour les opérations protégées.
- La communication avec Supabase.
- L'exposition des fonctionnalités backend disponibles.

Adresse publique :

https://hackathon-app-8qv4.onrender.com

### 7.3. Base de données et authentification

Supabase fournit les services suivants :

- Authentification des utilisateurs.
- Gestion des comptes.
- Base de données PostgreSQL.
- Persistance des projets et des informations associées.
- Isolation des données à travers les politiques Row Level Security.

L'utilisation d'un service de base de données externe permet de conserver les données indépendamment du cycle de vie des conteneurs Render.

### 7.4. Services d'intelligence artificielle

L'hébergement gratuit de Render ne permet pas de garantir l'exécution autonome de l'ensemble des modèles et services d'intelligence artificielle envisagés.

Le prototype utilise donc également un service de recommandation externe, accessible à travers une passerelle applicative.

Cette dépendance constitue une limite de l'architecture actuelle.

Le frontend, le backend et Supabase fonctionnent indépendamment des ordinateurs personnels de l'équipe, mais cette autonomie ne s'étend pas encore à l'ensemble des services d'intelligence artificielle.

## 8. Organisation du déploiement

Le code source est centralisé dans un monorepo GitHub.

Les deux composants applicatifs disposent de leurs propres Dockerfiles.

L'organisation des branches repose sur les principes suivants :

- Les branches de fonctionnalités permettent de développer et de tester les modifications.
- La branche `develop` permet d'intégrer les différentes contributions.
- La branche `main` correspond à la version destinée au déploiement public.

Les modifications sont intégrées à travers des pull requests.

Render est configuré pour déployer les services à partir de la branche `main`.

Cette organisation permet de séparer le développement courant de la version publique du prototype.

## 9. Sécurité

Plusieurs mesures ont été mises en place afin de limiter les risques liés au déploiement public :

- Utilisation de connexions HTTPS.
- Stockage des variables d'environnement dans la configuration des services.
- Exclusion des fichiers contenant des secrets du dépôt GitHub.
- Séparation des clés publiques et des clés privilégiées de Supabase.
- Conservation de la clé `service_role` exclusivement côté backend.
- Authentification des utilisateurs.
- Vérification des sessions pour les opérations protégées.
- Isolation des données avec les politiques Row Level Security.
- Désactivation de certains modes de test dans l'environnement public.
- Limitation des informations transmises au service externe de recommandation.

Ces mesures constituent une première base de sécurité adaptée au prototype.

Elles ne constituent toutefois pas une certification de sécurité ou de conformité pour une mise en production industrielle.

## 10. Conséquences de la décision

### Points positifs

- Le frontend et le backend sont accessibles publiquement.
- L'application peut être consultée sans lancer les services sur les ordinateurs personnels des développeurs.
- Les données sont conservées dans une infrastructure externe.
- Les environnements applicatifs sont reproductibles grâce à Docker.
- Le déploiement est associé à une version du code source disponible sur GitHub.
- L'infrastructure est compatible avec l'objectif budgétaire immédiat du hackathon.
- La maintenance du prototype est simplifiée.

### Limites et compromis

- Les services gratuits peuvent présenter des délais de redémarrage.
- La disponibilité dépend des quotas et des conditions de l'hébergeur.
- L'autonomie complète du moteur d'intelligence artificielle n'est pas garantie.
- Certaines fonctionnalités dépendent encore de services externes.
- L'intégration du catalogue officiel de Givaudan reste à réaliser.
- La supervision et les mécanismes de reprise après incident restent à renforcer.
- L'architecture ne garantit pas encore un niveau de disponibilité industrielle.

## 11. Validation technique

Les vérifications réalisées pendant le projet ont notamment porté sur :

- La construction des images Docker.
- Le démarrage des conteneurs frontend et backend.
- L'accessibilité publique du frontend.
- L'accessibilité du backend et de son endpoint de santé.
- L'exécution des tests frontend et backend dans l'environnement local.
- L'intégration des contributions dans le dépôt GitHub commun.
- La configuration du déploiement depuis la branche `main`.

Le fonctionnement complet de toutes les fonctionnalités d'intelligence artificielle et leur disponibilité continue restent à valider indépendamment.

## 12. Perspectives d'évolution

Dans le cadre d'une future mise en production industrielle, nous envisageons les améliorations suivantes :

- Héberger les services d'intelligence artificielle sur une infrastructure adaptée.
- Réduire les dépendances aux ordinateurs personnels.
- Intégrer le catalogue officiel de Givaudan.
- Mettre en place des mécanismes de cache pour les recommandations.
- Renforcer l'automatisation des tests et du déploiement.
- Mettre en place une supervision des services.
- Améliorer la gestion des erreurs et des indisponibilités.
- Renforcer les audits de sécurité.
- Prévoir une stratégie de sauvegarde et de reprise après incident.
- Adapter les ressources d'hébergement à la charge réelle de l'application.

## 13. Conclusion

Le choix de Render résulte d'une adaptation aux contraintes techniques, budgétaires et temporelles rencontrées pendant le hackathon.

Notre première approche, basée sur Oracle Cloud Infrastructure, offrait davantage de possibilités en matière de contrôle et d'autonomie. Cependant, l'indisponibilité des ressources nécessaires nous a conduits à rechercher une alternative.

Render nous a permis de déployer le frontend et le backend de Nota, tout en conservant Supabase pour l'authentification et la persistance des données.

Cette décision constitue un compromis adapté à la phase de prototypage. Elle ne représente pas nécessairement l'architecture définitive d'une future solution industrielle.

Le principal enseignement de cette expérience est qu'une décision architecturale doit prendre en compte non seulement les avantages théoriques d'une technologie, mais également sa disponibilité réelle, les ressources nécessaires, les délais et les contraintes du projet.
