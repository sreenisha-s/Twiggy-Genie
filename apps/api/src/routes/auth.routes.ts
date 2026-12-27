import type { NextFunction, Response } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { Router } from 'express';
import {
  evalTokenSchema,
  getCityDemoCoords,
  loginSchema,
  profileUpdateSchema,
  signupSchema,
} from '@twiggy/shared';
import { prisma } from '../db/prisma.js';
import {
  AuthenticatedRequest,
  requireAuth,
  signAuthToken,
  verifyAuthToken,
} from '../middleware/auth.js';

export const authRouter = Router();

export function optionalAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): void {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    const token = header.slice('Bearer '.length).trim();
    try {
      req.user = verifyAuthToken(token);
    } catch {
      // Ignore invalid token on optional-auth public routes
    }
  }
  next();
}

authRouter.post('/auth/signup', async (req, res, next) => {
  try {
    const parsed = signupSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'VALIDATION_ERROR',
        message: 'Invalid signup payload.',
        details: parsed.error.flatten(),
      });
      return;
    }

    const { email, password, fullName, phone, city, address, diet, allergens, defaultBudget } =
      parsed.data;

    const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (existing) {
      res.status(409).json({
        error: 'EMAIL_EXISTS',
        message: 'An account with this email already exists.',
      });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const demoCoords = getCityDemoCoords(city);

    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        passwordHash,
        profile: {
          create: {
            fullName: fullName ?? '',
            phone: phone ?? '',
            city,
            address: address ?? '',
            lat: demoCoords?.lat ?? null,
            lng: demoCoords?.lng ?? null,
            diet,
            allergens: allergens.map((a) => a.toLowerCase()),
            defaultBudget: defaultBudget ?? null,
            onboardingComplete: Boolean(fullName && address),
          },
        },
        cart: { create: {} },
      },
      include: { profile: true },
    });

    const token = signAuthToken({ userId: user.id, email: user.email });
    res.status(201).json({
      token,
      user: {
        id: user.id,
        email: user.email,
        profile: user.profile,
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/auth/login', async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'VALIDATION_ERROR',
        message: 'Invalid login credentials format.',
        details: parsed.error.flatten(),
      });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email.toLowerCase() },
      include: { profile: true },
    });

    if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
      res.status(401).json({
        error: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password.',
      });
      return;
    }

    const token = signAuthToken({ userId: user.id, email: user.email });
    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        profile: user.profile,
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/auth/me', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      include: { profile: true },
    });

    if (!user) {
      res.status(404).json({ error: 'USER_NOT_FOUND', message: 'User not found.' });
      return;
    }

    res.json({
      id: user.id,
      email: user.email,
      isEvalUser: user.isEvalUser,
      profile: user.profile,
    });
  } catch (err) {
    next(err);
  }
});

authRouter.put('/profile', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = profileUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'VALIDATION_ERROR',
        message: 'Invalid profile update payload.',
        details: parsed.error.flatten(),
      });
      return;
    }

    const data = parsed.data;
    const demoCoords = data.city ? getCityDemoCoords(data.city) : null;

    const profile = await prisma.userProfile.update({
      where: { userId: req.user!.userId },
      data: {
        ...(data.fullName !== undefined ? { fullName: data.fullName } : {}),
        ...(data.phone !== undefined ? { phone: data.phone } : {}),
        ...(data.city !== undefined ? { city: data.city } : {}),
        ...(data.address !== undefined ? { address: data.address } : {}),
        ...(data.lat !== undefined
          ? { lat: data.lat }
          : demoCoords
            ? { lat: demoCoords.lat }
            : {}),
        ...(data.lng !== undefined
          ? { lng: data.lng }
          : demoCoords
            ? { lng: demoCoords.lng }
            : {}),
        ...(data.diet !== undefined ? { diet: data.diet } : {}),
        ...(data.allergens !== undefined
          ? { allergens: data.allergens.map((a) => a.toLowerCase()) }
          : {}),
        ...(data.defaultBudget !== undefined ? { defaultBudget: data.defaultBudget } : {}),
        ...(data.theme !== undefined ? { theme: data.theme } : {}),
        onboardingComplete: true,
      },
    });

    res.json({ profile });
  } catch (err) {
    next(err);
  }
});

// Mandatory Evaluation Token Endpoint
authRouter.post('/eval/token', async (req, res, next) => {
  try {
    const parsed = evalTokenSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'VALIDATION_ERROR',
        message: 'Invalid eval token request.',
        details: parsed.error.flatten(),
      });
      return;
    }

    const { diet, allergens, city, budget, address, lat, lng } = parsed.data;
    const demoCoords = getCityDemoCoords(city);
    const uniqueSuffix = crypto.randomBytes(6).toString('hex');
    const evalEmail = `eval_${uniqueSuffix}@twiggy.local`;
    const passwordHash = await bcrypt.hash(crypto.randomBytes(16).toString('hex'), 6);

    const user = await prisma.user.create({
      data: {
        email: evalEmail,
        passwordHash,
        isEvalUser: true,
        profile: {
          create: {
            fullName: `Evaluator (${diet})`,
            city,
            address: address ?? `${city} City Center`,
            lat: lat ?? demoCoords?.lat ?? null,
            lng: lng ?? demoCoords?.lng ?? null,
            diet,
            allergens: allergens.map((a) => a.toLowerCase()),
            defaultBudget: budget ?? null,
            onboardingComplete: true,
          },
        },
        cart: { create: {} },
      },
      include: { profile: true },
    });

    const token = signAuthToken({
      userId: user.id,
      email: user.email,
      isEvalUser: true,
    });

    res.status(201).json({
      token,
      userId: user.id,
      profile: user.profile,
    });
  } catch (err) {
    next(err);
  }
});
