import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import {
  ArrowLeft,
  BrainCircuit,
  Check,
  ChevronDown,
  CircleHelp,
  Home,
  RotateCcw,
  Watch,
  X,
} from 'lucide-react'
import type { PricingReasoningStep } from '../lib/pricing'
import { useDemoStore } from '../store'

export function BrandMark({ compact = false, inverse = false }: { compact?: boolean; inverse?: boolean }) {
  return (
    <div className={`brand-mark ${inverse ? 'is-inverse' : ''}`} aria-label="TickCirc">
      <span className="brand-symbol" aria-hidden="true"><Watch size={compact ? 19 : 22} strokeWidth={1.8} /></span>
      <span className="brand-words">
        <strong>TickCirc</strong>
        {!compact && <small>QUOTESKILL · DEMO</small>}
      </span>
    </div>
  )
}

interface RoleHeaderProps {
  role: 'C' | 'B'
  page: string
  purpose: string
  backTo?: string
  onReset?: () => void
}

export function RoleHeader({ role, page, purpose, backTo, onReset }: RoleHeaderProps) {
  const navigate = useNavigate()
  const { resetDemo } = useDemoStore()

  function resetAndRestart() {
    resetDemo()
    if (onReset) onReset()
    else navigate(role === 'C' ? '/c/chat' : '/b/workspace')
    // A full reload clears page-local drafts and cancels pending demo timers.
    window.location.reload()
  }

  return (
    <header className={`role-header role-${role.toLowerCase()}`}>
      <div className="role-header-main">
        <button className="icon-button" onClick={() => backTo ? navigate(backTo) : navigate('/')} aria-label="返回上一页">
          <ArrowLeft size={20} />
        </button>
        <BrandMark compact inverse={role === 'B'} />
        <div className="role-header-actions">
          <button className="icon-button" onClick={resetAndRestart} aria-label="一键重置本次演示" title="清空本次演示并重新开始">
            <RotateCcw size={18} />
          </button>
          <button className="icon-button" onClick={() => navigate('/')} aria-label="返回角色首页">
            <Home size={19} />
          </button>
        </div>
      </div>
      <div className="role-context">
        <span className="role-code">{role} 端 · {role === 'C' ? '个人用户' : '实体商家'}</span>
        <strong>{page}</strong>
        <span>{purpose}</span>
        <span className="demo-flag">演示数据</span>
      </div>
    </header>
  )
}

export function Toast({ message, tone = 'success' }: { message: string; tone?: 'success' | 'error' | 'info' }) {
  return (
    <div className={`toast toast-${tone}`} role="status" aria-live="polite">
      <span className="toast-dot" aria-hidden="true" />
      {message}
    </div>
  )
}

// Shared with pages that already consume the nearby feedback primitives.
// eslint-disable-next-line react-refresh/only-export-components
export function useAutoDismissToast(setMessage: (message: string) => void, message: string) {
  useEffect(() => {
    if (!message) return
    const timer = window.setTimeout(() => setMessage(''), 2400)
    return () => window.clearTimeout(timer)
  }, [message, setMessage])
}

export function StepRail({ steps, current, dark = false }: { steps: string[]; current: number; dark?: boolean }) {
  return (
    <ol className={`step-rail ${dark ? 'is-dark' : ''}`} aria-label="演示进度">
      {steps.map((step, index) => (
        <li key={step} className={index < current ? 'is-done' : index === current ? 'is-current' : ''}>
          <span className="step-node">{index < current ? <Check size={13} /> : index + 1}</span>
          <span>{step}</span>
        </li>
      ))}
    </ol>
  )
}

export function WatchVisual({ dark = false }: { dark?: boolean }) {
  return (
    <div className={`watch-visual ${dark ? 'is-dark' : ''}`} aria-hidden="true">
      <div className="watch-strap watch-strap-top" />
      <div className="watch-case">
        <div className="watch-screen">
          <span>10:28</span>
          <small>DEC 06</small>
          <i />
        </div>
      </div>
      <div className="watch-strap watch-strap-bottom" />
    </div>
  )
}

