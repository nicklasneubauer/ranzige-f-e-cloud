FROM node:20-alpine

WORKDIR /app

# Dependencies installieren
COPY package*.json ./
RUN npm install

# Source kopieren
COPY . .

# TypeScript kompilieren
RUN npm run build

# Data-Verzeichnis erstellen
RUN mkdir -p /app/data /app/uploads/calendar /app/uploads/extras

EXPOSE 3001

CMD ["npm", "start"]
