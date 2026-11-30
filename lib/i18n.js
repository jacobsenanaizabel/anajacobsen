import { useRouter } from 'next/router'
import en from '@/data/locales/en.json'
import es from '@/data/locales/es.json'
import pt from '@/data/locales/pt.json'
import it from '@/data/locales/it.json'

const dictionaries = { en, es, pt, it }

export const dateLocales = { en: 'en-US', es: 'es-ES', pt: 'pt-BR', it: 'it-IT' }

export const languages = [
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Español' },
  { code: 'pt', name: 'Português' },
  { code: 'it', name: 'Italiano' },
]

export const getDateLocale = (locale) => dateLocales[locale] || dateLocales.en

export const translate = (locale, key, vars) => {
  let value = dictionaries[locale]?.[key]
  if (value === undefined) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn(`[i18n] Missing "${key}" for locale "${locale}"`)
    }
    value = en[key] ?? key
  }
  if (vars) {
    Object.keys(vars).forEach((name) => {
      value = value.split(`{${name}}`).join(vars[name])
    })
  }
  return value
}

export function useTranslation() {
  const { locale = 'en' } = useRouter()
  return { locale, t: (key, vars) => translate(locale, key, vars) }
}
