# TP6 Node.js — Task Manager

API REST de gestion de tâches avec Express et MySQL. Le TP couvre le serveur HTTP natif, les routes CRUD et leur protection par JWT.

## Démarrer le projet

1. Démarrer MySQL et Apache dans XAMPP.
2. Créer la base `task_manager` dans phpMyAdmin. Dans cette base, exécuter `task_manager.sql`, puis `authentification.sql`.
3. Depuis le dossier du projet, lancer :

   ```sh
   npm ci
   node server.js
   ```

Le serveur écoute sur `http://localhost:3000`. La configuration MySQL dans `db.js` correspond à une installation locale de XAMPP. Le serveur lit `JWT_SECRET` si la variable est définie. Sinon, il génère une clé au démarrage.

## Routes

| Méthode | Route | Action |
| --- | --- | --- |
| GET | `/` | Afficher le message de bienvenue |
| POST | `/signup` | Créer un compte |
| POST | `/login` | Obtenir un JWT |
| GET | `/tasks` | Lister ses tâches |
| POST | `/tasks` | Créer une tâche |
| GET | `/tasks/:id` | Consulter une tâche |
| PUT | `/tasks/:id` | Modifier une tâche |
| DELETE | `/tasks/:id` | Supprimer une tâche |

Les routes `/tasks` utilisent l’en-tête `Authorization: Bearer <token>`. Les deux tâches d’exemple ajoutées par le SQL restent visibles dans phpMyAdmin. Comme elles n’ont pas de propriétaire, elles ne figurent pas dans la liste d’un utilisateur.

## Vérifier la partie 6 dans Postman

Importer `TP6-Partie-6.postman_collection.json` et exécuter les sept requêtes dans l’ordre sur une base où le compte de démonstration `alice` n’existe pas encore. La collection récupère le JWT et l’identifiant de la tâche créés au cours du test. La dernière requête supprime cette tâche.

Résultat vérifié localement avec Postman CLI : 7 requêtes et 13 assertions réussies.
