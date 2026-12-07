# TP6 Node.js — Task Manager

API REST de gestion de tâches avec Express, MySQL et authentification par JWT. Le fichier [serverHTTP.js](serverHTTP.js) contient le serveur HTTP natif de la première partie.

## Démarrer le projet

1. Démarrer MySQL et Apache dans XAMPP.
2. Créer la base `task_manager` dans [phpMyAdmin](http://localhost/phpmyadmin/), puis exécuter [task_manager.sql](task_manager.sql) et [authentification.sql](authentification.sql) dans cet ordre.
3. Depuis le dossier du projet, lancer :

   ```sh
   npm ci
   npm start
   ```

Ouvrir [localhost:3000](http://localhost:3000/). Les paramètres MySQL sont dans [db.js](db.js). Définir `JWT_SECRET` pour conserver des jetons valides après un redémarrage.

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

Importer la [collection Postman](TP6-Partie-6.postman_collection.json) et lancer les sept requêtes dans l’ordre sur une base où le compte de démonstration `alice` n’existe pas encore. La collection réutilise le JWT reçu à la connexion et l’identifiant de la tâche créée. La dernière requête supprime cette tâche.

Résultat vérifié localement avec Postman CLI : 7 requêtes et 13 assertions réussies.
