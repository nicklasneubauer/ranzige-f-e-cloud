# 🦶 Ranzige Fuß Cloud

Eine Cloud-Anwendung zum Erstellen eines lustigen Fußbilder-Kalenders für Kollegen.

## Features

- **Benutzer-Authentifizierung**: Registrierung und Login für alle Nutzer
- **Nutzerverwaltung**: Admin-Bereich zur Verwaltung von Benutzern und Rollen
- **Kalender-Ansicht**: 12 Monate mit Rahmen und Monatsnamen - perfekt für den Fußbilder-Kalender
- **Fortschrittsanzeige**: Sehe auf einen Blick, welche Monate schon ein Bild haben
- **Extra-Fotos Ordner**: Zusätzlicher Bereich für alle weiteren ranzigen Fußbilder
- **Bild-Upload & Verwaltung**: Bilder hochladen, bearbeiten und löschen

## Tech Stack

- **Backend**: Node.js, Express, TypeScript, SQLite
- **Frontend**: React, TypeScript, Vite
- **Infrastruktur**: Docker, Docker Compose, Nginx

## Schnellstart mit Docker

1. Repository klonen:
```bash
git clone <repo-url>
cd ranzige-f-e-cloud
```

2. Umgebungsvariablen konfigurieren:
```bash
cp .env.example .env
# .env bearbeiten und JWT_SECRET ändern!
```

3. Container starten:
```bash
docker-compose up -d --build
```

4. App öffnen: http://localhost

## Entwicklung

### Backend starten
```bash
cd backend
npm install
npm run dev
```

### Frontend starten
```bash
cd frontend
npm install
npm run dev
```

Das Frontend läuft auf http://localhost:3000 und das Backend auf http://localhost:3001

## Erster Admin-Benutzer

Der erste registrierte Benutzer ist standardmäßig ein normaler Benutzer. Um einen Admin zu erstellen:

1. Registriere einen Benutzer über die App
2. Verbinde dich mit der SQLite-Datenbank:
```bash
sqlite3 backend/data/database.sqlite
```
3. Setze die Admin-Rolle:
```sql
UPDATE users SET role = 'admin' WHERE username = 'dein-benutzername';
```

## Projektstruktur

```
ranzige-f-e-cloud/
├── backend/
│   ├── src/
│   │   ├── routes/       # API Endpoints
│   │   ├── middleware/   # Auth Middleware
│   │   ├── database.ts   # SQLite Setup
│   │   └── index.ts      # Server Entry
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/   # React Komponenten
│   │   ├── api.ts        # API Client
│   │   └── App.tsx       # Haupt-App
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── docker-compose.yml
└── README.md
```

## API Endpoints

### Auth
- `POST /api/auth/register` - Registrierung
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Aktueller Benutzer

### Users (Admin)
- `GET /api/users` - Alle Benutzer
- `DELETE /api/users/:id` - Benutzer löschen
- `PATCH /api/users/:id/role` - Rolle ändern
- `PATCH /api/users/password` - Passwort ändern

### Images
- `GET /api/images/calendar` - Kalender-Bilder
- `POST /api/images/calendar/:month` - Kalender-Bild hochladen
- `DELETE /api/images/calendar/:month` - Kalender-Bild löschen
- `GET /api/images/extras` - Extra-Fotos
- `POST /api/images/extras` - Extra-Foto hochladen
- `PATCH /api/images/extras/:id` - Beschreibung ändern
- `DELETE /api/images/extras/:id` - Extra-Foto löschen

## Lizenz

MIT - Nur für interne Nutzung gedacht. Viel Spaß mit den ranzigen Füßen! 🦶
