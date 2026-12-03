// Math styles only where MDX is rendered, so other pages do not block on them.
import 'katex/dist/katex.css'
import { useMemo } from 'react'
import { getMDXComponent } from 'mdx-bundler/client'
import Image from '@/components/atoms/Image'
import CustomLink from '@/components/atoms/Link'
import TOCInline from '@/components/molecules/TOCInline'
import Pre from '@/components/molecules/Pre'
import AuthorLayout from '@/components/templates/AuthorLayout'
import ListLayout from '@/components/templates/ListLayout'
import PostLayout from '@/components/templates/PostLayout'
import PostSimple from '@/components/templates/PostSimple'

const layouts = { AuthorLayout, ListLayout, PostLayout, PostSimple }

export const MDXComponents = {
  Image,
  TOCInline,
  a: CustomLink,
  pre: Pre,
  wrapper: ({ components, layout, ...rest }) => {
    const Layout = layouts[layout]
    return <Layout {...rest} />
  },
}

export const MDXLayoutRenderer = ({ layout, mdxSource, ...rest }) => {
  const MDXLayout = useMemo(() => getMDXComponent(mdxSource), [mdxSource])

  return <MDXLayout layout={layout} components={MDXComponents} {...rest} />
}
