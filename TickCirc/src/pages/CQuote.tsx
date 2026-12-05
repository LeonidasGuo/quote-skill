import { useEffect, useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router'
import {
  ArrowRight,
  BadgePercent,
  Check,
  ChevronDown,
  CircleAlert,
  Clock3,
  Database,
  Download,
  Compass,
  ListChecks,
  LoaderCircle,
  MapPin,
  PackageCheck,
  SearchCheck,
  ShieldAlert,
  ShieldCheck,
  Store,
  Truck,
} from 'lucide-react'
import { Field, RoleHeader, Toast, useAutoDismissToast } from '../components/Common'
import { formatMoney, getCAdjustmentItems, getCTransparency } from '../lib/pricing'
import { useDemoStore, type DeliveryMethod } from '../store'
import AgentTrace from '../components/AgentTrace'
import { ExclusionLog, SnapshotNotice, SourceEvidenceGrid } from '../components/Evidence'
import { downloadText } from '../lib/actions'
import { buildCQuoteReceipt, getCAgentTrace, getCResearch } from '../lib/intelligence'

interface OrderForm {
  contact: string
  phone: string
  address: string
  slot: string
}

const initialForm: OrderForm = {
  contact: '演示用户',
  phone: '13800000000',
  address: '深圳市南山区演示路 1 号（虚构）',
  slot: '12月6日 14:00—16:00',
}

export default function CQuotePage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { cValuation: quote, setCOrder } = useDemoStore()
  const transparency = getCTransparency(quote)
  const adjustments = getCAdjustmentItems(quote.input)
  const research = getCResearch(quote)
  const trace = getCAgentTrace(quote)
  const routeState = location.state as { from?: string; preferredMethod?: DeliveryMethod } | null
  const backTo = routeState?.from === 'scan' ? '/c/scan' : routeState?.from === 'decision' ? '/c/decision' : '/c/chat'
  const [method, setMethod] = useState<DeliveryMethod>(routeState?.preferredMethod ?? '上门回收')
  const [lockSeconds, setLockSeconds] = useState(1800)
  const [form, setForm] = useState(initialForm)
  const [accepted, setAccepted] = useState(true)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState('')
  const [toastTone, setToastTone] = useState<'success' | 'error'>('success')
  useAutoDismissToast(setToast, toast)
  useEffect(() => {
    if (lockSeconds <= 0) return
    const timer = window.setInterval(() => setLockSeconds((current) => Math.max(0, current - 1)), 1000)
    return () => window.clearInterval(timer)
  }, [lockSeconds])
  const lockClock = `${String(Math.floor(lockSeconds / 60)).padStart(2, '0')}:${String(lockSeconds % 60).padStart(2, '0')}`

  function selectMethod(nextMethod: DeliveryMethod) {
    setMethod(nextMethod)
    setForm((current) => ({
      ...current,
      slot: nextMethod === '上门回收' ? '12月6日 14:00—16:00' : '12月6日 16:00—18:00 顺丰取件',
    }))
  }

  function updateField(key: keyof OrderForm, value: string) {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: '' }))
  }

  function saveQuoteReceipt() {
    downloadText(`TickCirc透明报价-${quote.input.model}.txt`, buildCQuoteReceipt(quote))
    setToastTone('success')
    setToast('透明报价凭证已保存，包含样本、扣减和演示口径')
  }

  async function submitOrder(event: FormEvent) {
    event.preventDefault()
    const nextErrors: Record<string, string> = {}
    if (!form.contact.trim()) nextErrors.contact = '请填写联系人姓名'
    if (!/^1\d{10}$/.test(form.phone.trim())) nextErrors.phone = '请输入 11 位中国大陆手机号'
    if (form.address.trim().length < 8) nextErrors.address = '请填写完整的演示地址'
    if (!accepted) nextErrors.accepted = '提交前请阅读并勾选用户须知'
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors)
      setToastTone('error')
      setToast('还有信息需要补全，请检查标注项')
      return
    }
    setSubmitting(true)
    await new Promise((resolve) => window.setTimeout(resolve, 900))
    setCOrder({
      orderId: `BC20261206${String(quote.finalPrice).padStart(5, '0')}`,
      method,
      ...form,
      status: 'submitted',
    })
    setSubmitting(false)
    navigate('/c/order')
  }

  return (
    <main className="role-page c-page quote-page">
      <RoleHeader role="C" page="A2 · 透明定价与比价" purpose="基准均价 → 机况核算 → 加价券构成，全程可追溯" backTo={backTo} />
      <div className="quote-layout page-width">
        <div className="quote-main-column">
          <section className="price-hero-card">
            <div className="price-hero-top">
              <span><i /> {lockSeconds > 0 ? `演示报价保护 ${lockClock}` : '演示保护已结束，请重新估价'}</span>
              <small>2026/12/06 10:30 更新 · 会话内倒计时</small>
            </div>
            <div className="price-hero-body">
              <div>
                <p>预估到手价</p>
                <strong className="hero-price"><sup>¥</sup>{formatMoney(quote.finalPrice)}</strong>
                <span className="price-confidence"><ShieldCheck size={16} /> 验机与描述一致，按确认价结算</span>
              </div>
              <div className="watch-model-stamp">
                <span>{quote.modelName}</span>
                <strong>{quote.input.grade}</strong>
                <small>{quote.input.accessories}</small>
              </div>
            </div>
            <div className="price-breakdown" aria-label="价格构成">
              <div><span>基础估价</span><strong>¥{formatMoney(quote.basePrice)}</strong></div>
              <i>+</i>
              <div><span>新人加价券（虚构演示）</span><strong>¥{quote.coupon}</strong></div>
              <i>=</i>
              <div className="breakdown-total"><span>预估到手</span><strong>¥{formatMoney(quote.finalPrice)}</strong></div>
            </div>
            <div className="quote-utility-actions"><button onClick={() => navigate('/c/decision')}><Compass size={17} /><span><strong>不知道现在卖合不合适？</strong><small>比较出售时机与交易方式</small></span><ArrowRight size={16} /></button><button onClick={saveQuoteReceipt}><Download size={17} /><span><strong>保存透明报价凭证</strong><small>样本、扣减与口径差值一并留存</small></span></button></div>
          </section>

          <section className="inspection-boundary quote-inspection-boundary" aria-label="验机边界">
            <div className="inspection-boundary-title"><ShieldAlert size={20} /><strong>验机边界</strong></div>
            <ul>
              <li>当前结果是基于用户描述和虚构数据的透明初估，不是验机后的最终回收价。</li>
              <li>外观、功能、配件及其他影响回收的实际状态仍需验机确认。</li>
              <li>验机结果与描述不一致时需要重新定级和报价。</li>
              <li>当前演示不代表已经完成真实验机、物流或打款。</li>
            </ul>
          </section>

          <section className="content-section transparent-pricing" aria-labelledby="transparent-pricing-title">
            <div className="section-heading-row">
              <div><span className="section-kicker">VISIBLE INTELLIGENCE</span><h2 id="transparent-pricing-title">这笔报价，三步就能复核</h2></div>
              <span className="transparent-trace"><ListChecks size={15} /> 全链路留痕</span>
            </div>

            <article className="transparent-step">
              <div className="transparent-step-heading"><span className="transparent-step-index">01</span><div><h3>锚定基准</h3><p>三家虚构平台同型号靓机基准（虚构演示） · 2026/12/06（虚构时间）</p></div><Database size={20} /></div>
              <div className="benchmark-platforms">
                {transparency.benchmarkPlatforms.map((platform) => <div key={platform.name}><span>{platform.name}</span><strong>¥{formatMoney(platform.price)}</strong><small>{platform.updatedAt}（虚构时间） · 非实时查询</small></div>)}
              </div>
              <div className="transparent-subtotal"><span>三家平台基准均价</span><strong>¥{formatMoney(transparency.pristineAverage)}</strong></div>
            </article>

            <article className="transparent-step">
              <div className="transparent-step-heading"><span className="transparent-step-index">02</span><div><h3>成色核算</h3><p>外观、功能和配件逐项对应公开扣减标准</p></div><ListChecks size={20} /></div>
              <div className="adjustment-list">
                {adjustments.map((item) => <div className="adjustment-row" key={item.key}><div><strong>{item.label}</strong><span>{item.value}</span><small>{item.standard}</small></div><b className={item.amount > 0 ? 'is-positive' : ''}>{item.amount > 0 ? '+' : item.amount < 0 ? '−' : ''}¥{formatMoney(Math.abs(item.amount))}</b></div>)}
              </div>
              <div className="transparent-subtotal"><span>机况调整合计</span><strong>{transparency.conditionAdjustment > 0 ? '+' : transparency.conditionAdjustment < 0 ? '−' : ''}¥{formatMoney(Math.abs(transparency.conditionAdjustment))}</strong></div>
            </article>

            <article className="transparent-step transparent-final-step">
              <div className="transparent-step-heading"><span className="transparent-step-index">03</span><div><h3>最终报价</h3><p>基础估价 + 新人加价券（虚构演示）；与虚构平台比价仅作口径对照</p></div><BadgePercent size={20} /></div>
              <div className="premium-callout"><span>演示口径差值</span><strong>{transparency.premiumRate}%</strong><small>同机况虚构平台均价 ¥{formatMoney(transparency.industryAverage)} · 差值 ¥{formatMoney(transparency.exclusivePremium)}，仅演示不同报价口径与价格依据的差异</small></div>
              <div className="transparent-formula" aria-label="透明报价公式">
                <div><span>基础估价</span><strong>¥{formatMoney(quote.basePrice)}</strong></div>
                <i>+</i>
                <div><span>新人加价券（虚构演示）</span><strong>¥{quote.coupon}</strong></div>
                <i>=</i>
                <div className="is-total"><span>预估到手</span><strong>¥{formatMoney(quote.finalPrice)}</strong></div>
              </div>
              <p className="transparent-formula-note">同机况虚构平台均价 = 虚构基准均价 {transparency.conditionAdjustment < 0 ? '−' : '+'} 机况调整 = ¥{formatMoney(transparency.industryAverage)}。演示到手价由基础估价与新人加价券（虚构演示）两项构成。</p>
            </article>
          </section>

          <details className="content-section quote-research-evidence">
            <summary><SearchCheck size={20} /><span><strong>查看 Agent 如何整理这笔虚构行情</strong><small>{research.rawSamples} 条演示样本 → 清洗 → 同机况归一 → {research.validSamples} 条有效样本</small></span><ChevronDown size={18} /></summary>
            <div className="quote-research-content">
              <SnapshotNotice compact />
              <AgentTrace steps={trace} activeIndex={trace.length} />
              <SourceEvidenceGrid research={research} />
              <ExclusionLog research={research} />
            </div>
          </details>

          <section className="content-section comparison-section">
            <div className="section-heading-row">
              <div><span className="section-kicker">PRICE COMPARISON</span><h2>演示不同报价口径与价格依据的差异</h2></div>
              <span className="comparison-basis">同型号 · 同机况 · 同配件</span>
            </div>
            <div className="platform-list">
              {quote.competitors.map((platform, index) => {
                const difference = quote.finalPrice - platform.price
                const percent = ((difference / platform.price) * 100).toFixed(1)
                return (
                  <div className="platform-row" key={platform.name}>
                    <span className={`platform-logo platform-${index}`}>{platform.name.slice(0, 1)}</span>
                    <div className="platform-name"><strong>{platform.name}</strong><small>{platform.note} · {transparency.benchmarkPlatforms[index].updatedAt}（虚构时间）</small></div>
                    <div className="platform-price"><span>虚构平台价</span><strong>¥{formatMoney(platform.price)}</strong></div>
                    <div className="platform-advantage"><span>演示口径差值</span><strong>{difference > 0 ? '+' : difference < 0 ? '−' : ''}¥{formatMoney(Math.abs(difference))}</strong><small>差异 {percent}%</small></div>
                  </div>
                )
              })}
            </div>
            <p className="data-disclaimer"><CircleAlert size={14} /> 平台名称、金额、样本与时间均为虚构演示，非实时查询、非已对接渠道；演示口径差值按当前页面预估到手价计算。</p>
            <details className="price-details">
              <summary>价格为什么会不同？查看计算口径 <ChevronDown size={17} /></summary>
              <div>基础价由型号、成色、功能与配件扣减得出；加价券为当前演示活动权益。最终金额会随上一步机况选择同步变化。</div>
            </details>
          </section>
        </div>

        <form className="order-panel" onSubmit={submitOrder} noValidate>
          <div className="order-panel-heading">
            <span className="section-kicker">CONFIRM & DELIVER</span>
            <h2>确认回收方式</h2>
            <p>演示信息已填好，可直接提交。</p>
            <button type="button" className="order-decision-link" onClick={() => navigate('/c/decision')}><Compass size={15} /> 不确定怎么选？按价格、省心、速度帮我推荐</button>
          </div>
          <div className="method-switch" role="group" aria-label="回收方式">
            <button type="button" className={method === '上门回收' ? 'is-active' : ''} aria-pressed={method === '上门回收'} onClick={() => selectMethod('上门回收')}>
              <Store size={20} /><span><strong>上门回收</strong><small>当面验机 · 现场结算</small></span>{method === '上门回收' && <Check size={17} />}
            </button>
            <button type="button" className={method === '邮寄回收' ? 'is-active' : ''} aria-pressed={method === '邮寄回收'} onClick={() => selectMethod('邮寄回收')}>
              <Truck size={20} /><span><strong>邮寄回收</strong><small>顺丰取件 · 运费到付</small></span>{method === '邮寄回收' && <Check size={17} />}
            </button>
          </div>
          <div className="order-fields">
            <Field label="联系人" error={errors.contact}>
              <input value={form.contact} onChange={(event) => updateField('contact', event.target.value)} autoComplete="name" />
            </Field>
            <Field label="手机号" error={errors.phone}>
              <input value={form.phone} onChange={(event) => updateField('phone', event.target.value.replace(/\D/g, '').slice(0, 11))} inputMode="tel" autoComplete="tel" />
            </Field>
            <Field label={method === '上门回收' ? '上门地址' : '取件地址'} error={errors.address}>
              <textarea rows={2} value={form.address} onChange={(event) => updateField('address', event.target.value)} autoComplete="street-address" />
            </Field>
            <Field label="预约时段">
              <select value={form.slot} onChange={(event) => updateField('slot', event.target.value)}>
                {(method === '上门回收'
                  ? ['12月6日 14:00—16:00', '12月6日 16:00—18:00', '12月7日 10:00—12:00']
                  : ['12月6日 16:00—18:00 顺丰取件', '12月7日 09:00—11:00 顺丰取件', '12月7日 14:00—16:00 顺丰取件']
                ).map((slot) => <option key={slot}>{slot}</option>)}
              </select>
            </Field>
          </div>
          <div className="appointment-summary">
            {method === '上门回收' ? <MapPin size={18} /> : <PackageCheck size={18} />}
            <div><strong>{method === '上门回收' ? '工程师携带验机设备上门' : '顺丰小哥上门取件'}</strong><span>{method === '上门回收' ? '服务费 ¥0 · 验机约 10 分钟' : '运费到付 · 签收后 24—48 小时验机'}</span></div>
          </div>
          <label className="notice-checkbox">
            <input type="checkbox" checked={accepted} onChange={(event) => { setAccepted(event.target.checked); setErrors((current) => ({ ...current, accepted: '' })) }} />
            <span>我已阅读并同意演示《用户须知》：预估价基于自述机况，最终以验机结果为准；租赁机、监管锁机与来源不明设备不回收。</span>
          </label>
          {errors.accepted && <p className="field-error" role="alert">{errors.accepted}</p>}
          <div className="order-total-row"><span>确认预估到手</span><strong>¥{formatMoney(quote.finalPrice)}</strong></div>
          <button className="button button-coral button-full submit-order" type="submit" disabled={submitting}>
            {submitting ? <><LoaderCircle className="spin" size={19} /> 正在提交订单…</> : <>提交订单 · {method} <ArrowRight size={19} /></>}
          </button>
          <p className="submit-note"><Clock3 size={14} /> 提交即进入演示履约流程，不会真实扣款或寄件</p>
        </form>
      </div>
      {toast && <Toast message={toast} tone={toastTone} />}
    </main>
  )
}
