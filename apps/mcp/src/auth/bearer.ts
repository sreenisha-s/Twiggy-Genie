import jwt from 'jsonwebtoken';
import type { Request, Response, NextFunction } from 'express';

export interface McpAuthContext {
  userId: string;
  email: string;
  token: string;
}

export interface McpAuthenticatedRequest extends Request {
  mcpAuth?: McpAuthContext;
}

const JWT_SECRET = process.env.JWT_SECRET ?? 'dev-insecure-jwt-secret-change-in-production';

export function verifyMcpBearer(
  req: McpAuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({
      jsonrpc: '2.0',
      error: {
        code: -32001,
        message: 'Unauthorized: Missing Bearer token in Authorization header.',
      },
      id: null,
    });
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as {
      userId?: string;
      email?: string;
    };
    if (!decoded.userId) {
      res.status(401).json({
        jsonrpc: '2.0',
        error: { code: -32001, message: 'Unauthorized: Invalid token payload.' },
        id: null,
      });
      return;
    }

    req.mcpAuth = {
      userId: decoded.userId,
      email: decoded.email ?? 'unknown',
      token,
    };
    next();
  } catch {
    res.status(401).json({
      jsonrpc: '2.0',
      error: { code: -32001, message: 'Unauthorized: Token expired or invalid.' },
      id: null,
    });
  }
}
