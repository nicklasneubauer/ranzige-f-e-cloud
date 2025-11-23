import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../database';
import { JWT_SECRET, authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();

// Registrierung
router.post('/register', async (req: Request, res: Response) => {
  const { username, email, password } = req.body;

  if (!username || !email || !password) {
    return res.status(400).json({ error: 'Alle Felder sind erforderlich.' });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'Passwort muss mindestens 6 Zeichen lang sein.' });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);

    db.run(
      'INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
      [username, email, hashedPassword],
      function (err) {
        if (err) {
          if (err.message.includes('UNIQUE constraint failed')) {
            return res.status(400).json({ error: 'Benutzername oder E-Mail existiert bereits.' });
          }
          return res.status(500).json({ error: 'Fehler bei der Registrierung.' });
        }

        const token = jwt.sign(
          { id: this.lastID, username, role: 'user' },
          JWT_SECRET,
          { expiresIn: '7d' }
        );

        res.status(201).json({
          message: 'Registrierung erfolgreich!',
          token,
          user: { id: this.lastID, username, email, role: 'user' }
        });
      }
    );
  } catch (err) {
    res.status(500).json({ error: 'Serverfehler.' });
  }
});

// Login
router.post('/login', (req: Request, res: Response) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Benutzername und Passwort erforderlich.' });
  }

  db.get(
    'SELECT * FROM users WHERE username = ? OR email = ?',
    [username, username],
    async (err, user: any) => {
      if (err) {
        return res.status(500).json({ error: 'Serverfehler.' });
      }

      if (!user) {
        return res.status(401).json({ error: 'Ungültige Anmeldedaten.' });
      }

      const validPassword = await bcrypt.compare(password, user.password);
      if (!validPassword) {
        return res.status(401).json({ error: 'Ungültige Anmeldedaten.' });
      }

      const token = jwt.sign(
        { id: user.id, username: user.username, role: user.role },
        JWT_SECRET,
        { expiresIn: '7d' }
      );

      res.json({
        message: 'Login erfolgreich!',
        token,
        user: { id: user.id, username: user.username, email: user.email, role: user.role }
      });
    }
  );
});

// Aktuellen Benutzer abrufen
router.get('/me', authenticateToken, (req: AuthRequest, res: Response) => {
  db.get(
    'SELECT id, username, email, role, created_at FROM users WHERE id = ?',
    [req.user?.id],
    (err, user) => {
      if (err) {
        return res.status(500).json({ error: 'Serverfehler.' });
      }
      if (!user) {
        return res.status(404).json({ error: 'Benutzer nicht gefunden.' });
      }
      res.json(user);
    }
  );
});

export default router;
