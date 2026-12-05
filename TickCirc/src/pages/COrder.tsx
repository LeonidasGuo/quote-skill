import { useState } from 'react'
import { useNavigate } from 'react-router'
import {
  ArrowRight,
  Banknote,
  Bluetooth,
  Camera,
  Check,
  CheckCircle2,
  ClipboardCheck,
  LoaderCircle,
  PackageCheck,
  RotateCcw,
  ShieldCheck,
  Truck,
  Video,
} from 'lucide-react'
import { RoleHeader } from '../components/Common'
import { formatMoney } from '../lib/pricing'
import { useDemoStore } from '../store'

export default function COrderPage() {
  const navigate = useNavigate()
  const { cOrder, setCOrder, cValuation: quote, resetDemo } = useDemoStore()
  const [settling, setSettling] = useState(false)

  if (!cOrder) {
    return (
      <main className="role-page c-page">
        <RoleHeader role="C" page="A3 · 验机结算" purpose="订单履约状态演示" backTo="/c/quote" />
        <section className="empty-state page-width">
          <ClipboardCheck size={42} />
          <h1>还没有待结算的演示订单</h1>
          <p>先完成智能估价与价格确认，提交后即可在这里模拟验机、结算全流程。</p>
          <button className="button button-coral" onClick={() => navigate('/c/scan')}>去拍照估价 <ArrowRight size={18} /></button>
        </section>
      </main>
    )
  }

  const settled = cOrder.status === 'settled'

  async function simulateSettlement() {
    if (!cOrder) return
    setSettling(true)
    await new Promise((resolve) => window.setTimeout(resolve, 900))
    setCOrder({ ...cOrder, status: 'settled' })
    setSettling(false)
  }

  return (
    <main className="role-page c-page order-page">
      <RoleHeader role="C" page="A3 · 验机结算" purpose="提交订单 → 履约 → 验机 → 打款闭环" backTo="/c/quote" onReset={() => navigate('/c/scan')} />
      <div className="order-result-layout page-width">
        <section className={`settlement-card ${settled ? 'is-settled' : ''}`}>
          <div className="settlement-status-icon">{settled ? <CheckCircle2 size={38} /> : <PackageCheck size={36} />}</div>
          <span className="section-kicker">ORDER {cOrder.orderId}</span>
          <h1>{settled ? '验机通过，货款已结算' : '订单提交成功，价格已确认'}</h1>
          <p>{settled ? '演示验机结果与自述机况一致，无二次扣减。' : `${cOrder.method}已预约，请按下方指引完成演示履约。`}</p>
          <div className="settlement-amount">
            <span>{settled ? '实际到账' : '待结算金额'}</span>
            <strong><sup>¥</sup>{formatMoney(quote.finalPrice)}</strong>
            <small>{settled ? '2026/12/06 10:32 · 演示打款' : '与订单确认价一致'}</small>
          </div>
          {!settled && (
            <button className="button button-coral" onClick={() => void simulateSettlement()} disabled={settling}>
              {settling ? <><LoaderCircle className="spin" size={19} /> 正在模拟验机与结算…</> : <><Banknote size={19} /> 演示：验机通过并结算</>}
            </button>
          )}
          {settled && <div className="settlement-proof"><ShieldCheck size={18} /> 机况一致 · 无追差 · 全额结算</div>}
        </section>

        <section className="fulfillment-panel">
          <div className="section-heading-row"><div><span className="section-kicker">FULFILLMENT</span><h2>履约进度</h2></div><span className="status-badge">{settled ? '已完成' : '进行中'}</span></div>
          <ol className="fulfillment-timeline">
            <li className="is-done"><span><Check size={15} /></span><div><strong>订单已提交</strong><small>10:30 · 预估到手价 ¥{formatMoney(quote.finalPrice)}</small></div></li>
            <li className="is-done"><span><Check size={15} /></span><div><strong>{cOrder.method === '上门回收' ? '上门预约已确认' : '顺丰取件已预约'}</strong><small>{cOrder.slot}</small></div></li>
            <li className={settled ? 'is-done' : 'is-current'}><span>{settled ? <Check size={15} /> : 3}</span><div><strong>专业验机</strong><small>{settled ? '10:31 · 机况与描述一致' : '等待演示触发验机结果'}</small></div></li>
            <li className={settled ? 'is-done' : ''}><span>{settled ? <Check size={15} /> : 4}</span><div><strong>结算货款</strong><small>{settled ? '10:32 · 全额到账（模拟）' : '验机确认后进入结算'}</small></div></li>
          </ol>
          <div className="order-info-grid">
            <div><span>回收设备</span><strong>{quote.modelName}</strong></div>
            <div><span>机况</span><strong>{quote.input.grade} · {quote.input.functionStatus}</strong></div>
            <div><span>联系人</span><strong>{cOrder.contact} · {cOrder.phone.slice(0, 3)}****{cOrder.phone.slice(-4)}</strong></div>
            <div><span>{cOrder.method === '上门回收' ? '上门地址' : '取件地址'}</span><strong>{cOrder.address}</strong></div>
          </div>
          <details className="delivery-guide">
            <summary><Truck size={17} /> {cOrder.method === '上门回收' ? '上门前请准备' : '寄件前请准备'}</summary>
            <ul>
              <li>退出华为账号，解绑 eSIM 并恢复出厂设置。</li>
              <li>准备原装充电器与包装盒，按自述配件一并交付。</li>
              <li>{cOrder.method === '上门回收' ? '工程师现场验机，确认结果后演示打款。' : '录制封箱视频，使用平台到付面单，无需预付运费。'}</li>
            </ul>
          </details>
          <div className="fulfillment-actions">
            <button className="button button-dark" onClick={() => { resetDemo(); navigate('/c/scan'); window.location.reload() }}><RotateCcw size={17} /> 重置并再演示一单</button>
            <button className="button button-ghost" onClick={() => navigate('/')}>返回角色首页</button>
          </div>
        </section>
      </div>
      <section className="future-capabilities page-width" aria-labelledby="future-capabilities-title">
        <div className="section-heading-row"><div><span className="section-kicker">BUILT FOR THE NEXT MODEL</span><h2 id="future-capabilities-title">当前是图文识别估价版，后续能力不必推倒重做</h2></div><span className="status-badge">架构预留</span></div>
        <div className="future-capability-grid">
          <article><Camera size={22} /><span className="capability-status is-current">当前版本</span><h3>图文识别估价</h3><p>图片采集、机况核对、透明定价和订单履约已跑通演示闭环。</p><code>imageValuationAdapter</code></article>
          <article><Video size={22} /><span className="capability-status">接口预留</span><h3>视频远程验机</h3><p>未来接入连续帧与远程验机结果，复用现有机况确认和二次定价链路。</p><code>videoInspectionAdapter</code></article>
          <article><Bluetooth size={22} /><span className="capability-status">接口预留</span><h3>蓝牙自动故障诊断</h3><p>未来读取设备连接与诊断结果，自动回填功能项，仍由用户最终确认。</p><code>bluetoothDiagnosticsAdapter</code></article>
        </div>
        <p className="future-boundary">视频验机和蓝牙诊断当前仅展示演进接口，不具备真实连接或检测能力。</p>
      </section>
    </main>
  )
}
