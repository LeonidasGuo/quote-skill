import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import {
  ArrowRight,
  Bot,
  Camera,
  Check,
  ClipboardCheck,
  Compass,
  Copy,
  LockKeyhole,
  MessageCircleMore,
  Pencil,
  SearchCheck,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Truck,
  UserRound,
} from 'lucide-react'
import AgentTrace from '../components/AgentTrace'
import { PricingReasoning, RoleHeader, StepRail, Toast, useAutoDismissToast } from '../components/Common'
import { copyText } from '../lib/actions'
import {
  getCAgentTrace,
  getCResearch,
  getProjectedCValue,
  type AgentTraceStep,
} from '../lib/intelligence'
import {
  calculateCQuote,
  defaultCValuation,
  formatMoney,
  getCTransparency,
  getCValuationReasoning,
  MODELS,
  type CValuation,
  type CValuationInput,
  type PricingReasoningStep,
} from '../lib/pricing'
import { useDemoStore } from '../store'

type StepKey = keyof CValuationInput
type ConsumerToolId = 'photo' | 'timing' | 'method' | 'evidence' | 'privacy' | 'handover'
interface ChatStep {
  key: StepKey
  question: string
  options: Array<{ label: string; value: string }>
}
interface ChatAction { label: string; to: string }
interface ChatMessage {
  id: number
  sender: 'assistant' | 'user'
  text: string
  time: string
  quote?: CValuation
  reasoning?: PricingReasoningStep[]
  reasoningOpen?: boolean
  trace?: AgentTraceStep[]
  bullets?: string[]
  action?: ChatAction
  copyPayload?: string
}

const steps: ChatStep[] = [
  { key: 'model', question: '先告诉我手表型号吧。点击下面的示例，或直接在输入框告诉我。', options: Object.values(MODELS).map((model) => ({ label: model.name, value: model.key })) },
  { key: 'grade', question: '整体成色更接近哪一档？按日常佩戴痕迹选择就可以。', options: [{ label: '96新靓机 · 几乎无痕迹', value: '96新靓机' }, { label: '91新小花 · 轻微使用痕迹', value: '91新小花' }, { label: '82新大花 · 明显磨损', value: '82新大花' }] },
  { key: 'functionStatus', question: '功能状态怎么样？屏幕、触控、充电、心率等功能是否正常？', options: [{ label: '功能全部正常', value: '功能全部正常' }, { label: '续航明显衰减', value: '续航明显衰减' }, { label: '屏幕显示异常', value: '屏幕显示异常' }] },
  { key: 'accessories', question: '最后确认配件：包装盒、充电器和原装表带还在吗？', options: [{ label: '全套配件都在', value: '全套配件' }, { label: '单机 + 充电器', value: '单机+充电器' }, { label: '仅单机', value: '仅单机' }] },
]
const stepLabels: Record<StepKey, string> = { model: '型号', grade: '成色', functionStatus: '功能', accessories: '配件' }
const defaultCondition: Pick<CValuationInput, 'grade' | 'functionStatus' | 'accessories'> = {
  grade: '96新靓机',
  functionStatus: '功能全部正常',
  accessories: '全套配件',
}
const consumerTools: Array<{ id: ConsumerToolId; label: string; prompt: string; icon: typeof Camera }> = [
  { id: 'photo', label: '上传素材', prompt: '我想上传演示素材重新估价', icon: Camera },
  { id: 'timing', label: '现在卖吗', prompt: '现在卖还是再等等？', icon: Compass },
  { id: 'method', label: '上门或邮寄', prompt: '上门和邮寄怎么选？', icon: Truck },
  { id: 'evidence', label: '行情依据', prompt: '这笔价格的行情依据是什么？', icon: SearchCheck },
  { id: 'privacy', label: '隐私清除', prompt: '出售前怎样清除隐私？', icon: ShieldCheck },
  { id: 'handover', label: '验机防争议', prompt: '怎样避免验机和交接争议？', icon: ClipboardCheck },
]
const initialMessages: ChatMessage[] = [
  { id: 1, sender: 'assistant', text: '你好，我是 TickCirc 的报价 Agent。告诉我你想卖什么，我会先给透明初估，再逐项确认机况。', time: '10:28' },
  { id: 2, sender: 'assistant', text: '例如：“我想卖一块华为 WATCH GT 5”，或者直接告诉我型号。', time: '10:28' },
]
const boundaryBullets = [
  '当前结果是基于用户描述和虚构数据的透明初估，不是验机后的最终回收价。',
  '外观、功能、配件及其他影响回收的实际状态仍需验机确认。',
  '验机结果与描述不一致时需要重新定级和报价。',
  '当前演示不代表已经完成真实验机、物流或打款。',
]
const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms))
const normalize = (value: string) => value.toLowerCase().replace(/[\s+＋·\-—_]/g, '')

