import { getDateLocale } from '@/lib/i18n'

const formatDate = (date, locale) => {
  const options = {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }
  return new Date(date).toLocaleDateString(getDateLocale(locale), options)
}

export default formatDate
