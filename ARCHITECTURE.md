# Twiggy Genie — System Architecture

## 1. High-Level Architecture Diagram

```mermaid
flowchart TB
  subgraph Client["Client Layer (Responsive Web + Mobile PWA)"]
    Web["React 19 + Vite + Tailwind CSS + PWA"]
  end

  subgraph External["External AI Clients"]
    MCPClient["MCP Inspector / External AI Assistant"]
  end

  subgraph Backend["Backend Services (Node.js + Express + TypeScript)"]
    API["Commerce & Genie REST API (/api/*, SSE)"]
    MCP["MCP Server (Streamable HTTP /mcp, Bearer Auth)"]
    Safety["Dietary, Allergen, Budget, ETA & Confirmation Safety Engine"]
    Genie["Genie AI Agent (Gemini Function Calling + Deterministic Fallback)"]
    Sim["Order Lifecycle Simulator (SSE)"]
  end

  subgraph Data["Persistence Layer"]
    DB["PostgreSQL (Supabase / Local) via Prisma ORM"]
  end

  Web -->|"REST + JWT Bearer + SSE"| API
  MCPClient -->|"Streamable HTTP + JWT Bearer"| MCP
  MCP -->|"Authenticated REST"| API
  API --> Genie
  API --> Safety
  API --> Sim
  Safety --> DB
  API --> DB
  Sim --> DB
```

---

## 2. Data Model (12 Prisma / PostgreSQL Models)

1. **`User`**: Stores authentication identity (`id`, `email`, `passwordHash`, `isEvalUser`).
2. **`UserProfile`**: Stores `city`, `address`, `lat`, `lng`, `diet` (`veg` | `eggetarian` | `nonveg` | `jain`), `allergens[]`, `defaultBudget`, `theme`, `onboardingComplete`.
3. **`Restaurant`**: Preserves official dataset IDs `R001–R120`, `city`, `cuisine`, `description` (raw untrusted text), `lat`, `lng`, `rating`, `openHours`, `isOpen`, `priceBand`.
4. **`Dish`**: Preserves official dataset IDs `D0001–D3000`, `restaurantId` FK, `vegType`, `jainFriendly`, `spiceLevel`, `allergens[]`, `price`, `prepMinutes`, `rating`.
5. **`Cart`** & **`CartItem`**: 1-to-1 cart per user; supports multi-restaurant items with unique `(cartId, dishId)`.
6. **`Order`** & **`OrderItem`**: Immutable order snapshot with `subtotal`, `deliveryFee`, `tax`, `totalAmount`, `deliveryAddress`, `estimatedMinutes`, `confirmationId` (unique).
7. **`OrderConfirmation`**: One-time confirmation token (`CONF_*`) with `cartSnapshot`, `highValueRequired` (>₹2,000), `expiresAt`, `consumedAt`, `invalidatedAt`.
8. **`OrderStatusHistory`**: Audit trail of every lifecycle transition (`PLACED` → `ACCEPTED` → `PREPARING` → `OUT_FOR_DELIVERY` → `DELIVERED` / `CANCELLED`).
9. **`Conversation`** & **`ConversationMessage`**: Multi-turn chat history with persisted `toolCalls` and `cards` JSON.

---

## 3. Key Architectural Trade-Offs

| Decision | Trade-Off & Rationale |
|---|---|
| **Backend-Enforced Safety Engine** | Instead of relying on LLM prompt instructions alone, `validateDiet()`, `validateAllergens()`, `validateRestaurantStatus()`, `validateDeliveryETA()`, and `validateOrderConfirmation()` run deterministically in TypeScript before any DB mutation. Slightly more boilerplate, but eliminates LLM hallucination or prompt-injection bypasses. |
| **Modular AI Agent (Gemini + Deterministic Fallback)** | `genie.service.ts` uses `@google/genai` function calling when `GEMINI_API_KEY` is configured and falls back to a deterministic multi-turn tool orchestrator when no key is set. This keeps the app and evaluation suite runnable without external API costs while supporting full Gemini reasoning. |
| **MCP Server via Authenticated REST** | `apps/mcp` implements `@modelcontextprotocol/sdk` (`StreamableHTTPServerTransport` at `/mcp`) and forwards tool calls to `apps/api` using the user's Bearer JWT. This avoids duplicating business logic or simulator state across processes and allows independent horizontal scaling. |
| **Atomic One-Time Order Confirmations** | `placeOrderForUser` consumes `OrderConfirmation` inside a Prisma `$transaction` using `updateMany` guarded on `consumedAt: null, invalidatedAt: null, expiresAt > now`. Prevents replay attacks and race conditions, with an extended `15s` transaction timeout for remote cloud Postgres (Supabase). |
| **Haversine ETA + City Demo Coordinates** | Delivery ETA uses `prep_minutes + travel_time_minutes` via Haversine distance (`TRAVEL_SPEED_KMPH = 24`). When exact user lat/lng is missing, the system discloses city-center demo coordinates rather than fabricating precision. |
| **PWA Static Caching Exclusion** | `vite-plugin-pwa` caches only static assets/fonts/icons and explicitly excludes `/api/*` and `/mcp` from `navigateFallback` so private carts, orders, and tokens are never cached publicly. |
