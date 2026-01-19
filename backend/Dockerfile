# Dockerfile pour le backend HealthGraph AI
FROM node:alpine

# Installer les dépendances système : wget, python, requests et les certificats SSL
RUN apk add --no-cache wget python3 py3-pip py3-requests ca-certificates

# Définir le répertoire de travail
WORKDIR /app

# Copier les fichiers de dépendances
COPY package*.json ./

# Installer les dépendances
RUN npm install

# Copier le code source
COPY . .

# Exposer le port
EXPOSE 8000

# Commande de démarrage en mode développement
CMD ["npm", "run", "dev"]
