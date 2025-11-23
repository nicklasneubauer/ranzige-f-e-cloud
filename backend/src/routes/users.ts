import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import db from '../database';
import { authenticateToken, isAdmin, AuthRequest } from '../middleware/auth';

const router = Router();

// Alle Benutzer abrufen (nur Admin)
router.get('/', authenticateToken, isAdmin, (req: AuthRequest, res: Response) => {
  db.all(
    'SELECT id, username, email, role, created_at FROM users ORDER BY created_at DESC',
    (err, users) => {
      if (err) {
        return res.status(500).json({ error: 'Serverfehler.' });
      }
      res.json(users);
    }
  );
});

// Benutzer löschen (nur Admin)
router.delete('/:id', authenticateToken, isAdmin, (req: AuthRequest, res: Response) => {
  const userId = parseInt(req.params.id);

  if (userId === req.user?.id) {
    return res.status(400).json({ error: 'Du kannst dich nicht selbst löschen.' });
  }

  db.run('DELETE FROM users WHERE id = ?', [userId], function (err) {
    if (err) {
      return res.status(500).json({ error: 'Serverfehler.' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Benutzer nicht gefunden.' });
    }
    res.json({ message: 'Benutzer erfolgreich gelöscht.' });
  });
});

// Benutzerrolle ändern (nur Admin)
router.patch('/:id/role', authenticateToken, isAdmin, (req: AuthRequest, res: Response) => {
  const userId = parseInt(req.params.id);
  const { role } = req.body;

  if (!['user', 'admin'].includes(role)) {
    return res.status(400).json({ error: 'Ungültige Rolle.' });
  }

  if (userId === req.user?.id) {
    return res.status(400).json({ error: 'Du kannst deine eigene Rolle nicht ändern.' });
  }

  db.run('UPDATE users SET role = ? WHERE id = ?', [role, userId], function (err) {
    if (err) {
      return res.status(500).json({ error: 'Serverfehler.' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Benutzer nicht gefunden.' });
    }
    res.json({ message: 'Rolle erfolgreich geändert.' });
  });
});

// Eigenes Passwort ändern
router.patch('/password', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Aktuelles und neues Passwort erforderlich.' });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'Neues Passwort muss mindestens 6 Zeichen lang sein.' });
  }

  db.get('SELECT password FROM users WHERE id = ?', [req.user?.id], async (err, user: any) => {
    if (err) {
      return res.status(500).json({ error: 'Serverfehler.' });
    }

    const validPassword = await bcrypt.compare(currentPassword, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: 'Aktuelles Passwort ist falsch.' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    db.run('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, req.user?.id], (err) => {
      if (err) {
        return res.status(500).json({ error: 'Serverfehler.' });
      }
      res.json({ message: 'Passwort erfolgreich geändert.' });
    });
  });
});

export default router;
