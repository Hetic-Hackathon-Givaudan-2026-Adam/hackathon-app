# Parcours sensoriel Nota — écrans 3 à 11

## Accès

Serveur du site : http://127.0.0.1:5500/creer-projet (connexion habituelle).
Aperçu sans compte : http://127.0.0.1:5500/nota-apercu.html.
Choisir Parfumerie fine, l’un des cinq produits, puis l’avancement du projet.
Le nouveau parcours concerne cette entrée ; les autres univers gardent leur fonctionnement.

| Écran | Contenu |
| --- | --- |
| 3 · Racontez-moi | Texte libre, lecture locale de brief TXT/PDF textuel/DOCX, image d’inspiration locale |
| 4 · L’endroit | Quatre photos, un choix ou une description libre |
| 5 · L’écoute | Six illustrations sonores synthétisées, deux choix maximum, descriptions alternatives |
| 6 · Son caractère | Quatre curseurs ; les valeurs non touchées restent inconnues |
| 7 · Le podium | Six photos, classement de trois choix maximum, glisser-déposer et flèches |
| 8 · Votre moment cocooning | Sept scènes, carrousel, deux choix maximum |
| 9 · Pour préparer la suite | Public, positionnement, marché, quantité de produit fini, lancement, exclusions, exigences ; relecture modifiable et confirmation |
| 10 · La révélation | Recherche réelle après confirmation, jusqu’à trois références du catalogue expérimental |
| 11 · La suite | Simulation échantillon/expert, téléchargement du brief, notes facultatives 1–5 après évaluation réelle |

## Données et limites

- Les réponses sont conservées en mémoire pendant le parcours et les retours arrière, pas après rechargement. Le brief peut être téléchargé à la fin. Le bouton de discussion transmet le brief à la conversation locale existante.
- Le carnet se place à droite sur grand écran et devient un panneau dépliable sur petit écran.
- Images générées par l’outil imagegen intégré ; fichiers et prompts exacts : `atelier-site/assets/sensory/provenance.json`.
- Les sons sont des évocations synthétisées avec Web Audio, pas des enregistrements réalistes. Aucune lecture automatique.
- Les images d’inspiration du client ne sont pas analysées par un modèle et ne quittent pas le navigateur. Les briefs importés sont lus sur le serveur local, sans sauvegarde du fichier ; PDF scannés sans OCR non pris en charge. PDF nécessite pypdf.
- Les associations entre scènes et senteurs sont des hypothèses affichées comme telles. La direction olfactive reste un texte relu par le client. Aucun goût n’est déduit de l’âge.
- Seule la recherche du catalogue utilise le RAG configuré par `AtelierRuntime.chatUrl`. Le questionnaire est une interface guidée, pas un entraînement de modèle.
- Les fiches du catalogue peuvent être en anglais. Le site ne les présente pas comme une collection Givaudan disponible à la commande et n’en déduit aucune certification.
- Le moteur peut renvoyer des résultats incompatibles avec une exclusion. Le filtre local couvre dix groupes de notes français/anglais et les descriptions explicitement sucrées ; il ne valide pas toute formulation libre, la chimie ou la compatibilité technique.
- Aucune demande d’échantillon, commande ou prise de rendez-vous réelle n’est envoyée par ces écrans.

## Vérification du 3 décembre 2026

Tests automatisés : `node --test atelier-site/tests/*.test.cjs` ; `python -m unittest discover -s atelier-site/tests -p test_sensory_brief.py`.

Parcours navigateur effectué des écrans 3 à 11 : récit, chalet, allumette, curseur, classement et inversion par flèches, livre, contexte commercial, relecture, confirmation, recherche réelle sur le RAG Christelle port 8006 avec Ollama, sélection et simulation d’échantillon. Second essai avec les inconnues conservées et vérification du contrôle des notes exclues. Retour écran 3 vers l’avancement puis reprise : récit conservé. Largeurs 375 et 1100 vérifiées sans débordement horizontal.

Défauts réellement observés et corrigés : progression qui reculait à l’écran 3 ; contenu trop étroit et centré sur mobile ; recherche recliquable pendant l’attente ; carnet perdu au retour vers l’avancement ; références mentionnant vanille malgré son exclusion. Le second résultat réel contenait aussi une description « Sweet fruit » : un contrôle supplémentaire des descriptions explicitement sucrées a été ajouté et testé automatiquement. La qualité globale du classement reste à évaluer avec davantage de briefs.
