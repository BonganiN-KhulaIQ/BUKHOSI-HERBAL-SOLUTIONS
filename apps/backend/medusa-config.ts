import { loadEnv, defineConfig } from '@medusajs/framework/utils'
import { payfastConfig } from './src/lib/payfast-config'

loadEnv(process.env.NODE_ENV || 'development', process.cwd())

/**
 * Production safety checks. The backend refuses to start in production with
 * missing/placeholder secrets or CORS origins that are not ours.
 */
const PLACEHOLDER_SECRETS = new Set(['', 'supersecret', 'secret', 'changeme'])

function assertProductionConfig() {
  if (process.env.NODE_ENV !== 'production') return
  const problems: string[] = []
  if (process.env.PAYFAST_MERCHANT_ID) {
    if ((process.env.PAYFAST_RECORD_SECRET ?? '').length < 32) problems.push('PAYFAST_RECORD_SECRET must be set (32+ characters, not the JWT secret)')
    if (process.env.PAYFAST_SANDBOX_VALIDATE_URL) problems.push('PAYFAST_SANDBOX_VALIDATE_URL must not be set in production')
  }

  for (const key of ['JWT_SECRET', 'COOKIE_SECRET'] as const) {
    const value = (process.env[key] ?? '').trim()
    if (PLACEHOLDER_SECRETS.has(value.toLowerCase()) || value.length < 32) {
      problems.push(`${key} is missing, a placeholder, or shorter than 32 characters`)
    }
  }
  if (process.env.PAYFAST_MODE === 'live' && process.env.PAYFAST_LIVE_APPROVED !== 'yes') {
    problems.push('PAYFAST_MODE=live requires PAYFAST_LIVE_APPROVED=yes (set only after written owner approval)')
  }
  if (process.env.PAYFAST_MODE === 'live' && !process.env.PAYFAST_PASSPHRASE) {
    problems.push('PAYFAST_PASSPHRASE is required in live mode')
  }
  if (!process.env.SENDGRID_API_KEY || !process.env.EMAIL_FROM) problems.push('SENDGRID_API_KEY and EMAIL_FROM are required in production (order emails)')
  if (!process.env.OWNER_NOTIFY_EMAIL) problems.push('OWNER_NOTIFY_EMAIL is required in production (new order alerts)')
  if (!process.env.DATABASE_URL) problems.push('DATABASE_URL is not set')
  if (!process.env.REDIS_URL) problems.push('REDIS_URL is not set (required in production)')
  for (const key of ['STORE_CORS', 'ADMIN_CORS', 'AUTH_CORS'] as const) {
    const value = process.env[key] ?? ''
    if (!value) problems.push(`${key} is not set`)
    if (/localhost|docs\.medusajs\.com/.test(value)) {
      problems.push(`${key} contains localhost or docs.medusajs.com`)
    }
  }

  if (problems.length) {
    throw new Error(
      `Refusing to start in production:\n - ${problems.join('\n - ')}`
    )
  }
}

assertProductionConfig()

// PayFast payment provider: registered only when credentials are configured.
const payfast = payfastConfig()

// Production infrastructure on Redis: events, cache, and locking (the PayFast ITN
// lock needs this when more than one process runs).
const redisUrl = process.env.REDIS_URL
const useRedis = process.env.NODE_ENV === 'production' && !!redisUrl
const redisModules = useRedis
  ? [
      { key: 'eventBus', resolve: '@medusajs/medusa/event-bus-redis', options: { redisUrl } },
      { key: 'cache', resolve: '@medusajs/medusa/cache-redis', options: { redisUrl } },
      {
        resolve: '@medusajs/medusa/locking',
        options: {
          providers: [
            { resolve: '@medusajs/medusa/locking-redis', id: 'locking-redis', is_default: true, options: { redisUrl } },
          ],
        },
      },
    ]
  : []

module.exports = defineConfig({
  projectConfig: {
    databaseUrl: process.env.DATABASE_URL,
    http: {
      storeCors: process.env.STORE_CORS!,
      adminCors: process.env.ADMIN_CORS!,
      authCors: process.env.AUTH_CORS!,
      jwtSecret: process.env.JWT_SECRET,
      cookieSecret: process.env.COOKIE_SECRET,
    },
    // "server" = API + admin, "worker" = jobs and subscribers, unset = both (dev).
    workerMode: (process.env.MEDUSA_WORKER_MODE as 'shared' | 'worker' | 'server') || 'shared',
    redisUrl: useRedis ? redisUrl : undefined,
  },
  admin: {
    disable: process.env.DISABLE_MEDUSA_ADMIN === 'true',
    backendUrl: process.env.BACKEND_PUBLIC_URL,
  },
  modules: [
    ...redisModules,
    // Emails: SendGrid when configured, otherwise the local provider just logs them.
    {
      resolve: '@medusajs/medusa/notification',
      options: {
        providers: process.env.SENDGRID_API_KEY && process.env.EMAIL_FROM
          ? [{ resolve: '@medusajs/medusa/notification-sendgrid', id: 'sendgrid', options: { channels: ['email'], api_key: process.env.SENDGRID_API_KEY, from: process.env.EMAIL_FROM } }]
          : [{ resolve: '@medusajs/medusa/notification-local', id: 'local', options: { name: 'Local email log', channels: ['email'] } }],
      },
    },
    ...(payfast
      ? [
          {
            resolve: '@medusajs/medusa/payment',
            options: {
              providers: [
                { resolve: './src/modules/payfast', id: 'payfast', options: payfast },
              ],
            },
          },
        ]
      : []),
  ],
})
