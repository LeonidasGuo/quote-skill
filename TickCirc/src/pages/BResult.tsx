import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clipboard,
  Copy,
  Database,
  Download,
  FileClock,
  Handshake,
  Layers3,
  LoaderCircle,
  PlugZap,
  RotateCcw,
  SearchCheck,
  Settings2,
  ShieldCheck,
  Store,
  TrendingUp,
  TriangleAlert,
} from 'lucide-react'
import BillingCard from '../components/BillingCard'
import { RoleHeader, Toast, useAutoDismissToast } from '../components/Common'
import {
  calculateBQuote,
  formatMoney,
  getBQuoteScript,
  getStandardBDeductions,
  type PricingDeductions,
  type WarrantyStatus,
} from '../lib/pricing'
import { useDemoStore } from '../store'
import { copyText, downloadText } from '../lib/actions'
import { buildBQuoteReceipt, getBResearch, getBSellerPriceAlert } from '../lib/intelligence'

const deductionMeta: Array<{ key: keyof PricingDeductions; label: string; standard: string }> = [
  { key: 'grade', label: '整体成色', standard: '96新 ¥0 · 91新 ¥120 · 82新 ¥300' },
  { key: 'appearance', label: '外观磨损', standard: '无划痕 ¥0 · 轻微痕迹 ¥40 · 明显磕碰 ¥100' },
  { key: 'functionStatus', label: '功能状态', standard: '正常 ¥0 · 续航衰减 ¥110 · 显示异常 ¥400' },
  { key: 'accessories', label: '配件情况', standard: '全套 ¥0 · 单机+充电器 ¥60 · 仅单机 ¥140' },
  { key: 'warranty', label: '保修状态', standard: '在保6个月以上 ¥0 · 不足6个月 ¥30 · 已过保 ¥60' },
]
const warranties: WarrantyStatus[] = ['在保6个月以上', '在保不足6个月', '已过保']

function SellerPriceAlertCard({ quote }: { quote: ReturnType<typeof calculateBQuote> }) {
  const alert = getBSellerPriceAlert(quote)
  return (
    <div className="b-risk-card" style={{ borderColor: 'oklch(0.45 0.07 210)' }}>
      <div className="b-risk-header" style={{ color: 'var(--cyan-400)' }}>
        <TrendingUp size={20} />
        <strong>卖家价格选择提醒</strong>
      </div>
      <ul className="b-risk-list">
        <li style={{ borderLeftColor: 'var(--cyan-400)' }}>
          <strong>当前门店建议收购价</strong>
          <span>¥{formatMoney(alert.suggestedPrice)}</span>
        </li>
        <li style={{ borderLeftColor: 'var(--cyan-400)' }}>
          <strong>同机况 C 端最高虚构参考价</strong>
          <span>¥{formatMoney(alert.referencePrice)}</span>
        </li>
        <li style={{ borderLeftColor: 'var(--cyan-400)' }}>
          <strong>当前目标毛利下的安全收货上限</strong>
          <span>¥{formatMoney(alert.safeCap)}（再高于此价即无法保留目标毛利）</span>
        </li>
      </ul>
      {alert.competitionWarning && (
        <p style={{ marginTop: 10, paddingLeft: 10, borderLeft: '2px solid var(--amber-400)', color: 'var(--amber-400)', fontSize: 12, lineHeight: 1.75 }}>
          卖家可能有其他价格选择，当前门店报价竞争力不足，请复核行情与收货空间。
        </p>
      )}
      {alert.inversionWarning && (
        <p style={{ marginTop: 10, paddingLeft: 10, borderLeft: '2px solid oklch(0.7 0.18 28)', color: 'oklch(0.7 0.18 28)', fontSize: 12, fontWeight: 700, lineHeight: 1.75 }}>
          价格倒挂，不建议盲目加价
        </p>
      )}
      <div className="b-risk-context">
        <span>{alert.note}</span>
      </div>
    </div>
  )
}

