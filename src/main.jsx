import './domGuard' // brauzer tarjimoni yoqilganda oq ekran bo'lmasligi uchun — birinchi yuklanadi
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { AuthProvider } from './auth'
import ErrorBoundary from './components/ErrorBoundary'
import { I18nProvider, useLang } from './i18n'
import './styles.css'

// Til almashganda butun daraxt qayta chiziladi (sahifa qayta yuklanmaydi)
function Root() {
  useLang()
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  )
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <I18nProvider>
      <Root />
    </I18nProvider>
  </StrictMode>,
)
