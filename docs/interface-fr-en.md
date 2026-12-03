# Interface français / anglais

Le sélecteur **FR | EN** apparaît dans l'en-tête (ou en bouton flottant dans
l'aperçu sans en-tête). Le choix est conservé dans `localStorage` sous
`atelier.language`. Le français est utilisé par défaut ; le stockage bloqué
n'empêche pas de changer de langue dans la page.

## Fonctionnement

- `atelier-site/js/i18n-en.js` contient les traductions des textes d'interface.
- `atelier-site/js/i18n.js` applique les libellés, les textes accessibles et
  les espaces réservés, y compris les écrans ajoutés après chargement.
  Les sources françaises sont gardées en mémoire pour un retour réversible.
- Le changement ne recharge pas le parcours. Les choix restent les mêmes :
  les identifiants, valeurs internes et gestionnaires ne sont pas traduits.
- Le modèle du questionnaire génère la phrase initiale en anglais si l'anglais
  est sélectionné lors de sa première génération. Les mots du client restent
  inchangés. Changer de langue ne réécrit pas une phrase déjà préparée ou éditée.
- Le brief complet traduit ses libellés et les choix prédéfinis, pas le texte libre.
- Aucun service externe de traduction n'est appelé. Le cache des recommandations
  continue à utiliser la phrase exacte envoyée et confirmée par le client.

## Limites explicites

Le dictionnaire couvre l'accueil de Nota et le parcours sensoriel, ses questions,
cartes, contraintes, confirmation, ainsi que les libellés courants de connexion et
de navigation client. Les nouveaux textes non présents dans le dictionnaire
restent dans leur langue d'origine. Les espaces commerciaux et les notices
juridiques longues ne sont pas intégralement traduits.

Les noms, descriptions et notes des références, les messages sauvegardés et les
réponses libres de l'API restent dans leur langue d'origine. Le sélecteur ne
configure pas la langue du modèle distant : le contrat `/recommend` ne comporte
pas de paramètre de langue. La pertinence de la recherche sur un brief anglais
reste à évaluer avec l'équipe API. Aucun accès, rôle ou envoi réel n'est modifié.

## Vérification

Depuis la racine du dépôt :

```powershell
node --test atelier-site/tests/*.test.cjs
```

Tests navigateur effectués sur l'aperçu : FR → EN, saisie conservée au retour
FR, saison sélectionnée conservée, navigation jusqu'au récapitulatif anglais,
et langue retrouvée sur la page de connexion. En-tête vérifié à 375 px.
Ces essais n'ont ni créé de compte ni soumis de commande.
