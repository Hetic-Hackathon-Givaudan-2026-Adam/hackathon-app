# Rétrospective sur la collaboration en équipe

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

## 1. Contexte et objectifs

Dans le cadre du hackathon HETIC × Givaudan, notre équipe a conçu et développé Nota, une plateforme digitale destinée à accompagner les clients dans la création de projets olfactifs, depuis l'expression de leurs besoins jusqu'à la recommandation et à la demande d'échantillons.

Notre objectif était de proposer une expérience utilisateur cohérente, personnalisée et accessible, tout en construisant un prototype technique fonctionnel dans un délai limité.

La réalisation de ce projet a nécessité une collaboration entre trois domaines complémentaires : Product, Data et Tech.

## 2. Organisation et répartition des responsabilités

Nous avons organisé notre travail autour de trois pôles :

- **Product :** compréhension des besoins métiers, définition du parcours utilisateur, conception de l'expérience et préparation de la présentation du produit.
- **Data :** exploitation des données, développement des mécanismes de recommandation et intégration des fonctionnalités d'intelligence artificielle.
- **Tech :** architecture technique, authentification, gestion de la base de données, intégration des différentes contributions, sécurité et déploiement de l'application.

Cette répartition nous a permis d'avancer en parallèle tout en mobilisant les compétences de chaque membre de l'équipe.

Cependant, les dépendances entre ces trois pôles ont nécessité une coordination régulière, notamment lorsque les fonctionnalités développées devaient être intégrées dans une version commune du produit.

## 3. Ce qui a bien fonctionné

### 3.1. La complémentarité des compétences

La diversité des compétences au sein de l'équipe a constitué un avantage important.

Le travail du pôle Product a permis d'orienter le développement vers les besoins des utilisateurs. Le pôle Data a apporté les mécanismes de recommandation et de personnalisation, tandis que le pôle Tech a assuré la construction et l'intégration de l'infrastructure nécessaire au fonctionnement de l'application.

Cette complémentarité nous a permis de dépasser la simple conception d'une maquette et de proposer un prototype accessible en ligne.

### 3.2. La centralisation du travail technique

La centralisation du frontend et du backend dans un dépôt GitHub unique a constitué une amélioration importante de notre organisation.

L'utilisation de branches dédiées, de pull requests et d'une branche principale destinée au déploiement a permis de mieux structurer les contributions et de limiter les modifications directes sur la version stable.

La conteneurisation avec Docker a également facilité la reproductibilité des environnements techniques et la préparation du déploiement.

### 3.3. Notre capacité d'adaptation

Malgré les contraintes de temps et les difficultés techniques, nous avons su adapter nos choix afin de poursuivre le développement du projet.

Lorsque notre première solution d'hébergement sur Oracle Cloud n'a pas pu être mise en place en raison d'un manque de ressources disponibles, nous avons réorienté notre stratégie vers Render.

Cette capacité d'adaptation nous a permis de disposer d'un frontend et d'un backend accessibles publiquement pour la présentation finale.

## 4. Difficultés rencontrées

### 4.1. L'intégration des contributions

L'une des principales difficultés a été l'intégration de fonctionnalités développées simultanément.

Au début du projet, le frontend et le backend étaient répartis dans plusieurs dépôts. Cette organisation a progressivement rendu la synchronisation du code et la préparation du déploiement plus complexes.

Certaines branches évoluaient également à des rythmes différents. Lors de leur intégration, nous avons rencontré des conflits de fusion nécessitant une analyse des modifications et des tests supplémentaires.

Cette situation nous a montré que le développement parallèle est efficace uniquement lorsqu'il s'accompagne de règles communes et d'une intégration régulière.

### 4.2. La coordination entre les différents pôles

Les évolutions du parcours utilisateur avaient parfois des conséquences sur les fonctionnalités Data et sur l'architecture technique.

Une modification du frontend pouvait, par exemple, nécessiter une adaptation des échanges avec une API ou une vérification des données enregistrées dans Supabase.

