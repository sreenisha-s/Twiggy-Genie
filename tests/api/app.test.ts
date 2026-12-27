import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../apps/api/src/app.js';

describe('API Health & Auth Guards', () => {
  const app = createApp();

  it('returns 200 on GET /health', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('rejects unauthenticated access to protected routes', async () => {
    const cartRes = await request(app).get('/api/cart');
    expect(cartRes.status).toBe(401);

    const orderRes = await request(app).get('/api/orders');
    expect(orderRes.status).toBe(401);

    const meRes = await request(app).get('/api/auth/me');
    expect(meRes.status).toBe(401);
  });

  it('validates eval token request payload with Zod', async () => {
    const res = await request(app).post('/api/eval/token').send({
      diet: 'invalid_diet',
    });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('VALIDATION_ERROR');
  });
});
