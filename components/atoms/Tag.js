import Link from 'next/link'
import kebabCase from '@/lib/utils/kebabCase'

const Tag = ({ text }) => {
  return (
    <Link
      href={`/tags/${kebabCase(text)}`}
      className="mr-3 text-sm font-medium text-rose-900 uppercase hover:text-rose-600 dark:text-rose-400 dark:hover:text-rose-300"
    >
      {text.split(' ').join('-')}
    </Link>
  )
}

export default Tag
