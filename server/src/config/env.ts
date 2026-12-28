import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  jwtSecret: process.env.JWT_SECRET || 'fitmaster-dev-jwt-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  wgerApiBaseUrl: (process.env.WGER_API_BASE_URL || 'https://wger.de/api/v2').replace(/\/$/, ''),
  usdaApiKey: process.env.USDA_API_KEY || 'DEMO_KEY',
  usdaApiBaseUrl: (process.env.USDA_API_BASE_URL || 'https://api.nal.usda.gov/fdc/v1').replace(/\/$/, ''),
  supabaseUrl: (process.env.SUPABASE_URL || '').replace(/\/$/, ''),
  supabasePublishableKey: process.env.SUPABASE_PUBLISHABLE_KEY || '',
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  supabaseStorageBucket: process.env.SUPABASE_STORAGE_BUCKET || 'progress-photos',
};
