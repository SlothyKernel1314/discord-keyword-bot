FROM node:22-alpine

# Timezone support (Alpine n'inclut pas tzdata par défaut)
RUN apk add --no-cache tzdata

WORKDIR /app

# Copier les fichiers de dépendances et installer
COPY package.json package-lock.json* ./
RUN npm ci --omit=dev 2>/dev/null || npm install --omit=dev

# Copier le code source
COPY bot.js ./

# Le dossier config est monté en volume (pas copié dans l'image)
# Cela permet d'éditer triggers.json sans rebuilder

CMD ["node", "bot.js"]
