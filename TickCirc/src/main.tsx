import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router'
import './index.css'
import App from './App.tsx'
import { DemoStoreProvider } from './store'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <DemoStoreProvider>
        <App />
      </DemoStoreProvider>
    </HashRouter>
  </StrictMode>,
)

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('./sw.js').then((registration) => registration.update())
  })
}
