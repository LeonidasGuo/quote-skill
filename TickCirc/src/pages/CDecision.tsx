import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import {
  ArrowRight,
  BadgePercent,
  Banknote,
  Check,
  CheckCircle2,
  Clipboard,
  Clock3,
  Download,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  Store,
  Truck,
} from 'lucide-react'
import { RoleHeader, StepRail, Toast, useAutoDismissToast } from '../components/Common'
import { SnapshotNotice } from '../components/Evidence'
import { copyText, downloadText } from '../lib/actions'
import {
  getMethodRecommendation,
  getProjectedCValue,
  type TransactionPriority,
} from '../lib/intelligence'
import { formatMoney } from '../lib/pricing'
import { useDemoStore, type DeliveryMethod } from '../store'

const priorities: TransactionPriority[] = ['价格优先', '省心优先', '速度优先']
const checklistItems = [
  '备份手表中的健康、运动与个人信息',
  '退出华为账号并关闭查找设备',
  '解绑蓝牙、eSIM、门禁卡与支付卡',
  '恢复出厂设置，确认重新进入开机向导',
  '核对充电器、表带与包装盒等自述配件',
  '上门保留验机确认；邮寄录制连续封箱视频',
]

export default function CDecisionPage() {
  const navigate = useNavigate()
  const { cValuation: quote } = useDemoStore()
  const [priority, setPriority] = useState<TransactionPriority>('价格优先')
  const [method, setMethod] = useState<DeliveryMethod>('上门回收')
  const [checked, setChecked] = useState<number[]>([])
  const [toast, setToast] = useState('')
  useAutoDismissToast(setToast, toast)
  const recommendation = getMethodRecommendation(priority)
  const projections = useMemo(() => [0, 7, 30].map((days) => ({ days, ...getProjectedCValue(quote, days) })), [quote])
  const completion = Math.round((checked.length / checklistItems.length) * 100)

  function choosePriority(value: TransactionPriority) {
    setPriority(value)
    setMethod(getMethodRecommendation(value).method)
  }

  function toggleCheck(index: number) {
    setChecked((current) => current.includes(index) ? current.filter((item) => item !== index) : [...current, index])
  }

  async function copyChecklist() {
    const content = `TickCirc · ${quote.modelName} 交接安心清单\n${checklistItems.map((item, index) => `${checked.includes(index) ? '☑' : '☐'} ${index + 1}. ${item}`).join('\n')}\n\n当前演示报价：¥${formatMoney(quote.finalPrice)}；实际以验机结果为准。`
    try {
      await copyText(content)
      setToast('交接安心清单已复制')
    } catch {
      setToast('复制受限，请使用“保存决策摘要”')
    }
  }

  function saveDecision() {
    const content = [
      'TickCirc · 售机决策摘要（演示）',
      `设备：${quote.modelName}`,
      `当前报价：¥${formatMoney(quote.finalPrice)}`,
      ...projections.map((item) => `${item.days === 0 ? '现在出售' : `等待 ${item.days} 天`}：演示残值 ¥${formatMoney(item.price)}，较当前少 ¥${formatMoney(item.loss)}`),
      `交易偏好：${priority}`,
      `选择方式：${method}`,
      `已完成安心清单：${checked.length}/${checklistItems.length}`,
      '提示：残值曲线为演示规则，不是未来价格承诺；实际报价以交易时验机与行情为准。',
    ].join('\n')
    downloadText(`TickCirc售机决策-${quote.input.model}.txt`, content)
    setToast('售机决策摘要已保存')
  }

  return (
    <main className="role-page c-page decision-page">
      <RoleHeader role="C" page="A2+ · 售机决策助手" purpose="卖不卖、何时卖、怎么交接，都给你可执行建议" backTo="/c/quote" />
      <div className="decision-heading page-width">
        <div><span className="section-kicker">SELL WITH CONFIDENCE</span><h1>不止告诉你值多少，<br />还帮你决定怎么卖更合适</h1><p>{quote.modelName} · 当前预估到手 ¥{formatMoney(quote.finalPrice)}</p></div>
        <button className="button button-ghost" onClick={saveDecision}><Download size={17} /> 保存决策摘要</button>
      </div>
      <StepRail steps={['完成估价', '售机决策', '确认交易', '验机结算']} current={1} />
      <div className="page-width"><SnapshotNotice compact /></div>

      <div className="decision-layout page-width">
        <section className="decision-main-column">
          <article className="decision-card timing-card">
            <div className="decision-card-heading"><div><span className="section-kicker">TIMING DECISION</span><h2>现在卖，还是再等等？</h2><p>基于内置折损假设的 0／7／30 天情景测算。用于演示延后出售可能带来的残值变化，帮助个人卖家理解时间因素。</p></div><Clock3 size={25} /></div>
            <div className="timing-option-grid">
              {projections.map((item) => (
                <div className={`timing-option ${item.days === 0 ? 'is-now' : ''}`} key={item.days}>
                  <span>{item.days === 0 ? '现在锁价' : `再等 ${item.days} 天`}</span>
                  <strong><small>¥</small>{formatMoney(item.price)}</strong>
                  <p>{item.days === 0 ? '当前报价已含新人加价券（虚构演示）' : `演示残值较当前少 ¥${formatMoney(item.loss)}`}</p>
                  {item.days === 0 && <b><Sparkles size={13} /> 闲置时优先</b>}
                </div>
              ))}
            </div>
            <div className="timing-advice"><BadgePercent size={20} /><div><strong>{projections[1].loss > 0 ? `继续闲置 7 天，演示残值约减少 ¥${formatMoney(projections[1].loss)}` : '当前已触发价格保护，演示残值不再下探'}</strong><span>演示残值仅用于帮助理解时间因素，不构成对未来价格的确定预测或保价承诺。</span></div></div>
            <p className="decision-disclaimer">残值曲线按型号日折损规则生成，仅用于演示决策，不是未来行情预测或保价承诺。</p>
          </article>

          <article className="decision-card method-decision-card">
            <div className="decision-card-heading"><div><span className="section-kicker">YOUR PRIORITY</span><h2>你更在意哪一件事？</h2><p>选择偏好后，交易方式与理由同步变化。</p></div><Sparkles size={25} /></div>
            <div className="priority-switch" role="group" aria-label="交易偏好">
              {priorities.map((item) => <button type="button" key={item} className={priority === item ? 'is-active' : ''} aria-pressed={priority === item} onClick={() => choosePriority(item)}>{item}</button>)}
            </div>
            <div className="method-recommendation"><CheckCircle2 size={21} /><div><strong>{recommendation.title}</strong><span>{recommendation.detail}</span></div></div>
            <div className="decision-method-grid" role="group" aria-label="选择交易方式">
              <button type="button" className={method === '上门回收' ? 'is-selected' : ''} aria-pressed={method === '上门回收'} onClick={() => setMethod('上门回收')}>
                <Store size={24} /><span><strong>工程师上门回收</strong><small>当面验机 · 约 10 分钟 · 演示同价</small></span><b>¥{formatMoney(quote.finalPrice)}</b>{method === '上门回收' && <Check size={17} />}
              </button>
              <button type="button" className={method === '邮寄回收' ? 'is-selected' : ''} aria-pressed={method === '邮寄回收'} onClick={() => setMethod('邮寄回收')}>
                <Truck size={24} /><span><strong>顺丰取件邮寄</strong><small>免预先付运费 · 需封箱留证 · 演示同价</small></span><b>¥{formatMoney(quote.finalPrice)}</b>{method === '邮寄回收' && <Check size={17} />}
              </button>
            </div>
            <div className="decision-checkout-row"><div><span>{method} · 预估到手</span><strong>¥{formatMoney(quote.finalPrice)}</strong></div><button className="button button-coral" onClick={() => navigate('/c/quote', { state: { from: 'decision', preferredMethod: method } })}>按这个方案确认交易 <ArrowRight size={18} /></button></div>
          </article>
        </section>

        <aside className="decision-side-column">
          <section className="decision-card safety-checklist-card">
            <div className="decision-card-heading"><div><span className="section-kicker">SAFE HANDOVER</span><h2>交接安心清单</h2><p>逐项勾选，降低隐私、配件与验机争议。</p></div><ShieldCheck size={25} /></div>
            <div className="checklist-progress"><span style={{ width: `${completion}%` }} /><strong>{checked.length}/{checklistItems.length}</strong></div>
            <div className="safety-checklist">
              {checklistItems.map((item, index) => <label key={item} className={checked.includes(index) ? 'is-checked' : ''}><input type="checkbox" checked={checked.includes(index)} onChange={() => toggleCheck(index)} /><span><Check size={14} /></span><strong>{item}</strong></label>)}
            </div>
            <button className="button button-dark button-full" onClick={() => void copyChecklist()}><Clipboard size={17} /> 复制当前清单</button>
            {checked.length === checklistItems.length && <p className="checklist-complete"><PackageCheck size={16} /> 准备完成，可以按所选方式交接</p>}
          </section>
          <section className="decision-card decision-faq-card">
            <span className="section-kicker">BEFORE YOU COMMIT</span><h2>成交前，再把担心问清楚</h2>
            <details><summary>验机后会不会随意降价？</summary><p>每一项扣减必须对应验机证据和公开标准；与自述一致时，演示订单按确认价全额结算。</p></details>
            <details><summary>邮寄怎样降低包裹争议？</summary><p>从手表序列号、机况、配件到封箱连续录像，保留快递面单与重量信息，不在视频中中断包装。</p></details>
            <details><summary>现在不卖，能否先留着清单？</summary><p>可以保存决策摘要或复制清单。当前数据只在浏览器内存，刷新后报价恢复默认，不会生成云端提醒。</p></details>
          </section>
          <button className="decision-quote-proof" onClick={() => navigate('/c/quote', { state: { from: 'decision', preferredMethod: method } })}><Banknote size={19} /><span><strong>回到透明报价凭证</strong><small>逐项复核虚构平台、扣减与口径差值</small></span><ArrowRight size={17} /></button>
        </aside>
      </div>
      {toast && <Toast message={toast} />}
    </main>
  )
}
