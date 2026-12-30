# Pulse Backend

The Pulse backend is a Node.js 22 + Express 5 API that powers live interactions and manages the database using Prisma 6. It handles REST requests for the host dashboard and WebSockets (`socket.io`) for real-time updates.

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Environment Variables:**
   Copy the example file and configure `ADMIN_PASSWORD` and `JWT_SECRET`:
   ```bash
   cp .env.example .env
   ```

3. **Database Setup:**
   By default, Prisma is configured to use SQLite at `backend/data/dev.db` (`DATABASE_URL="file:../data/dev.db"` in `.env.example`) with WAL mode enabled at startup.
   ```bash
   npx prisma generate
   npx prisma db push
   ```

4. **Start the Server & Run Tests:**
   ```bash
   npm run dev
   npm test
   ```

## Security

- **Input Validation & Word Filter:** All REST and Socket.io payloads are validated for type, length, and ID format in [`utils/validation.js`](utils/validation.js) and filtered via [`badwords.json`](badwords.json) (React handles HTML/XSS escaping on render).
- **Join Codes & Passphrases:** Cryptographically secure 6-character room codes (excluding ambiguous characters `O/0/I/1/L`) and host passphrases are generated using Node's `crypto.randomInt`.
- **Auth & Rate Limiting:** Short-lived one-time tickets (2 min) for QR remote pairing, JWT auth for host actions, and in-memory sliding-window rate limiters for login attempts and WebSocket events.

## Database

The Prisma schema (`prisma/schema.prisma`) is configured for `sqlite`. To migrate to PostgreSQL for high-availability setups, change the `provider` in the schema and run `npx prisma migrate dev`.
