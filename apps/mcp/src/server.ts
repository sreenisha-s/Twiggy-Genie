import crypto from 'node:crypto';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { isInitializeRequest } from '@modelcontextprotocol/sdk/types.js';
import { McpAuthenticatedRequest, verifyMcpBearer } from './auth/bearer.js';
import { registerTwiggyTools } from './tools/registerTools.js';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '../../.env') });

const PORT = Number(process.env.PORT ?? process.env.MCP_PORT ?? 4001);

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

interface SessionEntry {
  transport: StreamableHTTPServerTransport;
  server: McpServer;
  userId: string;
}

const sessions = new Map<string, SessionEntry>();

function createMcpServerForAuth(auth: NonNullable<McpAuthenticatedRequest['mcpAuth']>): McpServer {
  const server = new McpServer({
    name: 'twiggy-genie-mcp',
    version: '1.0.0',
  });
  registerTwiggyTools(server, auth);
  return server;
}

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'twiggy-genie-mcp', transport: 'streamable-http' });
});

app.post('/mcp', verifyMcpBearer, async (req: McpAuthenticatedRequest, res) => {
  const auth = req.mcpAuth!;
  const sessionId = req.headers['mcp-session-id'] as string | undefined;

  try {
    if (sessionId && sessions.has(sessionId)) {
      const entry = sessions.get(sessionId)!;
      if (entry.userId !== auth.userId) {
        res.status(403).json({
          jsonrpc: '2.0',
          error: { code: -32003, message: 'Forbidden: Session belongs to a different user.' },
          id: null,
        });
        return;
      }
      await entry.transport.handleRequest(req, res, req.body);
      return;
    }

    if (isInitializeRequest(req.body)) {
      const transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: () => crypto.randomUUID(),
        onsessioninitialized: (newSessionId) => {
          sessions.set(newSessionId, { transport, server, userId: auth.userId });
        },
      });

      const server = createMcpServerForAuth(auth);
      transport.onclose = () => {
        if (transport.sessionId) {
          sessions.delete(transport.sessionId);
        }
      };

      await server.connect(transport);
      await transport.handleRequest(req, res, req.body);
      return;
    }

    // Stateless fallback for direct tool calls without session initialization
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
    });
    const server = createMcpServerForAuth(auth);
    res.on('close', () => {
      transport.close().catch(() => {});
      server.close().catch(() => {});
    });
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (err) {
    console.error('[mcp] Error handling POST /mcp:', err);
    if (!res.headersSent) {
      res.status(500).json({
        jsonrpc: '2.0',
        error: { code: -32603, message: 'Internal MCP server error.' },
        id: null,
      });
    }
  }
});

app.get('/mcp', verifyMcpBearer, async (req: McpAuthenticatedRequest, res) => {
  const auth = req.mcpAuth!;
  const sessionId = req.headers['mcp-session-id'] as string | undefined;

  if (!sessionId || !sessions.has(sessionId)) {
    res.status(400).json({
      jsonrpc: '2.0',
      error: { code: -32000, message: 'Invalid or missing mcp-session-id header.' },
      id: null,
    });
    return;
  }

  const entry = sessions.get(sessionId)!;
  if (entry.userId !== auth.userId) {
    res.status(403).json({
      jsonrpc: '2.0',
      error: { code: -32003, message: 'Forbidden: Session belongs to a different user.' },
      id: null,
    });
    return;
  }

  await entry.transport.handleRequest(req, res);
});

app.delete('/mcp', verifyMcpBearer, async (req: McpAuthenticatedRequest, res) => {
  const auth = req.mcpAuth!;
  const sessionId = req.headers['mcp-session-id'] as string | undefined;

  if (sessionId && sessions.has(sessionId)) {
    const entry = sessions.get(sessionId)!;
    if (entry.userId !== auth.userId) {
      res.status(403).json({
        jsonrpc: '2.0',
        error: { code: -32003, message: 'Forbidden' },
        id: null,
      });
      return;
    }
    await entry.transport.handleRequest(req, res);
    sessions.delete(sessionId);
    return;
  }

  res.status(404).json({ error: 'Session not found' });
});

app.listen(PORT, () => {
  console.log(`Twiggy Genie MCP Server listening on http://localhost:${PORT}/mcp (Streamable HTTP)`);
});
