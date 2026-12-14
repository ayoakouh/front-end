import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import { LanguageProvider } from './i18n-provider'
import { ThemeProvider } from './theme-provider'
import {bootstrapAuth} from './api/api'

// Fire the session restore, but do not block the first paint on it: a slow or
// stalled /auth/refresh used to freeze the app on a blank screen.
void bootstrapAuth()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <LanguageProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </LanguageProvider>
    </ThemeProvider>
  </StrictMode>,
)
