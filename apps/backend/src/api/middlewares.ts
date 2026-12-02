import { configureStoreSearch, defineMiddlewares } from '@medusajs/framework/http'
import { authRateLimit, enforcePasswordRules } from '../lib/auth-guard'

// The product index declares filterable `status` and `sales_channel_ids`, so
// the route narrows it to published products in the key's sales channels.
export default defineMiddlewares({
  routes: [
    // Slow down password guessing (login, sign-up, password reset).
    { method: ['POST'], matcher: '/auth/*', middlewares: [authRateLimit] },
    // Minimum password strength on sign-up and password change/reset.
    { method: ['POST'], matcher: '/auth/*/emailpass/register', middlewares: [enforcePasswordRules] },
    { method: ['POST'], matcher: '/auth/*/emailpass/update', middlewares: [enforcePasswordRules] },
    {
      method: ['POST'],
      matcher: '/hooks/payfast',
      bodyParser: { preserveRawBody: true },
    },
    {
      method: ['POST'],
      matcher: '/store/search',
      middlewares: [
        configureStoreSearch({
          allowed_indexes: {
            product: true,
          },
        }),
      ],
    },
  ],
})
