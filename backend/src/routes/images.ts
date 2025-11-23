import { Router, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import sharp from 'sharp';
import db from '../database';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();

// Upload-Verzeichnisse erstellen
const uploadsDir = process.env.UPLOADS_DIR || path.join(__dirname, '..', '..', 'uploads');
const calendarDir = path.join(uploadsDir, 'calendar');
const extrasDir = path.join(uploadsDir, 'extras');

[uploadsDir, calendarDir, extrasDir].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Multer-Konfiguration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${uuidv4()}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (extname && mimetype) {
      cb(null, true);
    } else {
      cb(new Error('Nur Bilder erlaubt (JPEG, PNG, GIF, WebP)'));
    }
  }
});

// Monatsnamen auf Deutsch
const monthNames = [
  'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
  'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'
];

// ==================== KALENDER-BILDER ====================

// Alle Kalender-Bilder abrufen
router.get('/calendar', authenticateToken, (req: AuthRequest, res: Response) => {
  db.all(
    `SELECT ci.*, u.username as uploader_name
     FROM calendar_images ci
     LEFT JOIN users u ON ci.uploaded_by = u.id
     ORDER BY ci.month`,
    (err, images) => {
      if (err) {
        return res.status(500).json({ error: 'Serverfehler.' });
      }

      // Erstelle Array mit allen 12 Monaten
      const calendar = monthNames.map((name, index) => {
        const month = index + 1;
        const image = (images as any[]).find(img => img.month === month);
        return {
          month,
          name,
          image: image || null
        };
      });

      res.json(calendar);
    }
  );
});

// Kalender-Bild für einen Monat hochladen
router.post('/calendar/:month', authenticateToken, upload.single('image'), async (req: AuthRequest, res: Response) => {
  const month = parseInt(req.params.month);

  if (month < 1 || month > 12) {
    return res.status(400).json({ error: 'Ungültiger Monat (1-12).' });
  }

  if (!req.file) {
    return res.status(400).json({ error: 'Kein Bild hochgeladen.' });
  }

  try {
    const filename = `month_${month}_${uuidv4()}${path.extname(req.file.originalname)}`;
    const destPath = path.join(calendarDir, filename);

    // Bild optimieren und speichern
    await sharp(req.file.path)
      .resize(1200, 1200, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 85 })
      .toFile(destPath);

    // Temporäre Datei löschen
    fs.unlinkSync(req.file.path);

    // Altes Bild löschen falls vorhanden
    db.get('SELECT filename FROM calendar_images WHERE month = ?', [month], (err, oldImage: any) => {
      if (oldImage) {
        const oldPath = path.join(calendarDir, oldImage.filename);
        if (fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
        }
      }

      // Neues Bild in DB speichern (REPLACE ersetzt existierendes)
      db.run(
        `INSERT OR REPLACE INTO calendar_images (month, filename, original_name, uploaded_by)
         VALUES (?, ?, ?, ?)`,
        [month, filename, req.file!.originalname, req.user?.id],
        function (err) {
          if (err) {
            return res.status(500).json({ error: 'Fehler beim Speichern.' });
          }
          res.json({
            message: `Bild für ${monthNames[month - 1]} erfolgreich hochgeladen!`,
            image: {
              id: this.lastID,
              month,
              filename,
              original_name: req.file!.originalname
            }
          });
        }
      );
    });
  } catch (err) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ error: 'Fehler bei der Bildverarbeitung.' });
  }
});

// Kalender-Bild löschen
router.delete('/calendar/:month', authenticateToken, (req: AuthRequest, res: Response) => {
  const month = parseInt(req.params.month);

  db.get('SELECT filename FROM calendar_images WHERE month = ?', [month], (err, image: any) => {
    if (err) {
      return res.status(500).json({ error: 'Serverfehler.' });
    }
    if (!image) {
      return res.status(404).json({ error: 'Kein Bild für diesen Monat gefunden.' });
    }

    const imagePath = path.join(calendarDir, image.filename);
    if (fs.existsSync(imagePath)) {
      fs.unlinkSync(imagePath);
    }

    db.run('DELETE FROM calendar_images WHERE month = ?', [month], (err) => {
      if (err) {
        return res.status(500).json({ error: 'Serverfehler.' });
      }
      res.json({ message: `Bild für ${monthNames[month - 1]} gelöscht.` });
    });
  });
});

// ==================== EXTRA-FOTOS ====================

// Alle Extra-Fotos abrufen
router.get('/extras', authenticateToken, (req: AuthRequest, res: Response) => {
  db.all(
    `SELECT ep.*, u.username as uploader_name
     FROM extra_photos ep
     LEFT JOIN users u ON ep.uploaded_by = u.id
     ORDER BY ep.uploaded_at DESC`,
    (err, photos) => {
      if (err) {
        return res.status(500).json({ error: 'Serverfehler.' });
      }
      res.json(photos);
    }
  );
});

// Extra-Foto hochladen
router.post('/extras', authenticateToken, upload.single('image'), async (req: AuthRequest, res: Response) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Kein Bild hochgeladen.' });
  }

  const { description } = req.body;

  try {
    const filename = `extra_${uuidv4()}${path.extname(req.file.originalname)}`;
    const destPath = path.join(extrasDir, filename);

    // Bild optimieren und speichern
    await sharp(req.file.path)
      .resize(1200, 1200, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 85 })
      .toFile(destPath);

    // Temporäre Datei löschen
    fs.unlinkSync(req.file.path);

    db.run(
      'INSERT INTO extra_photos (filename, original_name, description, uploaded_by) VALUES (?, ?, ?, ?)',
      [filename, req.file.originalname, description || null, req.user?.id],
      function (err) {
        if (err) {
          return res.status(500).json({ error: 'Fehler beim Speichern.' });
        }
        res.json({
          message: 'Extra-Foto erfolgreich hochgeladen!',
          photo: {
            id: this.lastID,
            filename,
            original_name: req.file!.originalname,
            description
          }
        });
      }
    );
  } catch (err) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ error: 'Fehler bei der Bildverarbeitung.' });
  }
});

// Extra-Foto Beschreibung bearbeiten
router.patch('/extras/:id', authenticateToken, (req: AuthRequest, res: Response) => {
  const photoId = parseInt(req.params.id);
  const { description } = req.body;

  db.run(
    'UPDATE extra_photos SET description = ? WHERE id = ?',
    [description, photoId],
    function (err) {
      if (err) {
        return res.status(500).json({ error: 'Serverfehler.' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Foto nicht gefunden.' });
      }
      res.json({ message: 'Beschreibung aktualisiert.' });
    }
  );
});

// Extra-Foto löschen
router.delete('/extras/:id', authenticateToken, (req: AuthRequest, res: Response) => {
  const photoId = parseInt(req.params.id);

  db.get('SELECT filename FROM extra_photos WHERE id = ?', [photoId], (err, photo: any) => {
    if (err) {
      return res.status(500).json({ error: 'Serverfehler.' });
    }
    if (!photo) {
      return res.status(404).json({ error: 'Foto nicht gefunden.' });
    }

    const photoPath = path.join(extrasDir, photo.filename);
    if (fs.existsSync(photoPath)) {
      fs.unlinkSync(photoPath);
    }

    db.run('DELETE FROM extra_photos WHERE id = ?', [photoId], (err) => {
      if (err) {
        return res.status(500).json({ error: 'Serverfehler.' });
      }
      res.json({ message: 'Foto gelöscht.' });
    });
  });
});

export default router;
export { calendarDir, extrasDir };
