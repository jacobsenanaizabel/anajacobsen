// Sentry in the browser: JavaScript errors and a sample of page load performance.
import * as Sentry from '@sentry/nextjs'
import { sentryOptions } from './lib/sentry'

Sentry.init(sentryOptions)

// Traces client-side navigations between pages
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart
