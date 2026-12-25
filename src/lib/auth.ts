import crypto from 'node:crypto';
import { betterAuth } from 'better-auth';
import { magicLink } from 'better-auth/plugins';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { getDb, isDbConfigured } from '@/db';
import * as schema from '@/db/schema';

const fallbackSecret = crypto.createHash('sha256').update(process.cwd() + ':dev-auth').digest('hex');

function resolveBaseUrl(): string {
  if (process.env.BETTER_AUTH_URL) return process.env.BETTER_AUTH_URL;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return 'http://localhost:3000';
}

function resolveTrustedOrigins(baseURL: string): (request?: Request) => string[] {
  const staticOrigins = Array.from(
    new Set(
      [
        baseURL,
        'http://localhost:3000',
        'http://127.0.0.1:3000',
        process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '',
        process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '',
        ...(process.env.TRUSTED_ORIGINS ?? '').split(',')
      ]
        .map((s) => s.trim())
        .filter(Boolean)
    )
  );
  return (request?: Request) => {
    const reqOrigin = request?.headers.get('origin')?.trim() ?? '';
    if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(reqOrigin)) {
      return [...staticOrigins, reqOrigin];
    }
    return staticOrigins;
  };
}

export function createAuth() {
  const baseURL = resolveBaseUrl();
  return betterAuth({
    secret: process.env.BETTER_AUTH_SECRET || fallbackSecret,
    baseURL,
    trustedOrigins: resolveTrustedOrigins(baseURL),
    session: {
      cookieCache: {
        enabled: true,
        maxAge: 60 * 60 * 24
      }
    },
    database: isDbConfigured() ? drizzleAdapter(getDb(), { provider: 'pg', schema }) : undefined,
    emailAndPassword: { enabled: true },
    plugins: [
      magicLink({
        sendMagicLink: async ({ email, url }) => {
          const apiKey = process.env.RESEND_API_KEY;
          if (!apiKey) {
            console.log('[okship dev magic-link]', email, url);
            return;
          }
          const res = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              authorization: `Bearer ${apiKey}`,
              'content-type': 'application/json'
            },
            body: JSON.stringify({
              from: process.env.EMAIL_FROM ?? 'ShipPulse AI <hello@okship-showcase.vercel.app>',
              to: [email],
              subject: 'Your ShipPulse AI magic sign-in link',
              html: `<p>Click to sign in to <strong>ShipPulse AI</strong>:</p><p><a href="${url}">${url}</a></p>`
            })
          });
          if (!res.ok) {
            console.error('[okship magic-link resend error]', res.status);
          }
        }
      })
    ],
    socialProviders: {
      ...(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET
        ? {
            github: {
              clientId: process.env.GITHUB_CLIENT_ID,
              clientSecret: process.env.GITHUB_CLIENT_SECRET
            }
          }
        : {}),
      ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
        ? {
            google: {
              clientId: process.env.GOOGLE_CLIENT_ID,
              clientSecret: process.env.GOOGLE_CLIENT_SECRET
            }
          }
        : {})
    }
  });
}

let _auth: ReturnType<typeof createAuth> | null = null;
export function getAuth() {
  if (!_auth) _auth = createAuth();
  return _auth;
}
