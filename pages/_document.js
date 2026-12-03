import fs from 'fs'
import path from 'path'
import Document, { Html, Head, Main, NextScript } from 'next/document'

// Inlines the global stylesheet (Tailwind, ~14 KB gzipped) into <head> in production,
// so the first paint does not wait for a render-blocking CSS request. Page-level CSS
// (e.g. KaTeX on posts) keeps Next's <link>, because the client router manages it.
// Dark mode is set by a class on <html> after load, which is why this inlines the
// whole file rather than "critical" CSS picked from the static HTML.
class InlineCssHead extends Head {
  getCssLinks(files) {
    if (process.env.NODE_ENV !== 'production') return super.getCssLinks(files)
    const { assetPrefix } = this.context
    const shared = new Set(files.sharedFiles)
    const inlined = files.allFiles.filter((f) => f.endsWith('.css') && shared.has(f))
    const styles = inlined.map((file) => {
      const css = fs
        .readFileSync(path.join(process.cwd(), '.next', file), 'utf8')
        // relative to /_next/static/chunks/, which an inline <style> is not
        .replace(/url\(\.\.\/media\//g, `url(${assetPrefix}/_next/static/media/`)
      return <style key={file} data-inline-css={file} dangerouslySetInnerHTML={{ __html: css }} />
    })
    const rest = super.getCssLinks({
      ...files,
      allFiles: files.allFiles.filter((f) => !inlined.includes(f)),
    })
    return [...styles, ...(rest || [])]
  }
}

class MyDocument extends Document {
  render() {
    return (
      <Html className="scroll-smooth">
        <InlineCssHead>
          <link rel="apple-touch-icon" sizes="76x76" href="/static/favicons/apple-touch-icon.png" />
          <link
            rel="icon"
            type="image/png"
            sizes="32x32"
            href="/static/favicons/favicon-32x32.png"
          />
          <link
            rel="icon"
            type="image/png"
            sizes="16x16"
            href="/static/favicons/favicon-16x16.png"
          />
          <link rel="manifest" href="/static/favicons/site.webmanifest" />
          <link rel="mask-icon" href="/static/favicons/safari-pinned-tab.svg" color="#5bbad5" />
          <meta name="msapplication-TileColor" content="#000000" />
          <meta name="theme-color" media="(prefers-color-scheme: light)" content="#fff" />
          <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#000" />
          <link rel="alternate" type="application/rss+xml" href="/feed.xml" />
        </InlineCssHead>
        <body className="light-theme-2 overflow-x-clip text-black antialiased dark:bg-gray-900 dark:text-white">
          <Main />
          <NextScript />
        </body>
      </Html>
    )
  }
}

export default MyDocument
