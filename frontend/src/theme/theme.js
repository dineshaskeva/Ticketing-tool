import { createContext, useContext } from 'react'

/* Light / dark mode helpers. The colours themselves live in src/global.css
   (:root for light, html.dark for dark). */

const STORAGE_KEY = 'askeva-theme'

export const ThemeContext = createContext(null)

export const useTheme = () => useContext(ThemeContext)

export function isDarkSaved() {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'dark'
  } catch {
    return false
  }
}

/** Switch the page to light or dark and remember the choice. */
export function applyTheme(darkMode) {
  document.documentElement.classList.toggle('dark', darkMode)
  try {
    localStorage.setItem(STORAGE_KEY, darkMode ? 'dark' : 'light')
  } catch {
    // ignore storage error
  }
}
