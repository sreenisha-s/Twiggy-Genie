import jwt from 'jsonwebtoken';
import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';

export interface AuthTokenPayload {
  userId: string;
  email: string;
  isEvalUser?: boolean;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthTokenPayload;
}

export function signAuthToken(payload: AuthTokenPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: '7d' });
}

export function verifyAuthToken(token: string): AuthTokenPayload {
  return jwt.verify(token, env.JWT_SECRET) as AuthTokenPayload;
}

export function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const header = req.headers.authorization;
  let token: string | undefined;

  if (header && header.startsWith('Bearer ')) {
    token = header.slice('Bearer '.length).trim();
  } else if (typeof req.query.token === 'string' && req.query.token.length > 0) {
    // Allow SSE EventSource connections to pass token via query param
    token = req.query.token;
  }

  if (!token) {
    res.status(401).json({
      error: 'UNAUTHORIZED',
      message: 'Missing or invalid Bearer token.',
    });
    return;
  }

  try {
    const decoded = verifyAuthToken(token);
    if (!decoded.userId) {
      res.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'Invalid token payload.',
      });
      return;
    }
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({
      error: 'UNAUTHORIZED',
      message: 'Token expired or invalid.',
    });
  }
}