export default function BResultPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { bValuation: quote, setBValuation, bIntakeRecord, recordBDeal, deals, resetDemo } = useDemoStore()
  const currentDealId = bIntakeRecord?.intakeId ?? 'DEMO-1206'
  const currentDeal = deals.find((deal) => deal.dealId === currentDealId)
  const research = getBResearch(quote)
  const [draft, setDraft] = useState<PricingDeductions>({ ...quote.deductions })
  const [warranty, setWarranty] = useState<WarrantyStatus>(quote.input.warranty ?? '在保6个月以上')
  const [copied, setCopied] = useState(false)
  const [toast, setToast] = useState('')
  const [dealState, setDealState] = useState<'idle' | 'loading' | 'done'>(() => currentDeal ? 'done' : 'idle')
  useAutoDismissToast(setToast, toast)

  const preview = calculateBQuote({ ...quote.input, warranty }, draft)
  const dirty = warranty !== (quote.input.warranty ?? '在保6个月以上') || JSON.stringify(draft) !== JSON.stringify(quote.deductions)
  const script = getBQuoteScript(quote)
  const backTo = (location.state as { from?: string } | null)?.from === 'intake' ? '/b/intake' : '/b/workspace'
  const totalDeduction = Object.values(draft).reduce((sum, value) => sum + value, 0)

  function updateDeduction(key: keyof PricingDeductions, rawValue: string) {
    const parsed = Number(rawValue)
    const value = Number.isFinite(parsed) ? Math.min(2000, Math.max(0, Math.round(parsed))) : 0
    setDraft((current) => ({ ...current, [key]: value }))
    setDealState('idle')
  }

  function restoreStandard() {
    setDraft(getStandardBDeductions({ ...quote.input, warranty }))
    setDealState('idle')
    setToast('已恢复标准扣减值，点击"应用扣减规则"后生效')
  }

  function applyRules() {
    const next = calculateBQuote({ ...quote.input, warranty }, draft)
    setBValuation(next)
    setDealState('idle')
    setCopied(false)
    setToast(`扣减规则已应用：建议报价 ¥${formatMoney(next.suggestedPrice)}，安全毛利 ¥${formatMoney(next.profit)}`)
  }

  async function handleCopy() {
    if (dirty) {
      setToast('存在未应用的扣减调整，请先应用规则再复制话术')
      return
    }
    try {
      await copyText(script)
      setCopied(true)
      setToast('报价话术已复制，可直接发给到店客人')
      window.setTimeout(() => setCopied(false), 2200)
    } catch {
      setToast('复制受限，请长按话术文本手动复制')
    }
  }

  function saveEvidence() {
    downloadText(`门店定价证据单-${quote.input.model}.txt`, buildBQuoteReceipt(quote))
    setToast('已保存本单行情、扣减、渠道与盈利证据')
  }

  async function confirmDeal() {
    if (dirty) {
      setToast('请先应用扣减规则，确保成交单与最新报价一致')
      return
    }
    setDealState('loading')
    await new Promise((resolve) => window.setTimeout(resolve, 850))
    recordBDeal(quote)
    setDealState('done')
    setToast('演示成交已确认，本单安全毛利已锁定')
  }

  return (
    <main className="role-page b-page b-result-page">
      <RoleHeader role="B" page="B2 · 三层标准化定价结算单" purpose="行情底层 → 扣减明细 → 盈利测算，报价全程可追溯" backTo={backTo} />
      <div className="b-result-topline page-width-wide">
        <button className="text-button is-inverse" onClick={() => navigate(backTo)}><ArrowLeft size={16} /> 返回{backTo === '/b/intake' ? '自动验机' : '工作台'}调整机况</button>
        <div className="b-result-evidence-actions">
          <button className="text-button is-inverse" onClick={() => navigate('/b/market')}><SearchCheck size={16} /> 全网行情证据</button>
          <button className="text-button is-inverse" onClick={saveEvidence}><Download size={16} /> 保存证据单</button>
          <span><PlugZap size={15} /> 定价计算完成 · 4 路兜底报价已校验</span>
        </div>
      </div>

      <section className="settlement-layer market-layer page-width-wide" aria-labelledby="market-layer-title">
        <div className="settlement-layer-heading">
          <span className="settlement-layer-index">第一层</span>
          <div>
            <span className="section-kicker">MARKET FOUNDATION</span>
            <h2 id="market-layer-title">行情底层 · 每一次波动都有来源</h2>
            <p>行业大盘与四家核心兜底商演示收购价，均标注更新时间。</p>
          </div>
          <Database size={24} />
        </div>
        <div className="market-layer-grid">
          <div className="market-snapshot">
            <span>当日行业大盘 · 同型号同机况</span>
            <strong>¥{formatMoney(quote.marketPrice)}</strong>
            <small>2026/12/06 10:30:12 · 模拟行情快照</small>
            <div><i /> 当前最佳兜底价 ¥{formatMoney(quote.channelPrice)}</div>
          </div>
          <div className="channel-offer-table">
            <div className="channel-offer-head"><span>核心兜底商</span><span>收购价</span><span>调价</span><span>更新时间</span></div>
            {quote.channelOffers.map((channel, index) => (
              <div className="channel-offer-row" key={channel.name}>
                <span><strong>{channel.name}</strong>{index === 0 && <small>本单最佳</small>}</span>
                <b>¥{formatMoney(channel.price)}</b>
                <em className={channel.change < 0 ? 'is-down' : ''}>{channel.change < 0 ? '−' : ''}¥{Math.abs(channel.change)}</em>
                <time>{channel.updatedAt}</time>
              </div>
            ))}
          </div>
        </div>
        <details className="price-log-panel">
          <summary><FileClock size={17} /><span>价格波动日志 · 3 条</span><small>查看调价来源，不是系统私自改价</small></summary>
          <ol>{quote.priceLogs.map((log) => <li key={`${log.time}-${log.source}`}><time>{log.time}</time><div><strong>{log.source}</strong><p>{log.detail}</p></div><span className={log.impact < 0 ? 'is-down' : ''}>{log.impact < 0 ? '−' : ''}¥{Math.abs(log.impact)}</span></li>)}</ol>
        </details>
      </section>

      <button className="result-research-banner page-width-wide" onClick={() => navigate('/b/market')}>
        <SearchCheck size={23} />
        <span>
          <strong>这笔行情经过 6 步 Agent 复核，不只是四个报价数字</strong>
          <small>{research.rawSamples} 条演示样本 → 保留 {research.validSamples} 条 → 4 路渠道净价与兼容检查 → 渠道下调压力测试</small>
        </span>
        <b>展开完整证据链 <ArrowRight size={17} /></b>
      </button>

      <section className="settlement-layer deduction-layer page-width-wide" aria-labelledby="deduction-layer-title">
        <div className="settlement-layer-heading">
          <span className="settlement-layer-index">第二层</span>
          <div>
            <span className="section-kicker">EDITABLE DEDUCTIONS</span>
            <h2 id="deduction-layer-title">扣减明细 · 标准公开，也允许门店调整</h2>
            <p>金额范围 ¥0—¥2,000／项；修改先预览，应用后才进入报价话术与成交单。</p>
          </div>
          <Settings2 size={24} />
        </div>
        <div className="deduction-editor">
          {deductionMeta.map((item) => (
            <label className="deduction-edit-row" key={item.key}>
              <span><strong>{item.label}</strong><small>{item.standard}</small></span>
              <div><i>−¥</i><input type="number" min="0" max="2000" step="10" value={draft[item.key]} aria-label={`${item.label}扣减金额`} onChange={(event) => updateDeduction(item.key, event.target.value)} /></div>
            </label>
          ))}
          <label className="warranty-edit-row">
            <span><strong>保修状态</strong><small>变更后请核对上方保修扣减金额</small></span>
            <select value={warranty} onChange={(event) => { setWarranty(event.target.value as WarrantyStatus); setDealState('idle') }} aria-label="保修状态">
              {warranties.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
        </div>
        <div className="deduction-preview-bar">
          <div><span>当前扣减合计</span><strong>−¥{formatMoney(totalDeduction)}</strong></div>
          <div><span>预览建议报价</span><strong>¥{formatMoney(preview.suggestedPrice)}</strong></div>
          <div><span>预览安全毛利</span><strong>+¥{formatMoney(preview.profit)}</strong></div>
          <div className="deduction-actions">
            <button className="button button-dark-ghost" type="button" onClick={restoreStandard}><RotateCcw size={16} /> 恢复标准值</button>
            <button className="button button-cyan" type="button" onClick={applyRules} disabled={!dirty}><Check size={17} /> {dirty ? '应用扣减规则' : '规则已应用'}</button>
          </div>
        </div>
        {dirty && <p className="unsaved-rule-note" role="status">有未应用的调整：页面下方仍显示上一版已确认报价，复制与成交暂以已确认版本为准。</p>}
      </section>

      <div className="page-width-wide" style={{ marginBlock: '16px' }}>
        <SellerPriceAlertCard quote={quote} />
      </div>

      <section className="b-result-risk page-width-wide" aria-label="风险提示">
        <TriangleAlert size={20} />
        <div>
          <strong>业务风险提示</strong>
          <div className="b-result-risk-list">
            <p><strong>机况复核变化：</strong>当前机况基于商家/客人描述。实际验机时成色定级、功能复检可能与描述不一致，导致需要重新定级和报价。{quote.input.functionStatus === '屏幕显示异常' && '本机已报屏幕显示异常，渠道复检时可能进一步下调或拒收。'}</p>
            <p><strong>行情或兜底价变化：</strong>这里的毛利是虚构演示测算，不是已结算收益。演示行情快照为 2026/12/06 10:30 数据。实际收货到渠道结算之间，兜底商报价可能上调或下调。</p>
            <p><strong>渠道验收与结算差异：</strong>渠道验机标准、结算费用、追差条款可能与演示数据不同。某些机况（如屏幕显示异常）可能导致渠道拒收。最终以渠道实际验收与结算为准。</p>
            <p><strong>虚构声明：</strong>以上毛利、行情和渠道数据均为虚构演示场景，不构成真实经营收益预测。</p>
          </div>
        </div>
        <button className="text-button is-inverse" onClick={() => navigate('/b/market')}>核对报价依据 <ArrowRight size={15} /></button>
      </section>

      <div className="b-result-layout page-width-wide">
        <section className="pricing-result-card third-layer-card">
          <div className="result-card-header">
            <div><span className="section-kicker">THIRD LAYER · PROFIT</span><h1>第三层 · 盈利测算</h1></div>
            <span className="result-status"><i /> 可报价</span>
          </div>
          <div className="device-condition-summary">
            <div className="device-monogram">GT</div>
            <div>
              <strong>{quote.modelName}</strong>
              <span>{quote.input.grade} · {quote.input.appearance}</span>
              <small>{quote.input.functionStatus} · {quote.input.accessories} · {quote.input.warranty ?? '在保6个月以上'}</small>
            </div>
            <span className="condition-id">{bIntakeRecord?.source ?? '手动机况单'}<br />{bIntakeRecord?.intakeId ?? 'DEMO-1206'}</span>
          </div>
          {bIntakeRecord && (
            <div className="intake-record-proof">
              <Clipboard size={15} />
              <span>{bIntakeRecord.intakeId} · {bIntakeRecord.status}</span>
              <time>{bIntakeRecord.createdAt}</time>
            </div>
          )}
          <div className="pricing-metrics">
            <div><span>当日行情参考价</span><strong>¥{formatMoney(quote.marketPrice)}</strong><small>第一层行情快照</small></div>
            <div><span>兜底保底价</span><strong>¥{formatMoney(quote.channelPrice)}</strong><small>最佳可成交渠道模拟价</small></div>
            <div className="metric-quote"><span>建议终端报价</span><strong>¥{formatMoney(quote.suggestedPrice)}</strong><small>给到店 C 端客人</small></div>
          </div>
          <div className="profit-hero">
            <div><span>安全毛利空间</span><strong><sup>+¥</sup>{formatMoney(quote.profit)}</strong></div>
            <div className="profit-rate"><TrendingUp size={22} /><span>安全毛利率<strong>{quote.marginRate}%</strong></span></div>
          </div>
          <div className="profit-formula">
            <div><span>兜底保底价</span><strong>¥{formatMoney(quote.channelPrice)}</strong></div><i>−</i>
            <div><span>建议终端报价</span><strong>¥{formatMoney(quote.suggestedPrice)}</strong></div><i>=</i>
            <div className="formula-profit"><span>安全毛利</span><strong>¥{formatMoney(quote.profit)}</strong></div>
          </div>
          <div className="margin-track" aria-label={`安全毛利率 ${quote.marginRate}%`}><span style={{ width: `${Math.min(quote.marginRate * 5, 100)}%` }} /></div>
          <div className="pricing-footnotes">
            <span><Check size={14} /> 行情来源可查</span>
            <span><Check size={14} /> 扣减规则已确认</span>
            <span><Check size={14} /> 报价留有安全毛利</span>
          </div>
        </section>

        <aside className="merchant-action-column">
          <BillingCard compact />
          <section className="quote-script-panel">
            <div className="section-heading-row">
              <div><span className="section-kicker">CUSTOMER SCRIPT</span><h2>直接报给客人</h2></div>
              <Store size={23} />
            </div>
            <blockquote>{script}</blockquote>
            <button className="button button-cyan button-full" onClick={() => void handleCopy()} disabled={dirty}>
              {copied ? <><Check size={18} /> 已复制报价话术</> : <><Copy size={18} /> 一键复制报价话术</>}
            </button>
            <p>{dirty ? '请先应用第二层扣减调整，再复制最新报价。' : '只包含客人需要的机况与报价，不泄露兜底渠道和门店成本。'}</p>
          </section>

          <section className={`deal-panel ${dealState === 'done' ? 'is-done' : ''}`}>
            {dealState !== 'done' ? (
              <>
                <div className="deal-panel-heading"><Handshake size={24} /><div><h2>客人接受报价？</h2><p>确认后完成 B 端演示闭环。</p></div></div>
                <div className="deal-lock-row"><span>本单锁定报价</span><strong>¥{formatMoney(quote.suggestedPrice)}</strong></div>
                <div className="deal-lock-row"><span>本单锁定毛利</span><strong>+¥{formatMoney(quote.profit)}</strong></div>
                <button className="button button-outline-cyan button-full" onClick={() => void confirmDeal()} disabled={dealState === 'loading' || dirty}>
                  {dealState === 'loading' ? <><LoaderCircle className="spin" size={18} /> 正在生成成交单…</> : <><Handshake size={18} /> 演示：确认快速成交</>}
                </button>
                {dirty && <p className="deal-dirty-note">应用扣减调整后即可成交。</p>}
              </>
            ) : (
              <div className="deal-success">
                <CheckCircle2 size={38} />
                <span className="section-kicker">DEAL {currentDeal?.dealId ?? currentDealId}</span>
                <h2>本单已成交</h2>
                <p>终端回收价 ¥{formatMoney(quote.suggestedPrice)}，预计兜底盈利 ¥{formatMoney(quote.profit)}。</p>
                <div className="deal-success-meta"><span><ShieldCheck size={15} /> 毛利已锁定</span><span>10:32 · 演示</span></div>
                <button className="button button-dark-ghost button-full" onClick={() => { resetDemo(); navigate('/b/intake'); window.location.reload() }}><Clipboard size={17} /> 重置并接待下一位</button>
              </div>
            )}
          </section>
          <div className="merchant-value-caption"><span>接待效率</span><strong>图片 + 视频 → 1 次核对 → 3 个成交决策数</strong></div>
        </aside>
      </div>
      <div className="b-result-bottom page-width-wide">
        <span>到店收货</span><ArrowRight size={14} /><span>自动验机</span><ArrowRight size={14} /><span>三层定价</span><ArrowRight size={14} /><span>报价与兜底盈利</span><ArrowRight size={14} /><strong>快速成交</strong>
      </div>
      <div className="category-extension-note page-width-wide">
        <Layers3 size={18} />
        <div>
          <strong>当前聚焦智能手表，定价策略接口已按品类隔离</strong>
          <span>无人机、平板、耳机为后续扩展位，当前不提供虚假可用入口。</span>
        </div>
        <button className="text-button is-inverse" onClick={() => navigate('/playbook')}>查看路演与赛后复用 <ArrowRight size={15} /></button>
      </div>
      {toast && <Toast message={toast} tone="info" />}
    </main>
  )
}
