# Rétrospective sur l'utilisation de l'intelligence artificielle

**Projet :** Atelier — Nota  
**Établissement :** HETIC  
**Partenaire :** Givaudan  
**Événement :** Hackathon 2026

## Membres de l'équipe

| Nom et prénom | Rôle |
|---|---|
| Adam HUSSEIN IDRIS | Tech |
| Clarisse LIBER | Product |
| Trésor OKONDA NKOY | Product |
| Gloire De Merveille MABA NGOLI | Data |
| Christelle Samira TANOH | Data |

## 1. Contexte

Dans le cadre du hackathon HETIC × Givaudan, l'intelligence artificielle a occupé une place importante dans notre projet Nota.

Nous l'avons abordée sous deux dimensions complémentaires :

- L'intelligence artificielle comme composante du produit, afin d'accompagner les utilisateurs dans l'expression de leurs besoins et la recommandation de compositions olfactives.
- L'intelligence artificielle comme outil d'assistance au développement, à l'analyse technique, à la documentation et à la résolution de problèmes.

Cette double utilisation nous a permis d'expérimenter les avantages de l'IA, mais également d'en identifier les limites dans un contexte de développement collectif et de mise en production.

## 2. L'intelligence artificielle au sein de Nota

L'objectif de Nota est d'accompagner les utilisateurs dans la formulation de leurs besoins olfactifs et de faciliter leur orientation vers des recommandations adaptées.

L'intelligence artificielle intervient notamment dans :

- L'analyse des besoins exprimés par les utilisateurs.
- La structuration des informations recueillies.
- L'exploitation des préférences olfactives.
- La recherche de compositions pertinentes.
- La personnalisation des recommandations.

Nous avons notamment travaillé sur une approche RAG (Retrieval-Augmented Generation), qui consiste à exploiter des données de référence afin d'améliorer la pertinence des réponses produites.

Cette approche permet de mieux orienter les recommandations à partir des informations disponibles, plutôt que de s'appuyer uniquement sur les connaissances générales d'un modèle de langage.

Toutefois, notre prototype ne constitue pas encore une solution industrielle complète. L'intégration du catalogue officiel de Givaudan, la validation métier des recommandations et l'amélioration de la disponibilité des services restent des étapes importantes.

## 3. L'intelligence artificielle comme outil de développement

### 3.1. Les usages techniques

Des outils d'assistance comme ChatGPT et Codex ont été utilisés pendant le développement du projet.

Ils ont notamment contribué aux missions suivantes :

| Domaine | Utilisation de l'IA |
|---|---|
| Analyse technique | Compréhension de l'architecture et du code existant. |
| Développement | Proposition de corrections et d'améliorations ciblées. |
| Git | Analyse des branches et assistance à la résolution des conflits. |
| Docker | Préparation et vérification des configurations de conteneurisation. |
| Déploiement | Diagnostic des erreurs et comparaison de solutions d'hébergement. |
| Base de données | Analyse des mécanismes de stockage et préparation de requêtes SQL. |
| Sécurité | Identification de risques liés aux accès et aux variables d'environnement. |
| Tests | Préparation de scénarios de test et analyse des résultats. |
| Documentation | Structuration et rédaction de la documentation technique. |

L'utilisation de ces outils nous a permis d'explorer plusieurs solutions plus rapidement et de mieux comprendre certaines difficultés techniques.

### 3.2. Les bénéfices observés

L'un des principaux avantages de l'intelligence artificielle a été le gain de temps dans les phases de recherche, de diagnostic et de préparation des solutions.

Dans un hackathon, où le temps disponible est limité, cette assistance nous a permis de consacrer davantage d'attention à l'intégration du produit et à la résolution des problèmes prioritaires.

L'IA a également constitué un support d'apprentissage. Elle nous a aidés à comprendre certains concepts techniques, à analyser des messages d'erreur et à comparer différentes approches avant de prendre une décision.

