# Pulse Frontend

The frontend for Pulse is built using **React 19**, **React Router v8**, and **Vite 8**. It provides five main interfaces:

- **Participant View (`/:code`)** — Mobile-first voting, word submission, Q&A, and live reactions
- **Live Presentation (`/live/:code`)** — Beamer/screen view with real-time charts, wordcloud, and host toolbar
- **Remote Control (`/remote/:code`)** — Smartphone presenter remote paired via short-lived one-time QR tickets
- **Report View (`/live/:code/report`)** — Print-optimized PDF summary and CSV export
- **Host Dashboard (`/dashboard`)** — Session creation, host management, and account settings

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Environment Variables:**
   Copy the example file:
   ```bash
   cp .env.example .env
   ```
   Ensure `VITE_API_URL` points to your backend. In production (via Docker and Nginx), it can be omitted as Nginx proxies `/api/` and `/socket.io/`.

3. **Development Server:**
   ```bash
   npm run dev
   ```

4. **Tests, Linting, and Production Build:**
   ```bash
   npm test
   npm run lint
   npm run build
   ```
   *The built files will be located in the `dist` directory.*

## Styling & Accessibility

- **Tailwind CSS v4** (`@tailwindcss/vite`) with dark mode (`color-scheme: dark`), local `@fontsource-variable/inter` (no external font CDNs), native `<dialog>` modals, and WCAG AA contrast.

## Visualizations

- **Wordcloud:** Custom HTML5 Canvas measurement + Archimedean spiral placement in [`CustomWordcloud.jsx`](src/components/CustomWordcloud.jsx), animated with Framer Motion.
- **Polls & Ratings:** Animated bar charts implemented with `Recharts`.
