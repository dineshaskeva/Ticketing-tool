import { useState } from 'react'
import { isDarkSaved, ThemeContext } from '@/theme/theme.js'

/** Makes the light / dark choice available to the whole app. */
export function ThemeProvider({ children }) {
  const [darkMode, setDarkMode] = useState(isDarkSaved)
  return <ThemeContext.Provider value={{ darkMode, setDarkMode }}>{children}</ThemeContext.Provider>
}
