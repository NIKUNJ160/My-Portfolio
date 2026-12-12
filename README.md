# Nikunj Pateliya — Portfolio & Client Portal

Server-rendered portfolio, blog, edge analytics, and client project portal built with TypeScript and Hono, running 100% on Cloudflare (**Workers**, **D1**, **KV**, and **R2**).

## Architecture

- **Cloudflare Workers + Assets**: Hono SSR application (`src/index.ts`) and static assets (`public/`).
- **Cloudflare D1 (`DB`)**: Relational SQLite database for users, CMS content, client portals, proposals, and edge analytics (`schema.d1.sql`).
- **Cloudflare KV (`KV`)**: Global cross-POP auth rate limiting and short-lived portfolio edge caching (invalidated automatically on admin CMS updates).
- **Cloudflare R2 (`UPLOADS`)**: Private object storage for client-uploaded assets, served behind authenticated authorization checks (`/api/assets/:userId/:fileName`).
- **Direct Google OAuth 2.0**: Standard OAuth code flow with CSRF `oauth_state` cookie verification.

## Installation & Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Initialize Cloudflare resources & secrets**
   - Apply schema to D1: `npx wrangler d1 execute nikunj-portfolio-db --remote --file=schema.d1.sql`
   - Set Worker secrets:
     - `JWT_SECRET_KEY` (required; auth fails closed if unset)
     - `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET` (optional; enables Google Sign-In)

3. **Deploy**
   ```bash
   npx wrangler deploy
   ```

## Running Checks & Tests

- **TypeScript typecheck**
  ```bash
  npm run typecheck
  ```

- **Full test suite** (uses built-in `node:sqlite` in-memory D1 database—zero external DB calls)
  ```bash
  npm test
  ```
