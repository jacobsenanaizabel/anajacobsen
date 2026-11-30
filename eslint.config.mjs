import nextCoreWebVitals from 'eslint-config-next/core-web-vitals'
import prettierRecommended from 'eslint-plugin-prettier/recommended'
import jsxA11y from 'eslint-plugin-jsx-a11y'
import js from '@eslint/js'
import globals from 'globals'

export default [
  { ignores: ['.next/**', 'node_modules/**', 'public/**', 'out/**'] },
  js.configs.recommended,
  ...nextCoreWebVitals,
  prettierRecommended,
  {
    // jsx-a11y plugin is registered by eslint-config-next; enable all recommended rules as errors
    rules: {
      ...Object.fromEntries(
        Object.keys(jsxA11y.flatConfigs.recommended.rules).map((rule) => [rule, 'error'])
      ),
      // Deprecated / false positives: the email input is labelled via htmlFor + id
      'jsx-a11y/label-has-for': 'off',
      'jsx-a11y/control-has-associated-label': 'off',
      // Link wrappers receive their content through props
      'jsx-a11y/anchor-has-content': 'off',
    },
  },
  {
    languageOptions: {
      globals: { ...globals.browser, ...globals.node, ...globals.amd },
    },
    rules: {
      'prettier/prettier': 'error',
      'react/react-in-jsx-scope': 'off',
      'react/prop-types': 0,
      'no-unused-vars': 0,
      'react/no-unescaped-entities': 0,
      // New React Compiler rules in eslint-plugin-react-hooks v7; existing code predates them
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/static-components': 'warn',
    },
  },
]
