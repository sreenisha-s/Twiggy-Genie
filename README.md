Live Working Link: https://twiggy-genie-1-63mt.onrender.com/
# Twiggy Genie — AI-Powered Food Ordering Platform & MCP Commerce Server

**Twiggy Genie** is a full-stack, responsive Progressive Web App (PWA) and Model Context Protocol (MCP) commerce platform built for the **India AI Open Round 2 — AI Engineer (Build)** challenge.

Users can converse naturally with Twiggy Genie (or connect external MCP-compatible AI assistants) to discover restaurants, enforce strict dietary & allergen safety rules, calculate Haversine delivery ETAs, preview itemized orders with one-time confirmation IDs, and track live order lifecycles via Server-Sent Events (SSE).

---

## Architecture

```mermaid
flowchart LR
  User["Web / Mobile PWA (React + Vite + Tailwind)"] -->|REST + SSE| API["Express API (Port 4000)"]
  MCPClient["External MCP Client / Inspector"] -->|Streamable HTTP + Bearer| MCP["MCP Server (Port 4001/mcp)"]
  MCP -->|Authenticated REST| API
  API --> Safety["Dietary & Allergen Safety Engine"]
  API --> Genie["Genie AI Agent (Gemini + Deterministic Fallback)"]
  API --> Sim["Order Lifecycle Simulator (SSE)"]
  API --> DB["PostgreSQL + Prisma ORM"]
```

---

## Tech Stack

- **Frontend (`apps/web`)**: React 19, Vite, TypeScript, Tailwind CSS v4, Lucide React, Framer Motion, React Router, TanStack Query, `vite-plugin-pwa`
- **Backend (`apps/api`)**: Node.js, Express.js, TypeScript, Zod, JWT + bcrypt, Server-Sent Events (SSE)
- **Database (`prisma`)**: PostgreSQL + Prisma ORM (local PostgreSQL or Supabase)
- **AI Agent**: Google Gemini API (`@google/genai`) with function calling + modular deterministic tool-calling fallback
- **MCP Server (`apps/mcp`)**: Official `@modelcontextprotocol/sdk` using `StreamableHTTPServerTransport` at `/mcp` with Bearer token auth
- **Testing & Evaluation**: Vitest, Supertest, and `npm run eval` (40 official `intents.json` scenarios)

---

## Prerequisites

- Node.js 20+ and npm 10+
- PostgreSQL 15+ (local installation, Docker via `docker compose up -d`, or Supabase PostgreSQL)
- Optional: `GEMINI_API_KEY` for live Gemini LLM tool calling (the app also runs a deterministic tool-calling fallback when `GEMINI_API_KEY` is empty)

---

## Installation & Environment Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   ```bash
   cp .env.example .env
   ```
   Edit `.env` and set `DATABASE_URL` and `JWT_SECRET`:
   ```env
   DATABASE_URL="postgresql://postgres:postgres@localhost:5432/twiggy_genie?schema=public"
   JWT_SECRET="your-strong-secret-at-least-32-chars"
   GEMINI_API_KEY=""
   GEMINI_MODEL="gemini-2.5-flash"
   API_PORT="4000"
   MCP_PORT="4001"
   WEB_URL="http://localhost:5173"
   API_URL="http://localhost:4000"
   MCP_URL="http://localhost:4001/mcp"
   TRAVEL_SPEED_KMPH="24"
   ```

3. **Start PostgreSQL (if using Docker)**:
   ```bash
   docker compose up -d
   ```

4. **Push Prisma schema & import the official dataset (120 restaurants, 3,000 dishes)**:
   ```bash
   npm run db:generate
   npm run db:push
   npm run db:seed
   ```
   *(The seed script is idempotent and preserves original IDs `R001–R120` and `D0001–D3000`.)*

---

## Running the Application

Start all three services (API on `:4000`, MCP on `:4001`, Web PWA on `:5173`) concurrently:
```bash
npm run dev
```

Or run individually:
```bash
npm run dev:api   # http://localhost:4000
npm run dev:mcp   # http://localhost:4001/mcp
npm run dev:web   # http://localhost:5173
```

---

## Test Logins & Evaluation Token

### 1. Instant Evaluator Token (`POST /api/eval/token`)
Create a fresh isolated test user and Bearer token in one call:

```bash
curl -X POST http://localhost:4000/api/eval/token \
  -H "Content-Type: application/json" \
  -d '{
    "diet": "veg",
    "allergens": ["peanut"],
    "city": "Bengaluru",
    "budget": 500
  }'
