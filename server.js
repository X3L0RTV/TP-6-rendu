// server.js

// 1. Importer Express
const express = require('express');
const db = require('./db');              // 1. Importer le pool MySQL
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const SECRET_KEY = process.env.JWT_SECRET || require('node:crypto').randomBytes(32).toString('hex');

// 2. Créer une instance d'application
const app = express();
// ... après const app = express();
app.use(express.json());
const pool = db; // alias pool pour exécuter db.query(...)

// 3. Tester la connexion à la base de données
(async () => {
    try {
        const connection = await db.getConnection();
        console.log('Connexion à MySQL établie avec succès');

        // 4. Exécuter une requête SELECT simple
        const [rows] = await db.query('SELECT * FROM tasks');
        console.log('Tâches présentes dans la base :', rows);

        connection.release(); // Libérer la connexion
    } catch (err) {
        console.error('Erreur de connexion à la base MySQL :', err.message);
        process.exit(1); // Arrêter l’application en cas d’erreur critique
    }
})();

// 4. Définir la route GET / de base
app.get('/', (req, res) => {
    res.send('Welcome to Task Manager API');
});

app.post('/signup', async (req, res) => {
    const { username, password } = req.body;

    // Validation basique
    if (
        typeof username !== 'string' || username.trim() === '' ||
        typeof password !== 'string' || password.length < 6
    ) {
        return res.status(400).json({
            error: 'Username non vide requis, mot de passe d’au moins 6 caractères.'
        });
    }

    try {
        // 1. Hacher le mot de passe
        const hash = await bcrypt.hash(password, 10);

        // 2. Enregistrer l’utilisateur
        const [result] = await pool.query(
            'INSERT INTO users (username, password_hash) VALUES (?, ?)',
            [username, hash]
        );

        // 3. Renvoyer un succès
        res.status(201).json({ id: result.insertId, username });
    } catch (err) {
        // 4. Gérer l’erreur d’unicité
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ error: 'Username déjà utilisé.' });
        }
        res.status(500).json({ error: err.message });
    }
});

app.post('/login', async (req, res) => {
    const { username, password } = req.body;

    // Validation basique
    if (typeof username !== 'string' || typeof password !== 'string') {
        return res.status(400).json({ error: 'Username et mot de passe requis.' });
    }

    try {
        // 1. Récupérer l’utilisateur
        const [rows] = await pool.query(
            'SELECT id, password_hash FROM users WHERE username = ?',
            [username]
        );
        if (rows.length === 0) {
            return res.status(401).json({ error: 'Identifiants invalides.' });
        }

        // 2. Vérifier le mot de passe
        const { id, password_hash } = rows[0];
        const valid = await bcrypt.compare(password, password_hash);
        if (!valid) {
            return res.status(401).json({ error: 'Identifiants invalides.' });
        }

        // 3. Générer un token JWT
        const token = jwt.sign({ userId: id, username }, SECRET_KEY, {
            expiresIn: '1h'
        });

        // 4. Renvoyer le token
        res.json({ token });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 2. Définir le middleware
function authMiddleware(req, res, next) {
    // 2.1 Récupérer le token depuis l’en-tête Authorization: "Bearer <token>"
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    // 2.2 Si pas de token, refuser l’accès
    if (!token) {
        return res.sendStatus(401); // Unauthorized
    }

    try {
        // 2.3 Vérifier et décoder le token
        const payload = jwt.verify(token, SECRET_KEY);
        // 2.4 Attacher les informations utilisateur à req.user
        req.user = { id: payload.userId, username: payload.username };
        // 2.5 Passer au middleware ou à la route suivante
        next();
    } catch (err) {
        // 2.6 Token invalide ou expiré
        res.sendStatus(401);
    }
}

// Protéger toutes les routes CRUD
app.use('/tasks', authMiddleware);

app.post('/tasks', async (req, res) => {
  const { title, description } = req.body;

  // → Validation du payload
  if (typeof title !== 'string' || title.trim() === '') {
    return res
      .status(400)
      .json({ error: 'Le champ "title" est obligatoire et doit être une chaîne non vide.' });
  }

  try {
    const [result] = await pool.query(
      'INSERT INTO tasks (title, description, user_id) VALUES (?, ?, ?)',
      [title, description || null, req.user.id]
    );
    res.status(201).json({
      id: result.insertId,
      title,
      description: description || null,
      status: 'todo'
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/tasks', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM tasks WHERE user_id = ?', [req.user.id]);
        res.json(rows);               // 200 OK implicite
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/tasks/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query('SELECT * FROM tasks WHERE id = ? AND user_id = ?', [id, req.user.id]);

    // → 404 si pas de résultat
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Tâche non trouvée.' });
    }
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/tasks/:id', async (req, res) => {
    const { id } = req.params;
    const { title, description, status } = req.body;

    // Validation basique du payload
    const validStatuses = ['todo', 'in_progress', 'done'];
    if (
        typeof title !== 'string' || title.trim() === '' ||
        (description !== undefined && typeof description !== 'string') ||
        (status !== undefined && !validStatuses.includes(status))
    ) {
        return res.status(400).json({
            error:
                'Payload invalide : ' +
                '"title" non vide requis, ' +
                '"description" facultatif de type string, ' +
                '"status" facultatif parmi ' + validStatuses.join(', ')
        });
    }

    try {
        // 1. Exécuter la requête UPDATE en incluant title, description et status
        const [result] = await pool.query(
            'UPDATE tasks SET title = ?, description = ?, status = ? WHERE id = ? AND user_id = ?',
            [title, description ?? null, status ?? 'todo', id, req.user.id]
        );

        // 2. Si aucune ligne n’a été modifiée, renvoyer 404
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Tâche non trouvée.' });
        }

        // 3. Récupérer la tâche mise à jour
        const [rows] = await pool.query(
            'SELECT * FROM tasks WHERE id = ? AND user_id = ?',
            [id, req.user.id]
        );

        // 4. Renvoyer l’objet mis à jour
        res.json(rows[0]);

    } catch (err) {
        // 5. En cas d’erreur serveur, renvoyer 500
        res.status(500).json({ error: err.message });
    }
});

app.delete('/tasks/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const [result] = await pool.query('DELETE FROM tasks WHERE id = ? AND user_id = ?', [id, req.user.id]);
    // → 404 si aucune ligne supprimée
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Tâche non trouvée.' });
    }
    res.sendStatus(204);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Configurer un port d'écoute
const port = 3000;

// 6. Démarrer le serveur
app.listen(port, () => {
    console.log(`Serveur Express démarré sur le port ${port}`);
});