const assumptions = [
  ['演示时间', '统一设定为 2026 年 12 月 6 日 10:28—10:32，上门预约为当日 14:00—16:00。'],
  ['演示机型', '华为 WATCH GT 5 46mm、WATCH 5 46mm、WATCH GT 4 46mm；默认展示 GT 5。'],
  ['C 端默认机况', '96 新靓机、功能全部正常、全套配件；基础估价 ¥1,180，新人加价券（虚构演示）¥80，预估到手 ¥1,260。'],
  ['三平台基准价', '靓机基准为心回收 ¥1,160、旋旋回收 ¥1,210、翻身回收 ¥1,240，均价 ¥1,203；平台名与报价均为虚构演示数据，非实时查询，亦非已对接渠道。'],
  ['动态 Agent 轨迹', '5／6 步动态路径展示可复核的任务步骤、工具名、数据来源与计算依据，不展示或虚构模型隐层思维；逐步播放仅用于呈现任务状态。'],
  ['多样本行情证据', 'C 端 61 条原始演示样本剔除 3 条后保留 58 条；B 端 81 条剔除 3 条后保留 78 条。来源、样本量、区间、清洗原因和归一规则均为内置演示快照，非实时全网查询。'],
  ['残值与方式推荐', '基于内置折损假设的 0／7／30 天情景测算，用于演示延后出售可能带来的残值变化，帮助个人卖家理解时间因素；不构成未来行情预测、保价承诺或必然掉价判断。价格、省心、速度偏好只影响演示交易方式建议，用户可手动改选。'],
  ['渠道费用与压力测试', '渠道毛价、费用、结算时效、机况兼容、追差条款与后续降价均为演示；压力后净兜底＝选中渠道净价−模拟降价，最高收货价再扣目标毛利，不构成真实收货承诺。'],
  ['成交与续费 ROI', '成交回写、锁定演示毛利和月费覆盖倍数仅存在当前会话；新入库单使用递增编号，同单重复确认不重复累计，续费只重置报价额度，不清空成交记录。'],
  ['报价与证据凭证', '透明报价、售机决策和门店定价证据文本均由浏览器本地生成与下载，不上传服务器，也不代表第三方平台或兜底商出具的正式凭证。'],
  ['C 端演示口径差值', '默认基础估价 ¥1,180 ＋ 新人加价券（虚构演示）¥80 ＝ 预估到手 ¥1,260；同机况虚构平台均价 ¥1,203，演示口径差值 ¥57（4.7%），仅用于对照，不代表实际高于任何真实平台。'],
  ['拍照与视频识别', '上传文件只在浏览器本地预览。点击识别会载入同一组预标注演示结果，不调用真实视觉模型，也不会分析用户真实图片或视频。'],
  ['B 端默认机况', '91 新小花、轻微使用痕迹、功能正常、单机+充电器、在保 6 个月以上；行情 ¥1,360，兜底 ¥1,300，建议报价 ¥1,175。'],
  ['兜底渠道与波动', '深港数码、华强北优选、云兜快收、鹏程二手及其报价、时间戳和调价日志均为演示数据；自定义扣减只影响本单测算，不伪装成外部调价。'],
  ['盈利口径', '预计兜底盈利＝兜底渠道价−建议对外报价＝¥125；安全毛利率＝¥125÷¥1,300≈9.6%。'],
  ['会员与计费', '门店专业版 ¥39/月含 30 次报价，默认已用 18 次，超额 ¥1.5/次；确认新订单计 1 次，同单改扣减不重复计次。续费仅重置演示额度，不发生真实支付。'],
  ['联系人信息', '演示用户、13800000000、深圳市南山区演示路 1 号（虚构）均为虚构演示信息；订单号、入库单号与成交号由前端生成。'],
  ['未来能力', '视频远程验机、蓝牙故障诊断及无人机、平板、耳机品类仅为架构扩展说明，当前不提供真实连接、检测或报价能力。'],
  ['视觉与适配', 'C 端采用暖白与珊瑚红，B 端采用深海军蓝与青色；375px 起单列，768px／1024px／1200px 逐步分栏。'],
  ['能力边界', '报价内核调用、物流、验机、打款和支付均为前端模拟；数据只保存在当前页面内存，刷新恢复默认，不跨设备同步。'],
]

export function PricingReasoning({
  steps,
  dark = false,
  defaultOpen = false,
}: {
  steps: PricingReasoningStep[]
  dark?: boolean
  defaultOpen?: boolean
}) {
  const [expanded, setExpanded] = useState(defaultOpen)

  return (
    <details
      className={`agent-reasoning ${dark ? 'is-dark' : ''}`}
      open={expanded}
      onToggle={(event) => setExpanded(event.currentTarget.open)}
    >
      <summary>
        <span className="reasoning-symbol"><BrainCircuit size={17} /></span>
        <span className="reasoning-heading">
          <strong>算价思考过程</strong>
          <small>{steps.length} 步可复核计算 · {expanded ? '点击收起' : '点击展开'}</small>
        </span>
        <ChevronDown className="reasoning-chevron" size={17} />
      </summary>
      <ol className="reasoning-steps">
        {steps.map((step, index) => (
          <li key={`${step.title}-${index}`} className={step.isResult ? 'is-result' : ''}>
            <span className="reasoning-step-index">{String(index + 1).padStart(2, '0')}</span>
            <div>
              <strong>{step.title}</strong>
              <p>{step.detail}</p>
              <code>{step.formula}</code>
            </div>
          </li>
        ))}
      </ol>
      <p className="reasoning-note">展示可复核的演示计算依据，金额与后续页面保持一致。</p>
    </details>
  )
}

export function AssumptionsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      className="assumptions-dialog"
      onCancel={(event) => { event.preventDefault(); onClose() }}
      onClick={(event) => { if (event.target === ref.current) onClose() }}
      aria-labelledby="assumptions-title"
    >
      <div className="dialog-panel">
        <div className="dialog-heading">
          <div>
            <span className="section-kicker">DEMO ASSUMPTIONS</span>
            <h2 id="assumptions-title">演示数据假设清单</h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="关闭假设清单"><X size={20} /></button>
        </div>
        <p className="dialog-intro">以下均为黑客松演示口径，用于保证两条业务链路数字一致，不构成实时回收报价。</p>
        <dl className="assumption-list">
          {assumptions.map(([term, detail]) => (
            <div key={term}><dt>{term}</dt><dd>{detail}</dd></div>
          ))}
        </dl>
        <button className="button button-dark button-full" onClick={onClose}>我已了解，继续演示</button>
      </div>
    </dialog>
  )
}

export function AssumptionsButton({ onClick, inverse = false }: { onClick: () => void; inverse?: boolean }) {
  return (
    <button className={`text-button ${inverse ? 'is-inverse' : ''}`} onClick={onClick}>
      <CircleHelp size={16} /> 演示假设清单
    </button>
  )
}

export function Field({ label, children, error }: { label: string; children: ReactNode; error?: string }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {error && <small className="field-error" role="alert">{error}</small>}
    </label>
  )
}