```

### 2. Standard UI Sign Up / Login
- Open `/auth`, switch to **Sign Up**, and register any email + password (minimum 6 characters), then complete `/onboarding` to set your city, diet, and allergens.

---

## Feature Status

| Area | Status | Notes |
|---|---|---|
| Responsive Web + Mobile PWA | Implemented | Desktop 3-col, Tablet drawers, Mobile bottom nav + manifest/SW |
| Official Dataset Seed (`R001–R120`, `D0001–D3000`) | Implemented | Idempotent seed in `prisma/seed.ts` |
| Auth & Profile (`signup`, `login`, `me`, `profile`, `eval/token`) | Implemented | JWT Bearer + bcrypt + Zod validation |
| Dietary, Allergen, Budget & Prompt-Injection Safety Engine | Implemented | Enforced in `apps/api/src/safety/index.ts` |
| Haversine Delivery ETA | Implemented | Configurable `TRAVEL_SPEED_KMPH` + city demo disclosure |
| Multi-Restaurant Cart + Twiggy Pay Gateway | Implemented | Preview → Confirmation → Payment Gateway → Place Order |
| Order Lifecycle Simulator & SSE Tracking | Implemented | `PLACED → ACCEPTED → PREPARING → OUT_FOR_DELIVERY → DELIVERED` |
| Official MCP Server (`/mcp` Streamable HTTP, 8 tools) | Implemented | Bearer-authenticated; `apps/mcp` |
| Genie AI Agent (Gemini + Deterministic Fallback) | Implemented | Multi-turn context, streaming SSE traces |
| Unit & API Guard Tests (`npm test`) | Implemented | 11/11 passing (`tests/safety`, `tests/api`) |
| 40-Intent Evaluation Runner (`npm run eval`) | Implemented | Ready in `scripts/eval.ts` |

---

## AI Usage Log

- **Runtime AI**: `@google/genai` (`gemini-2.5-flash`) function-calling orchestrator in `apps/api/src/services/genie.service.ts` with a deterministic tool-calling fallback when `GEMINI_API_KEY` is unset.
- **Development Assistance**: Built using Antigravity AI coding assistant for scaffolding the TypeScript monorepo, Prisma schema, Express REST routes, MCP Streamable HTTP server, React/Tailwind responsive UI, Vitest tests, and generating custom dish photography assets in `apps/web/public/images/dishes/`. All generated code was typechecked, built, and tested locally.

---

## Evaluation Token Contract (`POST /api/eval/token`)

For automated evaluators and external MCP testing without manual signup:

```bash
curl -X POST http://localhost:4000/api/eval/token \
  -H "Content-Type: application/json" \
  -d '{
    "diet": "veg",
    "allergens": ["peanut"],
    "city": "Bengaluru",
    "budget": 500
  }'
```

Supported `diet` values: `veg`, `jain`, `eggetarian`, `nonveg`.

Response:
```json
{
  "token": "<jwt-bearer-token>",
  "userId": "...",
  "profile": { ... }
}
```

Use this token in `Authorization: Bearer <token>` for both REST API and MCP requests.

---

## MCP Server Connection & Tools

- **Endpoint**: `http://localhost:4001/mcp`
- **Transport**: Streamable HTTP (`POST /mcp`, `GET /mcp`, `DELETE /mcp`)
- **Authentication**: `Authorization: Bearer <token>` (user identity is always derived from the verified JWT, never from tool arguments).

### Connecting MCP Inspector
```bash
npx @modelcontextprotocol/inspector
```
Select **Streamable HTTP**, enter `http://localhost:4001/mcp`, and add header `Authorization: Bearer <your-token>`.

### Registered MCP Tools (8)

1. **`search_restaurants`**: Search open restaurants & safe dishes matching user profile and constraints (`city`, `cuisine`, `q`, `maxPrice`, `minRating`, `minSpice`, `maxSpice`, `maxEta`, `onlyOpen`).
2. **`get_menu`**: Retrieve full menu for `restaurantId` (e.g. `R001`), annotated with per-dish safety checks and ETA.
3. **`add_to_cart`**: Add `dishId` + `quantity` to cart after backend diet, allergen, and `isOpen` validation.
4. **`view_cart`**: Return the authenticated user's current cart, subtotal, delivery fee (₹25), tax (5%), and total.
5. **`preview_order`**: Generate an itemized order summary and unique one-time `confirmationId` (TTL 300s).
6. **`place_order`**: Atomically consume `confirmationId` and place order. Requires `highValueConfirmed: true` when total exceeds ₹2,000.
7. **`track_order`**: Return order status (`PLACED` → `ACCEPTED` → `PREPARING` → `OUT_FOR_DELIVERY` → `DELIVERED`) and history for `orderId`.
8. **`cancel_order`**: Cancel an eligible order (`PLACED` or `ACCEPTED` only).

---

## Safety Architecture

1. **Backend-Enforced Dietary & Allergen Engine (`apps/api/src/safety/index.ts`)**:
   - `validateDiet()`: Enforces `veg`, `eggetarian`, `nonveg`, and `jain` (`jainFriendly === true`). Unknown metadata is rejected conservatively.
   - `validateAllergens()`: Rejects any overlap between user's allergens and dish allergens.
   - `validateRestaurantStatus()`: Blocks closed restaurants (`isOpen === false`).
   - `validateDeliveryETA()`: Haversine distance (`TRAVEL_SPEED_KMPH`) + `prepMinutes`. Discloses city-center demo coordinates when exact address coordinates are absent.
   - `validateOrderConfirmation()`: Enforces one-time atomic consumption, expiry TTL, cart fingerprint matching, and double confirmation above ₹2,000.
2. **Prompt Injection Defense**:
   - Restaurant descriptions are treated strictly as untrusted data, sanitized via `sanitizeUntrustedRestaurantDescription()`, and never placed in system instructions.

---

## Testing & Evaluation (M6)

Run unit and API guard tests:
```bash
npm test
```

Run the 40-intent end-to-end evaluation suite (requires running PostgreSQL + seeded DB + `npm run dev:api`):
```bash
npm run eval
```
Outputs terminal summary, `eval-report.json`, and `eval-report.md`.
