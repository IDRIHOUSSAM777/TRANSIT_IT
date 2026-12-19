# Transit · image de démonstration
# Construire : docker build -t transit .
# Lancer     : docker run -d --name transit --restart unless-stopped -p 80:3847 \
#                -e PUBLIC_URL=https://exemple.domaine -e ADMIN_CODE=<code de 16 caractères ou plus> \
#                -v transit-data:/app/private transit
# Démo sans code d'accès : remplacer ADMIN_CODE par -e DEMO_OPEN=1 (données fictives uniquement)
FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production PORT=3847
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY . .
EXPOSE 3847
CMD ["node", "server.js"]
