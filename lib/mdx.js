import { bundleMDX } from 'mdx-bundler'
import fs from 'fs'
import matter from 'gray-matter'
import path from 'path'
import readingTime from 'reading-time'
import { visit } from 'unist-util-visit'
import getAllFilesRecursively from './utils/files'
// Remark packages
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import remarkExtractFrontmatter from './remark-extract-frontmatter'
import remarkCodeTitles from './remark-code-title'
import remarkTocHeadings from './remark-toc-headings'
import remarkImgToJsx from './remark-img-to-jsx'
// Rehype packages
import rehypeSlug from 'rehype-slug'
import rehypeAutolinkHeadings from 'rehype-autolink-headings'
import rehypeKatex from 'rehype-katex'
import rehypeCitation from 'rehype-citation'
import rehypePrismPlus from 'rehype-prism-plus'
import rehypePresetMinify from 'rehype-preset-minify'

const root = process.cwd()

// Translations are named `slug.<locale>.md(x)` and are never posts on their own
export const isTranslationFile = (file) => /\.(en|es|pt|it)\.mdx?$/.test(file)

export function getFiles(type) {
  const prefixPaths = path.join(root, 'data', type)
  const files = getAllFilesRecursively(prefixPaths)
  // Only want to return blog/path and ignore root, replace is needed to work on Windows
  return files
    .map((file) => file.slice(prefixPaths.length + 1).replace(/\\/g, '/'))
    .filter((file) => !isTranslationFile(file))
}

// Picks `slug.<locale>.md(x)` when it exists, otherwise the English file
function resolveFile(type, slug, locale) {
  const base = path.join(root, 'data', type, `${slug}`)
  const suffixes =
    locale && locale !== 'en' ? [`.${locale}.mdx`, `.${locale}.md`, '.mdx', '.md'] : ['.mdx', '.md']
  const suffix = suffixes.find((s) => fs.existsSync(base + s)) || '.md'
  return { filePath: base + suffix, fileName: `${slug}${suffix}` }
}

export function formatSlug(slug) {
  return slug.replace(/\.(mdx|md)/, '')
}

export function dateSortDesc(a, b) {
  if (a > b) return -1
  if (a < b) return 1
  return 0
}

export async function getFileBySlug(type, slug, locale) {
  const { filePath, fileName } = resolveFile(type, slug, locale)
  // Posts are only read at build time (all pages are SSG), so skip output tracing
  const source = fs.readFileSync(/*turbopackIgnore: true*/ filePath, 'utf8')
  const isFallback = Boolean(locale) && locale !== 'en' && !isTranslationFile(fileName)

  let toc = []

  const { code, frontmatter } = await bundleMDX({
    source,
    // mdx imports can be automatically source from the components directory
    cwd: path.join(root, 'components'),
    mdxOptions(options, frontmatter) {
      // this is the recommended way to add custom remark/rehype plugins:
      // The syntax might look weird, but it protects you in case we add/remove
      // plugins in the future.
      options.remarkPlugins = [
        ...(options.remarkPlugins ?? []),
        remarkExtractFrontmatter,
        [remarkTocHeadings, { exportRef: toc }],
        remarkGfm,
        remarkCodeTitles,
        remarkMath,
        remarkImgToJsx,
      ]
      options.rehypePlugins = [
        ...(options.rehypePlugins ?? []),
        rehypeSlug,
        rehypeAutolinkHeadings,
        rehypeKatex,
        [rehypeCitation, { path: path.join(root, 'data') }],
        [rehypePrismPlus, { ignoreMissing: true }],
        rehypePresetMinify,
      ]
      return options
    },
    esbuildOptions: (options) => {
      options.loader = {
        ...options.loader,
        '.js': 'jsx',
      }
      return options
    },
  })

  return {
    mdxSource: code,
    toc,
    frontMatter: {
      readingTime: readingTime(code),
      slug: slug || null,
      fileName,
      isFallback,
      ...frontmatter,
      date: frontmatter.date ? new Date(frontmatter.date).toISOString() : null,
    },
  }
}

export async function getAllFilesFrontMatter(folder, locale) {
  const prefixPaths = path.join(root, 'data', folder)

  const files = getAllFilesRecursively(prefixPaths)

  const allFrontMatter = []

  files.forEach((file) => {
    // Replace is needed to work on Windows
    const fileName = file.slice(prefixPaths.length + 1).replace(/\\/g, '/')
    // Remove Unexpected File
    if (path.extname(fileName) !== '.md' && path.extname(fileName) !== '.mdx') {
      return
    }
    if (isTranslationFile(fileName)) return
    const slug = formatSlug(fileName)
    const { filePath } = resolveFile(folder, slug, locale)
    const source = fs.readFileSync(/*turbopackIgnore: true*/ filePath, 'utf8')
    const { data: frontmatter, content } = matter(source)
    if (frontmatter.draft !== true) {
      allFrontMatter.push({
        ...frontmatter,
        slug,
        // Whole minutes, at least 1, for the cards ("4 min read")
        readingMinutes: Math.max(1, Math.round(readingTime(content).minutes)),
        date: frontmatter.date ? new Date(frontmatter.date).toISOString() : null,
      })
    }
  })

  return allFrontMatter.sort((a, b) => dateSortDesc(a.date, b.date))
}