## 4. Les limites rencontrées

### 4.1. L'IA ne connaît pas toujours l'environnement réel

Les outils d'intelligence artificielle peuvent proposer des solutions techniquement pertinentes sans disposer d'une vision complète de l'environnement dans lequel elles seront exécutées.

Pendant le projet, certains outils ne pouvaient pas accéder directement à notre environnement Docker, à notre base Supabase ou à nos services déployés sur Render.

Dans ces situations, une solution proposée ou un test simulé ne garantissait pas le fonctionnement réel de l'application.

Nous avons donc dû effectuer des vérifications complémentaires dans notre propre environnement.

Cette expérience nous a appris à distinguer :

- Une solution proposée.
- Une solution implémentée.
- Une solution testée dans un environnement simulé.
- Une solution réellement validée dans l'environnement cible.

### 4.2. Le risque de modifications excessives

Une autre difficulté concernait le périmètre des modifications proposées par l'intelligence artificielle.

Une demande trop générale pouvait conduire à des changements dépassant le besoin initial, avec un risque d'interférence avec les fonctionnalités développées par d'autres membres de l'équipe.

Pour limiter ce risque, nous avons progressivement formulé des instructions plus précises, en définissant les fichiers concernés, les contraintes techniques et les modifications interdites.

Nous avons notamment privilégié des audits en lecture seule avant les interventions sensibles.

### 4.3. La dépendance aux ressources et aux services externes

L'intégration de l'intelligence artificielle dans Nota a également soulevé des difficultés liées à l'hébergement.

L'exécution des modèles et des mécanismes de recommandation nécessite des ressources informatiques qui ne sont pas toujours compatibles avec les offres d'hébergement gratuites.

Certaines fonctionnalités dépendaient donc encore d'un service externe, avec des contraintes de disponibilité et de temps de réponse.

Bien que le frontend, le backend et la base de données soient hébergés en ligne, l'autonomie complète de l'ensemble des services d'intelligence artificielle reste un axe d'amélioration.

Cette difficulté nous a montré qu'il est nécessaire de réfléchir à l'hébergement et à la disponibilité des modèles dès la conception d'un produit intégrant de l'IA.

### 4.4. La sécurité et la confidentialité

L'utilisation de l'intelligence artificielle nécessite une attention particulière concernant les données manipulées.

Dans notre projet, les informations des clients, les identifiants techniques, les clés d'accès et les données métiers doivent être protégés.

Nous avons intégré des mécanismes d'authentification et d'isolation des données avec Supabase, notamment à travers les politiques Row Level Security (RLS).

Nous avons également cherché à limiter les informations transmises aux services de recommandation aux données nécessaires à leur fonctionnement.

Ces mesures constituent une première base de sécurité, mais ne remplacent pas un audit complet ni une validation de conformité avant une utilisation industrielle.

## 5. Exemples concrets d'utilisation de l'IA

### 5.1. Préparation du déploiement

L'intelligence artificielle nous a accompagnés dans l'analyse de différentes solutions d'hébergement et dans la préparation des configurations Docker.

Notre première approche reposait sur une machine virtuelle Oracle Cloud. Cependant, l'indisponibilité des ressources nécessaires nous a obligés à revoir cette stratégie.

Nous avons finalement retenu Render pour héberger le frontend et le backend, tout en conservant Supabase pour l'authentification et le stockage des données.

Cet exemple montre que l'IA peut faciliter la comparaison des solutions, mais que la décision finale doit tenir compte des contraintes réellement rencontrées.

### 5.2. Intégration des contributions GitHub

Lors de l'intégration des différentes branches, l'intelligence artificielle nous a aidés à analyser les conflits et à identifier les fonctionnalités à préserver.

Cependant, la résolution des conflits ne pouvait pas reposer uniquement sur une fusion automatique.

Il était nécessaire de comprendre les contributions de chaque membre, de préserver les comportements attendus et de vérifier le fonctionnement du produit après intégration.

