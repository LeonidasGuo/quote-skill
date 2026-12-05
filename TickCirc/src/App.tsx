import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import HomePage from './pages/Home'
import './App.css'
import './advanced.css'

const CChatPage = lazy(() => import('./pages/CChat'))
const CScanPage = lazy(() => import('./pages/CScan'))
const CQuotePage = lazy(() => import('./pages/CQuote'))
const CDecisionPage = lazy(() => import('./pages/CDecision'))
const COrderPage = lazy(() => import('./pages/COrder'))
const BWorkspacePage = lazy(() => import('./pages/BWorkspace'))
const BIntakePage = lazy(() => import('./pages/BIntake'))
const BResultPage = lazy(() => import('./pages/BResult'))
const BMarketPage = lazy(() => import('./pages/BMarket'))
const PlaybookPage = lazy(() => import('./pages/Playbook'))

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [pathname])
  return null
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<div className="route-loading" role="status"><span />正在载入演示工作台</div>}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/c/chat" element={<CChatPage />} />
        <Route path="/c/scan" element={<CScanPage />} />
        <Route path="/c/quote" element={<CQuotePage />} />
        <Route path="/c/decision" element={<CDecisionPage />} />
        <Route path="/c/order" element={<COrderPage />} />
        <Route path="/c/workspace" element={<Navigate to="/c/chat" replace />} />
        <Route path="/b/workspace" element={<BWorkspacePage />} />
        <Route path="/b/intake" element={<BIntakePage />} />
        <Route path="/b/result" element={<BResultPage />} />
        <Route path="/b/market" element={<BMarketPage />} />
        <Route path="/playbook" element={<PlaybookPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </Suspense>
    </>
  )
}
