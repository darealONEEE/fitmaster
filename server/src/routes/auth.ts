import { Router, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import {
  isSupabaseEmailVerificationEnabled,
  sendSupabaseEmailVerification,
  verifyEmailDomainHasMx,
  verifySupabaseEmailProof,
} from '../lib/supabaseAuth';
import { authenticate, AuthenticatedRequest, signToken } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80),
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters')
    .max(100),
});

const requestOtpSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80),
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
  redirectOrigin: z.string().url().optional(),
});

const verifyRegisterSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80),
    email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
    password: z.string().min(6, 'Password must be at least 6 characters').max(100),
    code: z.string().trim().max(12).optional(),
    supabaseAccessToken: z.string().min(20).optional(),
    tokenHash: z.string().min(10).optional(),
  })
  .refine((d) => Boolean(d.code || d.supabaseAccessToken || d.tokenHash), {
    message: 'Enter the verification code from your email or click the confirmation link.',
  });

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(100),
});

function sanitizeUser(user: {
  id: string;
  email: string;
  fullName: string;
  role: string;
  themePreference: string;
  createdAt: Date;
  profile?: unknown;
}) {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    isGuest: false,
    themePreference: user.themePreference,
    createdAt: user.createdAt,
    profile: user.profile ?? null,
  };
}

// Step 1: Validate real email domain (MX) + trigger Supabase Email OTP / confirmation email
router.post('/request-otp', async (req, res: Response, next: NextFunction) => {
  try {
    const data = requestOtpSchema.parse(req.body);

    const mxCheck = await verifyEmailDomainHasMx(data.email);
    if (!mxCheck.valid) {
      throw new AppError(mxCheck.reason || 'Invalid email domain.', 400);
    }

    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) {
      throw new AppError('An account with this email already exists. Please sign in instead.', 409);
    }

    const result = await sendSupabaseEmailVerification(data.email, data.redirectOrigin);
    if (!result.sent) {
      throw new AppError(result.errorMessage || 'Could not send verification email.', result.statusCode || 400);
    }

    res.json({
      ok: true,
      email: data.email,
      mode: 'supabase_otp',
      message: `Verification sent to ${data.email}. Check your inbox (and Spam folder) for your verification code or confirmation link.`,
    });
  } catch (err) {
    next(err);
  }
});

// Step 2: Verify Supabase OTP code (or clicked confirmation link token) & create the FitMaster account
router.post('/verify-register', async (req, res: Response, next: NextFunction) => {
  try {
    const data = verifyRegisterSchema.parse(req.body);

    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) {
      throw new AppError('An account with this email already exists. Please sign in instead.', 409);
    }

    const proof = await verifySupabaseEmailProof({
      email: data.email,
      code: data.code,
      supabaseAccessToken: data.supabaseAccessToken,
      tokenHash: data.tokenHash,
    });

    if (!proof.verified) {
      throw new AppError(proof.errorMessage || 'Email verification failed.', 400);
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const user = await prisma.user.create({
      data: {
        fullName: data.fullName,
        email: data.email,
        passwordHash,
      },
      include: { profile: true },
    });

    const token = signToken({ userId: user.id, email: user.email, role: user.role });
    res.status(201).json({ token, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

// Legacy register endpoint: requires Supabase verification when configured
router.post('/register', async (req, res: Response, next: NextFunction) => {
  try {
    if (isSupabaseEmailVerificationEnabled()) {
      throw new AppError(
        'Email verification is required before creating an account. Please request a verification code first.',
        400
      );
    }

    const data = registerSchema.parse(req.body);
    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) {
      throw new AppError('An account with this email already exists.', 409);
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const user = await prisma.user.create({
      data: {
        fullName: data.fullName,
        email: data.email,
        passwordHash,
      },
      include: { profile: true },
    });

    const token = signToken({ userId: user.id, email: user.email, role: user.role });
    res.status(201).json({ token, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res: Response, next: NextFunction) => {
  try {
    const data = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({
      where: { email: data.email },
      include: { profile: true },
    });

    if (!user) {
      throw new AppError('Invalid email or password.', 401);
    }

    const valid = await bcrypt.compare(data.password, user.passwordHash);
    if (!valid) {
      throw new AppError('Invalid email or password.', 401);
    }

    const token = signToken({ userId: user.id, email: user.email, role: user.role });
    res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

router.get('/me', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      include: { profile: true },
    });
    if (!user) {
      throw new AppError('User not found.', 404);
    }
    res.json({ user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

router.put('/password', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const data = changePasswordSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { id: req.user!.userId } });
    if (!user) throw new AppError('User not found.', 404);

    const valid = await bcrypt.compare(data.currentPassword, user.passwordHash);
    if (!valid) throw new AppError('Current password is incorrect.', 400);

    const passwordHash = await bcrypt.hash(data.newPassword, 10);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });
    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', (_req, res: Response) => {
  res.json({ ok: true });
});

export default router;
