import express from 'express';
import cors from 'cors';
import path from 'path';
import { initDatabase } from './database';
import authRoutes from './routes/auth';
import usersRoutes from './routes/users';
import imagesRoutes, { calendarDir, extrasDir } from './routes/images';

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Statische Dateien für Bilder
app.use('/uploads/calendar', express.static(calendarDir));
app.use('/uploads/extras', express.static(extrasDir));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/images', imagesRoutes);

// Health Check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: '🦶 Ranzige Fuß Cloud läuft!' });
});

// Datenbank initialisieren und Server starten
initDatabase()
  .then(() => {
    console.log('📦 Datenbank initialisiert');
    app.listen(PORT, () => {
      console.log(`🦶 Ranzige Fuß Cloud Backend läuft auf Port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Fehler beim Starten:', err);
    process.exit(1);
  });
