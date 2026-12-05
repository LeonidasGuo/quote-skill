import { useState } from 'react'
import { Check, CreditCard, RefreshCw, TrendingUp } from 'lucide-react'
import { useDemoStore } from '../store'
import { Toast, useAutoDismissToast } from './Common'

export default function BillingCard({ compact = false }: { compact?: boolean }) {
  const { billing, renewMembership, deals, bValuation } = useDemoStore()
  const [toast, setToast] = useState('')
  useAutoDismissToast(setToast, toast)

  const remaining = Math.max(0, billing.monthlyQuota - billing.usedQuotes)
  const overageCount = Math.max(0, billing.usedQuotes - billing.monthlyQuota)
  const overageFee = overageCount * billing.overageUnitPrice
  const progress = Math.min(100, (billing.usedQuotes / billing.monthlyQuota) * 100)
  const lockedProfit = deals.reduce((sum, deal) => sum + deal.profit, 0)
  const referenceProfit = deals.length ? Math.round(lockedProfit / deals.length) : bValuation.profit
  const breakEvenDeals = Math.max(1, Math.ceil(billing.monthlyPrice / Math.max(1, referenceProfit)))
  const coverRate = (lockedProfit / billing.monthlyPrice).toFixed(1)

  function renew() {
    renewMembership()
    setToast('演示续费完成：报价额度已重置，未发起真实支付')
  }

  return (
    <section className={`billing-card ${compact ? 'is-compact' : ''}`} aria-label="门店会员报价额度">
      <div className="billing-card-head">
        <div><CreditCard size={18} /><span><strong>{billing.plan}</strong><small>¥{billing.monthlyPrice} / 月 · 含 {billing.monthlyQuota} 次报价</small></span></div>
        <span className="billing-paid"><Check size={13} /> 演示会员</span>
      </div>
      <div className="billing-usage-row"><span>本月已用 <strong>{billing.usedQuotes}</strong> / {billing.monthlyQuota} 次</span><span>{remaining > 0 ? `剩余 ${remaining} 次` : '已进入按次计费'}</span></div>
      <div className="billing-track" aria-label={`本月报价额度已使用 ${progress.toFixed(0)}%`}><span style={{ width: `${progress}%` }} /></div>
      <div className="billing-fee-row">
        <span>超额 ¥{billing.overageUnitPrice.toFixed(1)} / 次</span>
        <strong>{overageCount ? `已超 ${overageCount} 次 · 演示费用 ¥${overageFee.toFixed(1)}` : remaining ? '当前仍在会员额度内' : '下一次起按次计费'}</strong>
      </div>
      {!compact && <p>新订单确认时计 1 次；同一订单调整扣减规则不重复计次，不提供无限次免费使用。</p>}
      <details className="billing-roi">
        <summary><TrendingUp size={15} /><span>续费决策 · 约 {breakEvenDeals} 单覆盖月费</span></summary>
        <div><strong>{deals.length ? `本会话已确认 ${deals.length} 单 · 锁定演示毛利 ¥${lockedProfit}` : `按当前单预计毛利 ¥${referenceProfit} 测算`}</strong><span>{deals.length ? `已锁定毛利约为 ¥${billing.monthlyPrice} 月费的 ${coverRate} 倍；仍属于演示成交，不代表真实结算。` : `¥${billing.monthlyPrice} ÷ ¥${referenceProfit} ≈ ${breakEvenDeals} 单。尚未成交时不把预计毛利算作收益。`}</span></div>
      </details>
      <button type="button" className="button button-dark-ghost button-full" onClick={renew} disabled={billing.usedQuotes === 0}>
        <RefreshCw size={16} /> {billing.usedQuotes === 0 ? '演示额度已重置' : '演示续费 · 重置额度'}
      </button>
      <small className="billing-boundary">仅演示额度与费用反馈，不发生真实扣款，刷新页面恢复默认。</small>
      {toast && <Toast message={toast} tone="info" />}
    </section>
  )
}
