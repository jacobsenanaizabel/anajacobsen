// Options shared by the browser, server and edge Sentry SDKs.
// Without NEXT_PUBLIC_SENTRY_DSN (local, CI, forks) the SDK is off and sends nothing.

export const sentryOptions = {
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  enabled: process.env.NODE_ENV === 'production',
  // Vercel sets this to production, preview or development (with "expose system env vars")
  environment: process.env.NEXT_PUBLIC_VERCEL_ENV || process.env.NODE_ENV,
  // 10% of page loads and navigations are traced for performance; errors are always sent
  tracesSampleRate: 0.1,
  // A blog has no accounts: keep visitor data out of the events
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: { request: { allow: ['user-agent', 'referer'] }, response: false },
    httpBodies: [],
    urlQueryParams: false,
  },
}