Ces interdépendances ont mis en évidence l'importance de définir les interfaces, les formats de données et les responsabilités avant de développer certaines fonctionnalités.

### 4.3. Les contraintes de déploiement

Le passage d'un environnement local à un environnement public a représenté une difficulté importante.

Nous avons notamment rencontré :

- Des problèmes de configuration des environnements.
- Des erreurs lors de la construction des images Docker.
- Des contraintes liées aux ressources des hébergements gratuits.
- Des difficultés de communication entre les services.
- Une dépendance de certaines fonctionnalités d'intelligence artificielle à une infrastructure externe.

Ces difficultés ont nécessité plusieurs phases de diagnostic, de correction et de validation.

### 4.4. La préparation de la démonstration finale

La préparation de la présentation devant le jury a également révélé certains besoins qui n'avaient pas été suffisamment anticipés.

Par exemple, nous souhaitions présenter le parcours d'évaluation d'un échantillon après sa livraison, alors que nous ne disposions pas encore d'une interface administrative permettant de modifier le statut des commandes.

Plutôt que de développer une nouvelle fonctionnalité dans l'urgence, nous avons analysé le mécanisme de stockage existant et préparé une commande fictive livrée directement dans Supabase, pour un compte de démonstration.

Cette solution nous a permis de préparer le parcours sans modifier le code ni compromettre la stabilité de l'application déployée.

## 5. Solutions mises en place

Pour répondre aux difficultés rencontrées, nous avons progressivement adapté notre organisation et nos pratiques techniques :

- Centralisation du code dans un monorepo GitHub.
- Utilisation de branches dédiées aux différentes fonctionnalités.
- Intégration des contributions à travers des pull requests.
- Vérification des modifications avant leur intégration.
- Exécution de tests frontend et backend.
- Conteneurisation de l'application avec Docker.
- Centralisation de l'authentification et des données dans Supabase.
- Déploiement du frontend et du backend sur Render.
- Préparation de scénarios de démonstration à partir des fonctionnalités existantes.

Ces décisions ont contribué à améliorer la cohérence du projet et à limiter les risques liés aux modifications de dernière minute.

## 6. Ce que nous ferions différemment

Si nous devions recommencer ce projet, nous mettrions davantage l'accent sur l'organisation technique dès les premières étapes.

| Axe d'amélioration | Action envisagée |
|---|---|
| Architecture | Définir une architecture commune dès le début du projet. |
| Organisation Git | Mettre en place une stratégie de branches partagée dès le premier jour. |
| Communication | Organiser des points réguliers entre les pôles Product, Data et Tech. |
| Intégration | Fusionner et tester les contributions plus fréquemment. |
| Contrats d'API | Définir les formats d'échange et les responsabilités en amont. |
| Qualité | Automatiser davantage les tests et les vérifications. |
| Déploiement | Tester l'hébergement public plus tôt dans le projet. |
| Dépendances | Anticiper les contraintes d'hébergement des services d'intelligence artificielle. |
| Démonstration | Préparer les scénarios de présentation avant les derniers jours. |

L'objectif serait de réduire le temps consacré aux problèmes d'intégration et de consacrer davantage de ressources à l'amélioration du produit.

## 7. Conclusion

Ce hackathon nous a permis de développer un prototype fonctionnel tout en expérimentant les réalités d'un projet multidisciplinaire.

Au-delà du résultat technique, nous retenons l'importance de la communication, de la coordination, de la gestion des dépendances et de la capacité à adapter nos décisions face aux contraintes.

Nous avons compris que la réussite d'un projet collectif ne repose pas uniquement sur les compétences individuelles, mais également sur la manière dont ces compétences sont organisées et intégrées.

Notre principal enseignement est qu'une organisation technique et humaine solide doit être mise en place dès le début du projet, et non uniquement au moment de l'intégration finale ou du déploiement.
