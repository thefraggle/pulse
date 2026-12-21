FROM node:22-slim

# Install OpenSSL for Prisma
RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

# Generate Prisma Client
RUN npx prisma generate

EXPOSE 3001

# shortcut: container runs as root to preserve write access to existing root-owned SQLite bind-mount (./backend/data:/app/data); switch to USER node after running chown -R 1000:1000 on host data dir
CMD ["npm", "start"]