Les tests exécutés dans notre environnement ont constitué une étape essentielle de validation.

### 5.3. Préparation d'une commande livrée pour la démonstration

Avant la présentation finale, nous souhaitions disposer d'une commande livrée permettant de montrer le parcours d'évaluation des échantillons.

Notre première réflexion consistait à envisager le développement d'une fonctionnalité administrative de modification des statuts.

Nous avons finalement demandé à Codex d'effectuer un audit en lecture seule du code existant.

Cet audit a permis d'identifier que les commandes étaient déjà enregistrées dans Supabase, dans la table `atelier_preferences`, et que le formulaire d'évaluation était déjà disponible pour les commandes livrées.

Nous avons ainsi pu préparer une commande fictive pour un compte de démonstration, sans modifier les fichiers du projet ni redéployer l'application.

Cet exemple illustre un usage pertinent de l'intelligence artificielle : analyser l'existant avant de proposer un nouveau développement.

Il montre également que la meilleure solution n'est pas nécessairement celle qui génère le plus de code, mais celle qui répond au besoin avec le moins de complexité et de risques.

## 6. Notre méthode de travail avec l'IA

Au cours du hackathon, nous avons progressivement adopté une méthode plus structurée pour utiliser les outils d'intelligence artificielle.

| Étape | Objectif |
|---|---|
| 1. Définition du besoin | Expliquer précisément le problème à résoudre. |
| 2. Analyse de l'existant | Comprendre le code avant de le modifier. |
| 3. Définition des contraintes | Limiter le périmètre d'intervention de l'IA. |
| 4. Proposition de solution | Comparer les approches et identifier les risques. |
| 5. Implémentation | Appliquer les modifications dans une branche dédiée. |
| 6. Vérification | Examiner les différences et exécuter les tests. |
| 7. Validation humaine | Décider si la solution peut être intégrée. |
| 8. Documentation | Conserver une trace des décisions et des limites. |

Cette méthode nous a permis de mieux encadrer l'utilisation de l'IA et de conserver la maîtrise des décisions techniques.

## 7. Ce que nous ferions différemment

Pour un prochain projet, nous souhaiterions améliorer notre utilisation de l'intelligence artificielle sur plusieurs aspects :

- Définir dès le départ des règles communes d'utilisation de l'IA au sein de l'équipe.
- Documenter davantage les décisions prises avec son assistance.
- Éviter les demandes trop générales pouvant entraîner des modifications non souhaitées.
- Automatiser les tests afin de vérifier plus rapidement le code généré.
- Renforcer les contrôles de sécurité et de confidentialité.
- Anticiper les besoins en ressources informatiques des modèles.
- Préparer des mécanismes de cache et des scénarios de fonctionnement dégradé.
- Réduire les dépendances aux infrastructures personnelles.
- Prévoir une validation métier des recommandations produites.

L'objectif serait d'utiliser l'intelligence artificielle de manière plus fiable, reproductible et maîtrisée, aussi bien dans le développement que dans le produit final.

## 8. Conclusion

L'intelligence artificielle a constitué un levier important dans la réalisation de Nota. Elle nous a permis d'accélérer certaines tâches, d'explorer différentes solutions et de mieux comprendre les difficultés rencontrées.

Cependant, cette expérience nous a également montré que l'intelligence artificielle ne garantit ni la qualité du code, ni la sécurité d'une application, ni la disponibilité d'un service.

Son efficacité dépend de la précision des instructions, de la compréhension du contexte et de la capacité des utilisateurs à vérifier les résultats.

Nous retenons donc que l'intelligence artificielle doit rester un outil d'assistance à la décision et au développement, et non un substitut à la responsabilité humaine.

Notre principal apprentissage est que savoir utiliser l'intelligence artificielle ne consiste pas uniquement à savoir générer du code ou des réponses, mais également à savoir questionner, vérifier, corriger et valider ce qu'elle produit.
