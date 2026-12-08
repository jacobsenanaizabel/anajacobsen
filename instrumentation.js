// Sentry on the server (Node and edge): errors while rendering pages that are not static,
// such as the 404 and 500 pages.
import * as Sentry from '@sentry/nextjs'

export async function register() {
  const { sentryOptions } = await import('./lib/sentry')
  Sentry.init(sentryOptions)
}

export const onRequestError = Sentry.captureRequestError
