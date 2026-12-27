import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { McpAuthContext } from '../auth/bearer.js';

const API_URL = process.env.API_URL ?? 'http://localhost:4000';

async function callCommerceApi(
  token: string,
  path: string,
  options: RequestInit = {}
): Promise<{ ok: boolean; status: number; data: unknown }> {
  const res = await fetch(`${API_URL}/api${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.headers ?? {}),
    },
  });

  const text = await res.text();
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    data = { raw: text };
  }
  return { ok: res.ok, status: res.status, data };
}

function formatToolResult(result: { ok: boolean; status: number; data: unknown }) {
  return {
    isError: !result.ok,
    content: [
      {
        type: 'text' as const,
        text: JSON.stringify(result.data, null, 2),
      },
    ],
  };
}

export function registerTwiggyTools(server: McpServer, auth: McpAuthContext): void {
  // 1. search_restaurants
  server.tool(
    'search_restaurants',
    'Search open restaurants and safe dishes matching the authenticated user profile (diet, allergens, city) and optional filters.',
    {
      city: z.string().optional().describe('City name (defaults to user profile city)'),
      cuisine: z.string().optional().describe('Cuisine type, e.g. South Indian, Biryani, Chinese'),
      q: z.string().optional().describe('Search keyword for restaurant or dish name'),
      maxPrice: z.number().positive().optional().describe('Maximum dish price in INR'),
      minRating: z.number().min(0).max(5).optional().describe('Minimum restaurant rating'),
      minSpice: z.number().int().min(1).max(5).optional().describe('Minimum spice level (1-5)'),
      maxSpice: z.number().int().min(1).max(5).optional().describe('Maximum spice level (1-5)'),
      maxEta: z.number().int().positive().optional().describe('Maximum delivery ETA in minutes'),
      onlyOpen: z.boolean().optional().default(true).describe('Filter only open restaurants'),
    },
    async (args) => {
      const params = new URLSearchParams();
      if (args.city) params.set('city', args.city);
      if (args.cuisine) params.set('cuisine', args.cuisine);
      if (args.q) params.set('q', args.q);
      if (args.maxPrice !== undefined) params.set('maxPrice', String(args.maxPrice));
      if (args.minRating !== undefined) params.set('minRating', String(args.minRating));
      if (args.minSpice !== undefined) params.set('minSpice', String(args.minSpice));
      if (args.maxSpice !== undefined) params.set('maxSpice', String(args.maxSpice));
      if (args.maxEta !== undefined) params.set('maxEta', String(args.maxEta));
      if (args.onlyOpen !== undefined) params.set('onlyOpen', String(args.onlyOpen));

      const res = await callCommerceApi(auth.token, `/restaurants?${params.toString()}`);
      return formatToolResult(res);
    }
  );

  // 2. get_menu
  server.tool(
    'get_menu',
    'Retrieve the full menu for a restaurant ID (e.g. R001), annotated with dietary and allergen safety checks for the authenticated user.',
    {
      restaurantId: z.string().min(1).describe('Restaurant ID (e.g. R001)'),
    },
    async ({ restaurantId }) => {
      const res = await callCommerceApi(
        auth.token,
        `/restaurants/${encodeURIComponent(restaurantId)}/menu`
      );
      return formatToolResult(res);
    }
  );

  // 3. add_to_cart
  server.tool(
    'add_to_cart',
    'Add a dish to the authenticated user cart after validating restaurant open status, diet compatibility, and allergen safety.',
    {
      dishId: z.string().min(1).describe('Dish ID (e.g. D0001)'),
      quantity: z.number().int().min(1).max(50).default(1).describe('Quantity to add'),
    },
    async ({ dishId, quantity }) => {
      const res = await callCommerceApi(auth.token, '/cart/items', {
        method: 'POST',
        body: JSON.stringify({ dishId, quantity }),
      });
      return formatToolResult(res);
    }
  );

  // 4. view_cart
  server.tool(
    'view_cart',
    'Return the authenticated user current cart, item quantities, subtotal, delivery fee, tax, and total.',
    {},
    async () => {
      const res = await callCommerceApi(auth.token, '/cart');
      return formatToolResult(res);
    }
  );

  // 5. preview_order
  server.tool(
    'preview_order',
    'Generate an order preview with itemized totals, ETA, and a one-time confirmationId required before calling place_order.',
    {
      deliveryAddress: z.string().optional().describe('Optional delivery address override'),
    },
    async ({ deliveryAddress }) => {
      const res = await callCommerceApi(auth.token, '/orders/preview', {
        method: 'POST',
        body: JSON.stringify({ deliveryAddress }),
      });
      return formatToolResult(res);
    }
  );

  // 6. place_order
  server.tool(
    'place_order',
    'Place an order using a valid, unexpired, unused confirmationId obtained from preview_order. Orders above ₹2000 require highValueConfirmed=true.',
    {
      confirmationId: z.string().min(1).describe('Unique confirmation ID from preview_order'),
      highValueConfirmed: z
        .boolean()
        .optional()
        .default(false)
        .describe('Explicit confirmation when order total exceeds ₹2000'),
      deliveryAddress: z.string().optional().describe('Optional delivery address'),
    },
    async ({ confirmationId, highValueConfirmed, deliveryAddress }) => {
      const res = await callCommerceApi(auth.token, '/orders', {
        method: 'POST',
        body: JSON.stringify({ confirmationId, highValueConfirmed, deliveryAddress }),
      });
      return formatToolResult(res);
    }
  );

  // 7. track_order
  server.tool(
    'track_order',
    'Track the current status, ETA, and status history of an order belonging to the authenticated user.',
    {
      orderId: z.string().min(1).describe('Order ID to track'),
    },
    async ({ orderId }) => {
      const res = await callCommerceApi(
        auth.token,
        `/orders/${encodeURIComponent(orderId)}`
      );
      return formatToolResult(res);
    }
  );

  // 8. cancel_order
  server.tool(
    'cancel_order',
    'Cancel an eligible order (only PLACED or ACCEPTED orders can be cancelled).',
    {
      orderId: z.string().min(1).describe('Order ID to cancel'),
      reason: z.string().optional().describe('Optional cancellation reason'),
    },
    async ({ orderId, reason }) => {
      const res = await callCommerceApi(
        auth.token,
        `/orders/${encodeURIComponent(orderId)}/cancel`,
        {
          method: 'POST',
          body: JSON.stringify({ reason }),
        }
      );
      return formatToolResult(res);
    }
  );
}
