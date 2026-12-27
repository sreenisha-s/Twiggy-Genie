import { Router } from 'express';
import { chatRequestSchema } from '@twiggy/shared';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth.js';
import {
  getConversationMessages,
  listConversations,
  processGenieChat,
} from '../services/genie.service.js';

export const chatRouter = Router();

chatRouter.use(requireAuth);

chatRouter.get('/chat/conversations', async (req: AuthenticatedRequest, res, next) => {
  try {
    const conversations = await listConversations(req.user!.userId);
    res.json({ conversations });
  } catch (err) {
    next(err);
  }
});

chatRouter.get('/chat/conversations/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const conversation = await getConversationMessages(
      req.user!.userId,
      String(req.params.id)
    );
    res.json({ conversation });
  } catch (err) {
    next(err);
  }
});

chatRouter.post('/chat', async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = chatRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'VALIDATION_ERROR',
        message: 'Invalid chat message payload.',
        details: parsed.error.flatten(),
      });
      return;
    }

    const result = await processGenieChat(
      req.user!.userId,
      parsed.data.message,
      parsed.data.conversationId
    );
    res.json(result);
  } catch (err) {
    next(err);
  }
});

chatRouter.post('/chat/stream', async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = chatRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'VALIDATION_ERROR',
        message: 'Invalid chat message payload.',
        details: parsed.error.flatten(),
      });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    await processGenieChat(
      req.user!.userId,
      parsed.data.message,
      parsed.data.conversationId,
      (event) => {
        res.write(`data: ${JSON.stringify(event)}\n\n`);
      }
    );

    res.end();
  } catch (err) {
    next(err);
  }
});
