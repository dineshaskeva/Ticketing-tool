import { useMemo, useState, useSyncExternalStore } from 'react'
import { StyleProvider } from '@ant-design/cssinjs'
import { ConfigProvider } from 'antd'
import { getAntdTheme, isDarkSaved, isPageDark, ThemeContext, watchPageTheme } from '@/theme/theme.js'

/** Makes the light / dark choice and the Ant Design theme available to the whole app. */
export function ThemeProvider({ children }) {
  const [darkMode, setDarkMode] = useState(isDarkSaved)
  const pageDark = useSyncExternalStore(watchPageTheme, isPageDark)
  const antdTheme = useMemo(() => getAntdTheme(pageDark), [pageDark])
  const value = useMemo(() => ({ darkMode, setDarkMode }), [darkMode])

  return (
    <ThemeContext.Provider value={value}>
      {/* layer: Ant Design styles go in the "antd" CSS layer, so global.css classes win */}
      <StyleProvider layer>
        <ConfigProvider theme={antdTheme}>{children}</ConfigProvider>
      </StyleProvider>
    </ThemeContext.Provider>
  )
}
