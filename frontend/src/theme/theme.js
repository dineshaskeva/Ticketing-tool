import { createContext, useContext } from 'react'
import { theme as antdTheme } from 'antd'
import { safeReadText, safeWriteText, THEME_KEY } from '@/store/storageService'

/* Light / dark mode helpers. The colours themselves live in src/global.css
   (:root for light, html.dark for dark). Ant Design reads the same colours. */

export const ThemeContext = createContext(null)

export const useTheme = () => useContext(ThemeContext)

export const isDarkSaved = () => safeReadText(THEME_KEY) === 'dark'

/** Switch the page to light or dark and remember the choice. */
export function applyTheme(darkMode) {
  document.documentElement.classList.toggle('dark', darkMode)
  safeWriteText(THEME_KEY, darkMode ? 'dark' : 'light')
}

/** Is the page showing dark colours right now? (The login page never does.) */
export const isPageDark = () => document.documentElement.classList.contains('dark')

/** Run `onChange` whenever the page switches between light and dark. */
export function watchPageTheme(onChange) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  return () => observer.disconnect()
}

/** Build the Ant Design theme from the colours in global.css. */
export function getAntdTheme(dark) {
  const styles = getComputedStyle(document.documentElement)
  const color = (name) => styles.getPropertyValue(name).trim()
  const field = { controlHeight: 40, controlHeightSM: 36, borderRadius: 12, borderRadiusSM: 12, fontSizeSM: 12 }

  return {
    algorithm: dark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
    token: {
      colorPrimary: color('--primary'),
      colorLink: color('--primary'),
      colorError: color('--danger-600'),
      colorSuccess: color('--success'),
      colorWarning: color('--warning'),
      colorInfo: color('--info'),
      colorBgContainer: color('--surface'),
      colorBgElevated: color('--surface'),
      colorText: color('--text-strong'),
      colorTextSecondary: color('--text-secondary'),
      colorTextDescription: color('--text-muted'),
      colorBorder: color('--border'),
      colorBorderSecondary: color('--border-light'),
      fontFamily: 'inherit',
      fontSize: 14,
      borderRadius: 8,
      borderRadiusLG: 12,
      controlHeight: 36,
      controlHeightSM: 32,
      controlHeightLG: 44,
    },
    components: {
      Button: { fontWeight: 500, contentFontSizeSM: 12, primaryShadow: 'none', dangerShadow: 'none' },
      Input: field,
      Select: { ...field, optionSelectedBg: color('--surface-subtle') },
      DatePicker: field,
      Form: { itemMarginBottom: 0, verticalLabelPadding: '0 0 6px', labelColor: color('--text-body') },
      Table: {
        headerBg: color('--table-head'),
        headerColor: color('--white'),
        headerSplitColor: 'transparent',
        headerBorderRadius: 0,
        rowHoverBg: color('--surface-muted'),
        borderColor: color('--border-light'),
      },
      Tabs: { horizontalMargin: '0', titleFontSize: 14 },
    },
  }
}
