import crypto from 'node:crypto';

const env = process.env;
const num = (name: string, fallback: number) => {
  const v = Number(env[name]);
  return env[name] && Number.isFinite(v) && v >= 0 ? v : fallback;
};

export const production = env.NODE_ENV === 'production';

export const config = {
  port: num('PORT', 3000),
  host: env.HOST || (production ? '0.0.0.0' : '127.0.0.1'),
  databaseUrl: env.DATABASE_URL || '',
  databaseSsl: env.DATABASE_SSL !== 'off',
  dataDir: env.LOCAL_DATA_DIR || '.data/db',
  // Vercel gives the project's main address by itself.
  siteUrl: (env.SITE_URL || (env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}` : '')).replace(/\/+$/, ''),
  secret: env.APP_SECRET || '',
  trustProxy: num('TRUST_PROXY', env.VERCEL ? 1 : 0),
  maxUploadMb: num('MAX_UPLOAD_MB', env.VERCEL ? 4 : 10),
  geminiKey: env.GEMINI_API_KEY || '',
  geminiBaseUrl: (env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com').replace(/\/+$/, ''),
  chatModel: env.CHAT_MODEL || 'gemini-3.5-flash-lite',
  chatDailyLimit: num('CHAT_DAILY_LIMIT', 300),
  illustrationModel: env.ILLUSTRATION_MODEL || '',
};

export function checkConfig() {
  if (!production) {
    config.secret ||= crypto.randomBytes(32).toString('hex');
    return;
  }
  const problems: string[] = [];
  if (config.secret.length < 32) problems.push('APP_SECRET must be set to at least 32 random characters.');
  if (!/^https?:\/\//.test(config.siteUrl)) problems.push('SITE_URL must be the public address, for example https://example.com.');
  if (problems.length) throw new Error(`The server cannot start:\n- ${problems.join('\n- ')}`);
}

export const chatConfigured = () => !!config.geminiKey;
export const illustrationConfigured = () => !!config.geminiKey && !!config.illustrationModel;
