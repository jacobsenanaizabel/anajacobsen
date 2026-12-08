// Next's default error page, plus reporting the error to Sentry.
import * as Sentry from '@sentry/nextjs'
import NextError from 'next/error'

const CustomErrorComponent = (props) => <NextError statusCode={props.statusCode} />

CustomErrorComponent.getInitialProps = async (contextData) => {
  await Sentry.captureUnderscoreErrorException(contextData)
  return NextError.getInitialProps(contextData)
}

export default CustomErrorComponent