function matchStepOption(step: ChatStep, input: string) {
  const text = normalize(input)
  const direct = step.options.find((option) => text.includes(normalize(option.value)) || text.includes(normalize(option.label)) || normalize(option.label).includes(text))
  if (direct) return direct.value
  if (step.key === 'model') {
    if (/gt5/.test(text)) return 'gt5'
    if (/watch5/.test(text)) return 'watch5'
    if (/gt4/.test(text)) return 'gt4'
  }
  const aliases: Record<string, string[]> = {
    '96新靓机': ['靓机', '96新', '几乎全新'],
    '91新小花': ['小花', '91新', '轻微划痕'],
    '82新大花': ['大花', '82新', '明显磨损'],
    '功能全部正常': ['正常', '没故障', '功能好'],
    '续航明显衰减': ['续航差', '电池差', '掉电快'],
    '屏幕显示异常': ['屏幕坏', '显示异常', '花屏'],
    '全套配件': ['全套', '配件齐', '包装在'],
    '单机+充电器': ['有充电器', '没盒子', '单机加充电器', '单机充电器', '带充电器'],
    '仅单机': ['只有手表', '单表', '没配件'],
  }
  return step.options.find((option) => aliases[option.value]?.some((alias) => text.includes(normalize(alias))))?.value
}

function firstMissingIndex(answers: Partial<CValuationInput>) {
  return steps.findIndex((step) => !answers[step.key])
}

function withDefaultAssumptions(answers: Partial<CValuationInput>): CValuationInput | null {
  if (!answers.model) return null
  return {
    model: answers.model,
    grade: answers.grade ?? defaultCondition.grade,
    functionStatus: answers.functionStatus ?? defaultCondition.functionStatus,
    accessories: answers.accessories ?? defaultCondition.accessories,
  }
}

function InspectionBoundary({ compact = false }: { compact?: boolean }) {
  return (
    <section className={`inspection-boundary${compact ? ' is-compact' : ''}`} aria-label="验机边界">
      <div className="inspection-boundary-title"><ShieldAlert size={20} /><strong>验机边界</strong></div>
      <ul>
        {boundaryBullets.map((item) => <li key={item}>{item}</li>)}
      </ul>
    </section>
  )
}

