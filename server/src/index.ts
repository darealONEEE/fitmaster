import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { env } from './config/env';
import { prisma } from './lib/prisma';
import { errorHandler } from './middleware/errorHandler';

import authRoutes from './routes/auth';
import profileRoutes from './routes/profile';
import exercisesRoutes from './routes/exercises';
import workoutsRoutes from './routes/workouts';
import nutritionRoutes from './routes/nutrition';
import lifestyleRoutes from './routes/lifestyle';
import progressRoutes from './routes/progress';
import dashboardRoutes from './routes/dashboard';

const app = express();
app.set('trust proxy', 1);

const INSTANCE_ID =
  process.env.RENDER_INSTANCE_ID ||
  process.env.HOSTNAME ||
  `fitmaster-${process.pid}`;

app.use((_req, res, next) => {
  res.setHeader('X-FitMaster-Instance', INSTANCE_ID);
  next();
});

const allowedOrigins = env.clientUrl
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

if (env.nodeEnv !== 'production') {
  allowedOrigins.push('http://localhost:5173', 'http://127.0.0.1:5173');
}

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || allowedOrigins.includes(origin)) {
        cb(null, true);
      } else {
        cb(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
  })
);
app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again in 15 minutes.' },
});

// Static fallback for local uploads when Supabase Storage is not configured
app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));

app.get('/api/ping', (_req, res) => {
  res.json({ ok: true, service: 'fitmaster-api' });
});

app.get('/api/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      status: 'ok',
      ready: true,
      instance: INSTANCE_ID,
      service: 'fitmaster-api',
      database: 'connected',
      storage: env.supabaseUrl && env.supabaseServiceRoleKey ? 'supabase' : 'local',
    });
  } catch {
    res.status(503).json({
      status: 'degraded',
      ready: false,
      instance: INSTANCE_ID,
      service: 'fitmaster-api',
      database: 'disconnected',
    });
  }
});

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/exercises', exercisesRoutes);
app.use('/api/workouts', workoutsRoutes);
app.use('/api/nutrition', nutritionRoutes);
app.use('/api/lifestyle', lifestyleRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

app.use(errorHandler);

app.listen(env.port, () => {
  console.log(`FitMaster API running on http://localhost:${env.port}`);
  // Eagerly warm the Prisma/Postgres connection pool on boot so the first login is instant
  prisma
    .$connect()
    .then(() => prisma.$queryRaw`SELECT 1`)
    .catch((err) => console.warn('Initial Prisma warmup failed:', err?.message || err));
});
