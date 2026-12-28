import { createClient } from '@supabase/supabase-js';
import dns from 'dns/promises';
import { env } from '../config/env';

function createStatelessAuthClient() {
  const key = env.supabasePublishableKey || env.supabaseServiceRoleKey;
  if (!env.supabaseUrl || !key) return null;
  return createClient(env.supabaseUrl, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}

export function isSupabaseEmailVerificationEnabled(): boolean {
  return Boolean(env.supabaseUrl && (env.supabasePublishableKey || env.supabaseServiceRoleKey));
}

/**
 * Verifies that the email domain has valid MX (mail exchange) DNS records
 * so mistyped or non-existent domains (e.g. @gmailll.com) are rejected immediately.
 */
export async function verifyEmailDomainHasMx(email: string): Promise<{ valid: boolean; reason?: string }> {
  const domain = email.split('@')[1]?.trim().toLowerCase();
  if (!domain || !domain.includes('.')) {
    return { valid: false, reason: 'Please enter a valid email address.' };
  }

  try {
    const records = await Promise.race([
      dns.resolveMx(domain),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('DNS_TIMEOUT')), 3000)),
    ]);
    if (!Array.isArray(records) || records.length === 0) {
      return {
        valid: false,
        reason: `The domain "${domain}" cannot receive emails. Please use a real email address (like Gmail).`,
      };
    }
    return { valid: true };
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'ENOTFOUND' || code === 'ENODATA' || code === 'ENOTIMP') {
      return {
        valid: false,
        reason: `The email domain "${domain}" does not exist or cannot receive mail. Please check for typos.`,
      };
    }
    // Temporary DNS hiccup: let Supabase email delivery be the final verifier
    return { valid: true };
  }
}

export function resolveSafeRedirectUrl(requestedOrigin?: string): string {
  const allowedOrigins = env.clientUrl
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  const cleaned = (requestedOrigin || '').trim().replace(/\/+$/, '');
  const safeOrigin =
    cleaned && (allowedOrigins.includes(cleaned) || cleaned.startsWith('http://localhost:'))
      ? cleaned
      : allowedOrigins[0] || 'http://localhost:5173';

  return `${safeOrigin}/auth?mode=register`;
}

export async function sendSupabaseEmailVerification(
  email: string,
  requestedOrigin?: string
): Promise<{ sent: boolean; errorMessage?: string; statusCode?: number }> {
  const client = createStatelessAuthClient();
  if (!client) {
    return {
      sent: false,
      statusCode: 503,
      errorMessage: 'Supabase email verification is not configured on the server.',
    };
  }

  const emailRedirectTo = resolveSafeRedirectUrl(requestedOrigin);
  const { error } = await client.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: true,
      emailRedirectTo,
    },
  });

  if (error) {
    const msg = error.message || 'Unable to send verification email.';
    if (msg.toLowerCase().includes('rate limit') || error.status === 429) {
      return {
        sent: false,
        statusCode: 429,
        errorMessage:
          'Too many verification emails requested. Please wait 60 seconds (or check your inbox/Spam folder for the email already sent).',
      };
    }
    return { sent: false, statusCode: error.status || 400, errorMessage: msg };
  }

  return { sent: true };
}

export async function verifySupabaseEmailProof(params: {
  email: string;
  code?: string;
  supabaseAccessToken?: string;
  tokenHash?: string;
}): Promise<{ verified: boolean; errorMessage?: string }> {
  const client = createStatelessAuthClient();
  if (!client) {
    return { verified: false, errorMessage: 'Supabase email verification is not configured.' };
  }

  const targetEmail = params.email.trim().toLowerCase();

  // Path 1: User clicked the Supabase confirmation link in Gmail (returns #access_token=...)
  if (params.supabaseAccessToken) {
    const { data, error } = await client.auth.getUser(params.supabaseAccessToken);
    if (error || !data?.user?.email) {
      return {
        verified: false,
        errorMessage: 'Verification link expired or invalid. Please request a new confirmation email.',
      };
    }
    if (data.user.email.toLowerCase() !== targetEmail) {
      return {
        verified: false,
        errorMessage: 'The verified email does not match the email address entered.',
      };
    }
    return { verified: true };
  }

  // Path 2: Token hash from confirmation URL query parameter
  if (params.tokenHash) {
    const { data, error } = await client.auth.verifyOtp({
      token_hash: params.tokenHash,
      type: 'email',
    });
    if (error || !data?.user?.email) {
      return {
        verified: false,
        errorMessage: 'Verification link expired or invalid. Please request a new email.',
      };
    }
    if (data.user.email.toLowerCase() !== targetEmail) {
      return { verified: false, errorMessage: 'Verified email mismatch.' };
    }
    return { verified: true };
  }

  // Path 3: User entered the 6-digit (or 8-digit) OTP code from their Gmail inbox
  const token = (params.code || '').replace(/\s+/g, '');
  if (!token || token.length < 6) {
    return { verified: false, errorMessage: 'Please enter the verification code sent to your email.' };
  }

  const firstTry = await client.auth.verifyOtp({
    email: targetEmail,
    token,
    type: 'email',
  });
  if (!firstTry.error && firstTry.data?.user) {
    return { verified: true };
  }

  // Fallback for first-time signup OTP token type
  const secondTry = await client.auth.verifyOtp({
    email: targetEmail,
    token,
    type: 'signup',
  });
  if (!secondTry.error && secondTry.data?.user) {
    return { verified: true };
  }

  return {
    verified: false,
    errorMessage: 'Invalid or expired verification code. Double-check the code in your email or resend a new one.',
  };
}