export default function CChatPage() {
  const navigate = useNavigate()
  const { setCValuation } = useDemoStore()
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages)
  const [answers, setAnswers] = useState<Partial<CValuationInput>>({})
  const [stepIndex, setStepIndex] = useState(0)
  const [editingKey, setEditingKey] = useState<StepKey | null>(null)
  const [busy, setBusy] = useState(false)
  const [traceStage, setTraceStage] = useState(-1)
  const [activeTrace, setActiveTrace] = useState<AgentTraceStep[]>([])
  const [input, setInput] = useState('')
  const [inputError, setInputError] = useState('')
  const [toast, setToast] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const idRef = useRef(2)
  const scrollRef = useRef<HTMLDivElement>(null)
  useAutoDismissToast(setToast, toast)
  const missingIndex = firstMissingIndex(answers)
  const complete = missingIndex === -1
  const knownCount = steps.length - Math.max(0, missingIndex === -1 ? 0 : missingIndex)
  const displayInput = withDefaultAssumptions(answers)
  const displayQuote = displayInput ? calculateCQuote(displayInput) : null
  const activeQuote = displayQuote ?? defaultCValuation
  const missingLabels = steps.filter((step) => !answers[step.key]).map((step) => stepLabels[step.key])

  useEffect(() => {
    const container = scrollRef.current
    if (!container) return
    const latestMessage = messages[messages.length - 1]
    if (!busy && latestMessage?.reasoningOpen) {
      const rows = container.querySelectorAll('.message-row.is-assistant')
      const target = rows[rows.length - 1]
      if (target) {
        const top = target.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop - 6
        container.scrollTo({ top, behavior: 'smooth' })
        return
      }
    }
    container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' })
  }, [messages, busy, traceStage])

  function reset() {
    setMessages(initialMessages)
    setAnswers({})
    setStepIndex(0)
    setEditingKey(null)
    setBusy(false)
    setTraceStage(-1)
    setActiveTrace([])
    setInput('')
    setInputError('')
    setDrawerOpen(false)
    idRef.current = 2
  }

  function nextMessage(sender: 'assistant' | 'user', text: string, extras: Partial<ChatMessage> = {}): ChatMessage {
    idRef.current += 1
    return { id: idRef.current, sender, text, time: idRef.current < 6 ? '10:29' : '10:30', ...extras }
  }

  async function playTrace(trace: AgentTraceStep[], delay = 400) {
    setActiveTrace(trace)
    for (let index = 0; index < trace.length; index += 1) {
      setTraceStage(index)
      await wait(delay)
    }
    setTraceStage(trace.length)
  }

  function startEdit(key: StepKey) {
    if (busy) return
    const index = steps.findIndex((step) => step.key === key)
    if (index < 0) return
    setEditingKey(key)
    setStepIndex(index)
    setInput('')
    setInputError('')
    setDrawerOpen(false)
    setMessages((current) => [...current, nextMessage('assistant', `要修改${stepLabels[key]}，请直接选择或输入新的${stepLabels[key]}；其它已确认项会保持不变，报价会同步重算。`)])
  }

  async function answerStep(displayText: string, value?: string) {
    if (busy) return
    const step = steps[stepIndex]
    const selectedValue = value ?? matchStepOption(step, displayText)
    setMessages((current) => [...current, nextMessage('user', displayText)])
    setInput('')
    setInputError('')
    setBusy(true)
    if (!selectedValue) {
      await wait(380)
      setMessages((current) => [...current, nextMessage('assistant', `我还不确定“${displayText}”对应哪一档，暂时没有擅自按默认机况计算。请点击下方选项，或补充更明确的描述。`)])
      setBusy(false)
      return
    }
    const nextAnswers = { ...answers, [step.key]: selectedValue } as Partial<CValuationInput>
    setAnswers(nextAnswers)

    if (step.key === 'model' && !editingKey && firstMissingIndex(nextAnswers) !== -1) {
      const previewInput = withDefaultAssumptions(nextAnswers)
      const previewQuote = previewInput ? calculateCQuote(previewInput) : null
      await wait(430)
      if (previewInput && previewQuote) {
        setMessages((current) => [...current, nextMessage('assistant', `收到。${MODELS[previewInput.model].name} 的演示基准价是 ¥${formatMoney(previewQuote.basePrice)}。已知：型号 = ${MODELS[previewInput.model].name}；默认假设：成色 = 96新靓机 · 功能 = 全部正常 · 配件 = 全套。基于以上，透明初估到手价 = ¥${formatMoney(previewQuote.finalPrice)}。这不是最终价，机况确认后会更新。`, { reasoning: getCValuationReasoning(previewInput) }), nextMessage('assistant', steps[1].question)])
      }
      setStepIndex(1)
      setBusy(false)
      return
    }

    const nextMissing = firstMissingIndex(nextAnswers)
    if (nextMissing === -1) {
      const finalInput = withDefaultAssumptions(nextAnswers)
      if (!finalInput) {
        setBusy(false)
        return
      }
      const quote = calculateCQuote(finalInput)
      const trace = getCAgentTrace(quote)
      await playTrace(trace, editingKey ? 260 : 390)
      setCValuation(quote)
      setMessages((current) => [...current, nextMessage('assistant', `${editingKey ? `已把${stepLabels[step.key]}更新为“${displayText}”，并` : '4 项信息已齐，'}按同一套本地规则同步重算。基础估价为 ¥${formatMoney(quote.basePrice)}；叠加新人加价券（虚构演示）后，当前预估到手价是 ¥${formatMoney(quote.finalPrice)}，完整算价过程如下。`, { quote, reasoning: getCValuationReasoning(finalInput), reasoningOpen: true, trace })])
      setStepIndex(steps.length)
      setEditingKey(null)
      setBusy(false)
      return
    }

    await wait(430)
    const nextStep = steps[nextMissing]
    const previewInput = withDefaultAssumptions(nextAnswers)
    setMessages((current) => [...current, nextMessage('assistant', nextStep.question, { reasoning: previewInput ? getCValuationReasoning(previewInput) : undefined })])
    setStepIndex(nextMissing)
    setEditingKey(null)
    setBusy(false)
  }

  async function runTool(toolId: ConsumerToolId, customPrompt?: string) {
    if (busy) return
    if (toolId === 'photo') {
      navigate('/c/scan')
      return
    }
    const tool = consumerTools.find((item) => item.id === toolId)
    if (!tool) return
    const quote = activeQuote
    const transparency = getCTransparency(quote)
    const research = getCResearch(quote)
    setMessages((current) => [...current, nextMessage('user', customPrompt ?? tool.prompt)])
    setBusy(true)
    setTraceStage(-1)
    setInput('')
    setInputError('')
    let response: Partial<ChatMessage> = {}
    if (toolId === 'timing') {
      const seven = getProjectedCValue(quote, 7)
      const thirty = getProjectedCValue(quote, 30)
      response = { text: `按当前 ¥${formatMoney(quote.finalPrice)} 计算，等待 7 天的演示残值约 ¥${formatMoney(seven.price)}，等待 30 天约 ¥${formatMoney(thirty.price)}。如果已经闲置，优先锁价；仍高频使用则不必为了折旧仓促出售。`, bullets: [`7 天演示损失 ¥${formatMoney(seven.loss)}`, `30 天演示损失 ¥${formatMoney(thirty.loss)}`, '残值曲线不是未来价格承诺'], action: { label: '打开售机决策助手', to: '/c/decision' } }
      await wait(520)
    } else if (toolId === 'method') {
      response = { text: '当前演示上门与邮寄同价，选择重点应放在时间和交接方式，而不是被“邮寄更高价”牵着走。', bullets: ['想快、想当面确认：选工程师上门', '不想安排接待：选顺丰取件，务必连续封箱录像', '价格优先：先锁价并缩短等待时间'], action: { label: '按我的偏好推荐交易方式', to: '/c/decision' } }
      await wait(480)
    } else if (toolId === 'evidence') {
      const trace = getCAgentTrace(quote)
      await playTrace(trace, 260)
      response = { trace, text: `我核对了 ${research.rawSamples} 条内置演示样本，剔除 ${research.rawSamples - research.validSamples} 条异常与口径不符样本。同机况虚构平台均价为 ¥${formatMoney(transparency.industryAverage)}，不是拿靓机高价与故障机报价混比。`, bullets: research.sources.map((source) => `${source.name}：${source.samples} 条归一样本，代表价 ¥${formatMoney(source.normalizedPrice)}`), action: { label: '展开完整行情证据链', to: '/c/quote' } }
    } else if (toolId === 'privacy') {
      response = { text: '建议按“先备份、再解绑、最后恢复出厂”的顺序处理，避免恢复出厂后才发现账号或支付卡未解绑。', bullets: ['备份健康与运动数据', '退出华为账号并关闭查找设备', '解绑蓝牙、eSIM、门禁卡和支付卡', '恢复出厂后确认进入开机向导'], action: { label: '打开可勾选隐私与交接清单', to: '/c/decision' } }
      await wait(450)
    } else {
      response = { text: '最重要的不是反复说“拒绝到手刀”，而是让机况、配件和交接证据在交易前就一致。', bullets: ['拍摄序列号、屏幕、边框与功能状态', '配件逐项入镜，和下单描述保持一致', '上门先确认验机结果再交付；邮寄连续录制封箱', '任何新增扣减都要求对应证据与公开标准'], copyPayload: 'TickCirc 验机交接清单：序列号与机况录像；配件逐项入镜；退出账号并恢复出厂；上门先确认验机结果；邮寄连续封箱并保留面单。', action: { label: '生成我的交接安心清单', to: '/c/decision' } }
      await wait(480)
    }
    setMessages((current) => [...current, nextMessage('assistant', response.text ?? '', response)])
    setBusy(false)
  }

  function submitCustom(event: FormEvent) {
    event.preventDefault()
    const value = input.trim()
    if (busy) return
    if (!value) {
      setInputError(complete ? '可以继续问行情、出售时机、交易方式或隐私清除。' : '请先输入内容，或点击上方示例消息。')
      return
    }
    if (!complete || editingKey) {
      void answerStep(value)
      return
    }
    if (/拍照|上传|素材/.test(value)) void runTool('photo', value)
    else if (/行情|依据|怎么算|为什么|比价/.test(value)) void runTool('evidence', value)
    else if (/隐私|账号|出厂|解绑/.test(value)) void runTool('privacy', value)
    else if (/到手刀|验机|封箱|争议/.test(value)) void runTool('handover', value)
    else if (/上门|邮寄|取件|怎么交易/.test(value)) void runTool('method', value)
    else if (/等等|现在卖|时机|贬值|降价/.test(value)) void runTool('timing', value)
    else {
      setMessages((current) => [...current, nextMessage('user', value), nextMessage('assistant', '这个问题可以拆成行情依据、出售时机、交易方式或交接风险。你可以直接点下方工具，我会按本单报价继续计算；若需修改机况，请在右侧报价工作区点对应项的“修改”。', { action: { label: '先打开售机决策助手', to: '/c/decision' } })])
      setInput('')
    }
  }

  async function copyMessage(payload: string) {
    try {
      await copyText(payload)
      setToast('清单已复制，可发给家人或留作交接记录')
    } catch {
      setToast('复制受限，请进入决策助手保存清单')
    }
  }

  function openQuoteDetail() {
    if (complete) {
      navigate('/c/quote')
      return
    }
    setToast(`还差 ${missingLabels.length} 项信息：${missingLabels.join('、')}。先完成追问，再看完整比价。`)
  }

  function renderWorkspacePanel(mobile = false) {
    return (
      <div className={mobile ? 'c-workspace-panel is-mobile' : 'c-workspace-panel'}>
        <span className="section-kicker">QUOTE WORKSPACE</span>
        <h2>报价工作区</h2>
        <p>对话里的每一项回答都会进入同一套本地定价规则；这里同步展示已知条件、默认假设和可复核结果。</p>

        <div className="c-workspace-status" aria-label="当前任务阶段与信息完整度">
          <span><i /> 当前阶段：{complete ? '结果已生成' : `待确认 · ${stepLabels[steps[Math.min(stepIndex, steps.length - 1)].key]}`}</span>
          <strong>信息完整度 {complete ? steps.length : knownCount}/{steps.length}</strong>
        </div>

        <dl className="answer-summary c-answer-summary">
          {steps.map((step) => {
            const value = answers[step.key]
            const assumedValue = step.key === 'grade' ? defaultCondition.grade : step.key === 'functionStatus' ? defaultCondition.functionStatus : defaultCondition.accessories
            const displayValue = step.key === 'model'
              ? (value ? MODELS[value as CValuationInput['model']].name : '待提供')
              : (value ?? (displayInput ? `默认假设 · ${assumedValue}` : '待提供'))
            return (
              <div key={step.key}>
                <dt>{stepLabels[step.key]}</dt>
                <dd>{displayValue}</dd>
                <button type="button" onClick={() => startEdit(step.key)} disabled={busy} aria-label={`修改${stepLabels[step.key]}`}><Pencil size={13} /> 修改</button>
              </div>
            )
          })}
        </dl>

        {displayQuote && displayInput ? (
          <div className="c-live-quote" aria-live="polite">
            <span>{complete ? '当前预估到手价' : '透明初估 · 含默认假设'}</span>
            <strong><small>¥</small>{formatMoney(displayQuote.finalPrice)}</strong>
            <p>基础 {formatMoney(displayQuote.basePrice)} + 新人加价券（虚构演示）{displayQuote.coupon}</p>
            {!complete && <small>默认假设：{missingLabels.length ? `待确认 ${missingLabels.join('、')}` : '无'}；补齐后按最新回答重算。</small>}
            <PricingReasoning steps={getCValuationReasoning(displayInput)} />
          </div>
        ) : (
          <div className="c-live-quote is-empty"><span>等待型号</span><strong>先给透明初估</strong><p>说出型号后，会同时列出已知条件和默认假设。</p></div>
        )}

        <InspectionBoundary compact={mobile} />

        <div className="c-workspace-actions">
          <button type="button" className="button button-coral" onClick={openQuoteDetail}>查看完整比价明细 <ArrowRight size={17} /></button>
          <button type="button" className="button button-ghost" onClick={() => navigate('/c/decision')}>继续判断现在卖是否合适 <Compass size={16} /></button>
          <button type="button" className="button button-ghost" onClick={() => navigate('/c/scan')}>上传演示素材 <Camera size={16} /></button>
        </div>
      </div>
    )
  }

  return (
    <main className="role-page c-page">
      <RoleHeader role="C" page="AI 报价任务" purpose="透明初估 · 信息追问 · 验机边界" backTo="/" onReset={reset} />
      <div className="c-chat-layout page-width">
        <section className="chat-panel consumer-chat" aria-label="报价任务对话">
          <div className="chat-titlebar"><div className="chat-agent-avatar"><MessageCircleMore size={21} /></div><div><strong>TickCirc · 报价 Agent</strong><span><i /> 在线 · 任务对话与执行状态</span></div><span className="chat-secure"><LockKeyhole size={14} /> 隐私保护</span></div>
          <StepRail steps={['型号', '成色', '功能', '配件', '结果']} current={complete ? steps.length : stepIndex} />
          <div className="chat-date-divider"><span>2026 年 12 月 6 日 · 演示会话</span></div>
          <div className="chat-scroll" ref={scrollRef} aria-live="polite">
            {messages.map((message) => (
              <div key={message.id} className={`message-row is-${message.sender}`}>
                <div className="message-avatar" aria-hidden="true">{message.sender === 'assistant' ? <Bot size={18} /> : <UserRound size={18} />}</div>
                <div className="message-content">
                  <div className="message-bubble">{message.text}</div>
                  {message.bullets && <ul className="chat-answer-bullets">{message.bullets.map((item) => <li key={item}><Check size={14} />{item}</li>)}</ul>}
                  {message.trace && <AgentTrace steps={message.trace} activeIndex={message.trace.length} />}
                  {message.reasoning && <PricingReasoning steps={message.reasoning} defaultOpen={message.reasoningOpen} />}
                  {message.quote && <div className="chat-quote-card"><span>当前预估到手价</span><strong><small>¥</small>{formatMoney(message.quote.finalPrice)}</strong><p>基础 {formatMoney(message.quote.basePrice)} + 新人加价券（虚构演示）{message.quote.coupon}</p><button onClick={() => navigate('/c/quote')}>查看比价明细 <ArrowRight size={16} /></button><button className="chat-quote-decision" onClick={() => navigate('/c/decision')}>继续判断现在卖是否合适 <Compass size={15} /></button></div>}
                  {message.action && <button className="chat-message-action" onClick={() => navigate(message.action?.to ?? '/')}>{message.action.label}<ArrowRight size={15} /></button>}
                  {message.copyPayload && <button className="chat-message-copy" onClick={() => void copyMessage(message.copyPayload ?? '')}><Copy size={14} /> 复制这份清单</button>}
                  <time>{message.time}</time>
                </div>
              </div>
            ))}
            {traceStage >= 0 && traceStage < activeTrace.length && <AgentTrace steps={activeTrace} activeIndex={traceStage} defaultOpen />}
            {busy && traceStage < 0 && <div className="message-row is-assistant"><div className="message-avatar"><Bot size={18} /></div><div className="message-content"><div className="message-bubble typing-bubble"><i /><i /><i /><span>助手正在理解你的问题</span></div></div></div>}
          </div>

          <div className="chat-composer-area">
            {!complete || editingKey ? <div className="quick-replies" aria-label="可点击的对话建议">{steps[Math.min(stepIndex, steps.length - 1)].options.map((option) => <button key={option.value} disabled={busy} onClick={() => void answerStep(option.label, option.value)}>{option.label}</button>)}</div> : <div className="chat-complete-actions"><button className="button button-coral" onClick={openQuoteDetail}>进入比价定档 <ArrowRight size={18} /></button><button className="button button-ghost" onClick={reset}>重新估价</button></div>}
            <div className="chat-tool-dock"><div><span><Sparkles size={14} /> 常用售机工具</span><small>{complete ? '按本单报价回答' : '上传素材为本地演示识别；完成估价后工具按本单报价回答'}</small></div><div className="chat-tool-grid">{consumerTools.map((tool) => { const Icon = tool.icon; return <button key={tool.id} disabled={busy} onClick={() => void runTool(tool.id)}><Icon size={15} />{tool.label}</button> })}</div></div>
            <form className="chat-composer" onSubmit={submitCustom}><label className="sr-only" htmlFor="c-chat-input">输入手表信息或交易问题</label><input id="c-chat-input" value={input} onChange={(event) => { setInput(event.target.value); setInputError('') }} placeholder={busy ? '助手回复中…' : complete ? '继续问：现在卖吗、上门还是邮寄…' : '输入型号或机况，例如：我想卖一块华为 WATCH GT 5'} disabled={busy} /><button type="submit" disabled={busy} aria-label="发送消息"><Send size={19} /><span>发送</span></button></form>
            {inputError && <p className="composer-error" role="alert">{inputError}</p>}
          </div>
        </section>

        <aside className="chat-context-panel c-workspace-aside" aria-label="报价、风险与依据工作区">
          {renderWorkspacePanel()}
        </aside>
      </div>

      {displayQuote && <button type="button" className="c-mobile-result-fab" onClick={() => setDrawerOpen(true)}>查看报价工作区 <strong>¥{formatMoney(displayQuote.finalPrice)}</strong></button>}
      {drawerOpen && displayQuote && (
        <div className="c-mobile-drawer-overlay" onClick={() => setDrawerOpen(false)} role="presentation">
          <section className="c-mobile-drawer" aria-label="报价工作区" onClick={(event) => event.stopPropagation()}>
            <div className="c-mobile-drawer-handle"><span /></div>
            <button type="button" className="c-mobile-drawer-close" onClick={() => setDrawerOpen(false)} aria-label="关闭报价工作区">×</button>
            <div className="c-mobile-drawer-content">{renderWorkspacePanel(true)}</div>
          </section>
        </div>
      )}
      {toast && <Toast message={toast} />}
    </main>
  )
}
