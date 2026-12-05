import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import {
  ArrowRight,
  BadgeDollarSign,
  Bot,
  Building2,
  Check,
  Copy,
  Layers3,
  MessagesSquare,
  PlugZap,
  SearchCheck,
  Send,
  ShieldCheck,
  Store,
  TrendingUp,
  TriangleAlert,
  UserRound,
  WalletCards,
  X,
  Zap,
} from 'lucide-react'
import AgentTrace from '../components/AgentTrace'
import BillingCard from '../components/BillingCard'
import { PricingReasoning, RoleHeader, StepRail, Toast, useAutoDismissToast } from '../components/Common'
import { copyText, createBIntakeId } from '../lib/actions'
import { getBAgentTrace, getBResearch, getBSellerPriceAlert, type AgentTraceStep } from '../lib/intelligence'
import {
  calculateBQuote,
  defaultBValuation,
  formatMoney,
  getBValuationReasoning,
  MODELS,
  type BValuation,
  type BValuationInput,
  type PricingReasoningStep,
} from '../lib/pricing'
import { useDemoStore } from '../store'

type MerchantToolId = 'market' | 'floor' | 'negotiate' | 'backup' | 'batch' | 'renewal'
interface BStep { key: keyof BValuationInput; question: string; options: Array<{ label: string; value: string }> }
interface BMessage {
  id: number
  sender: 'assistant' | 'user'
  text: string
  time: string
  quote?: BValuation
  reasoning?: PricingReasoningStep[]
  reasoningOpen?: boolean
  trace?: AgentTraceStep[]
  bullets?: string[]
  action?: { label: string; to: string }
  copyPayload?: string
}

const bSteps: BStep[] = [
  { key: 'model', question: '先录入手表型号，我会按同一口径组织报价。', options: Object.values(MODELS).map((model) => ({ label: model.name, value: model.key })) },
  { key: 'grade', question: '整体成色定哪一档？后续所有渠道都按这一档匹配。', options: [{ label: '96新靓机', value: '96新靓机' }, { label: '91新小花', value: '91新小花' }, { label: '82新大花', value: '82新大花' }] },
  { key: 'appearance', question: '屏幕、边框与表壳的外观磨损如何？', options: [{ label: '无明显划痕', value: '无明显划痕' }, { label: '轻微使用痕迹', value: '轻微使用痕迹' }, { label: '明显磕碰', value: '明显磕碰' }] },
  { key: 'functionStatus', question: '功能是否有故障？故障项会同步进入行情与兜底价扣减。', options: [{ label: '功能全部正常', value: '功能全部正常' }, { label: '续航明显衰减', value: '续航明显衰减' }, { label: '屏幕显示异常', value: '屏幕显示异常' }] },
  { key: 'accessories', question: '最后录入配件。完成后我立即测算报价与兜底盈利。', options: [{ label: '全套配件', value: '全套配件' }, { label: '单机 + 充电器', value: '单机+充电器' }, { label: '仅单机', value: '仅单机' }] },
]
const merchantTools: Array<{ id: MerchantToolId; label: string; prompt: string; icon: typeof SearchCheck }> = [
  { id: 'market', label: '全网行情', prompt: '帮我复核全网行情和样本依据', icon: SearchCheck },
  { id: 'floor', label: '最高收货价', prompt: '这台最多能出多少？', icon: BadgeDollarSign },
  { id: 'negotiate', label: '客户议价', prompt: '客人嫌报价低怎么谈？', icon: MessagesSquare },
  { id: 'backup', label: '备选兜底', prompt: '主兜底不接怎么办？', icon: ShieldCheck },
  { id: 'batch', label: '批量测算', prompt: '同机况 10 台批量测算', icon: Layers3 },
  { id: 'renewal', label: '续费账本', prompt: '会员续费值不值？', icon: WalletCards },
]
const initialMessages: BMessage[] = [
  { id: 1, sender: 'assistant', text: '我是门店定价 Agent。像平时接待客人一样告诉我：今天收了什么表、成色和功能怎么样。我来补齐缺失信息并算价。', time: '10:28' },
  { id: 2, sender: 'assistant', text: '也可以直接录入，例如："华为 WATCH GT 5，小花，轻微划痕，功能正常，单机加充电器"。', time: '10:28' },
]
const quickModelChips = [
  { label: '华为 WATCH GT 5', value: 'gt5' },
  { label: '华为 WATCH 5', value: 'watch5' },
  { label: '华为 WATCH GT 4', value: 'gt4' },
]
const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms))
const normalize = (value: string) => value.toLowerCase().replace(/[\s+＋·\-—_]/g, '')

function matchStepOption(step: BStep, input: string) {
  const text = normalize(input)
  const direct = step.options.find((option) => text.includes(normalize(option.value)) || text.includes(normalize(option.label)) || normalize(option.label).includes(text))
  if (direct) return direct.value
  if (step.key === 'model') {
    if (/gt5/.test(text)) return 'gt5'
    if (/watch5/.test(text)) return 'watch5'
    if (/gt4/.test(text)) return 'gt4'
  }
  const aliases: Record<string, string[]> = {
    '96新靓机': ['靓机', '96新'], '91新小花': ['小花', '91新'], '82新大花': ['大花', '82新'],
    '无明显划痕': ['无划痕', '外观好'], '轻微使用痕迹': ['轻微划痕', '使用痕迹'], '明显磕碰': ['磕碰', '外观差'],
    '功能全部正常': ['正常', '没故障'], '续航明显衰减': ['续航差', '电池差', '掉电快'], '屏幕显示异常': ['屏幕坏', '花屏', '显示异常'],
    '全套配件': ['全套', '配件齐'], '单机+充电器': ['有充电器', '没盒子', '单机加充电器', '单机充电器', '带充电器'], '仅单机': ['只有手表', '单表', '没配件'],
  }
  return step.options.find((option) => aliases[option.value]?.some((alias) => text.includes(normalize(alias))))?.value
}

function extractBInputFromText(input: string) {
  const extracted: Partial<BValuationInput> = {}
  bSteps.forEach((item) => {
    const matched = matchStepOption(item, input)
    if (matched) (extracted as Record<keyof BValuationInput, string>)[item.key] = matched
  })
  return extracted
}

function firstMissingBIndex(answers: Partial<BValuationInput>) {
  return bSteps.findIndex((step) => !answers[step.key])
}

function RiskSection({ quote }: { quote?: BValuation }) {
  return (
    <div className="b-risk-card">
      <div className="b-risk-header">
        <TriangleAlert size={20} />
        <strong>业务风险提示</strong>
      </div>
      <ul className="b-risk-list">
        <li>
          <strong>机况复核变化</strong>
          <span>当前机况基于商家/客人描述。实际验机时成色定级、功能复检可能与描述不一致，导致需要重新定级和报价。</span>
        </li>
        <li>
          <strong>行情或兜底价变化</strong>
          <span>演示行情快照为 2026/12/06 10:30 数据。实际收货到渠道结算之间，兜底商报价可能上调或下调。</span>
        </li>
        <li>
          <strong>渠道验收与结算差异</strong>
          <span>渠道验机标准、结算费用、追差条款可能与演示数据不同。某些机况（如屏幕显示异常）可能导致渠道拒收。</span>
        </li>
        <li>
          <strong>虚构声明</strong>
          <span>以上毛利、行情和渠道数据均为虚构演示场景，不构成真实经营收益预测。</span>
        </li>
      </ul>
      {quote && (
        <div className="b-risk-context">
          <span>本单：{quote.modelName} · {quote.input.grade} · {quote.input.functionStatus}</span>
          <span>建议对外报价 ¥{formatMoney(quote.suggestedPrice)} · 预计兜底盈利 +¥{formatMoney(quote.profit)}</span>
        </div>
      )}
    </div>
  )
}

function SellerPriceAlertCard({ quote }: { quote: BValuation }) {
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

export default function BWorkspacePage() {
  const navigate = useNavigate()
  const { setBValuation, setBIntakeRecord, consumeBQuote, billing, deals, resetDemo } = useDemoStore()
  const [messages, setMessages] = useState<BMessage[]>(initialMessages)
  const [answers, setAnswers] = useState<Partial<BValuationInput>>({})
  const [stepIndex, setStepIndex] = useState(0)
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
  const complete = stepIndex >= bSteps.length
  const valuation = [...messages].reverse().find((message) => message.quote)?.quote
  const activeQuote = valuation ?? defaultBValuation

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
    resetDemo()
    setMessages(initialMessages)
    setAnswers({})
    setStepIndex(0)
    setBusy(false)
    setTraceStage(-1)
    setActiveTrace([])
    setInput('')
    setInputError('')
    setDrawerOpen(false)
    idRef.current = 2
    window.location.reload()
  }

  function nextMessage(sender: 'assistant' | 'user', text: string, extras: Partial<BMessage> = {}): BMessage {
    idRef.current += 1
    return { id: idRef.current, sender, text, time: idRef.current < 7 ? '10:29' : '10:30', ...extras }
  }

  async function playTrace(trace: AgentTraceStep[], delay = 400) {
    setActiveTrace(trace)
    for (let index = 0; index < trace.length; index += 1) {
      setTraceStage(index)
      await wait(delay)
    }
    setTraceStage(trace.length)
  }

  async function answerStep(displayText: string, value?: string) {
    if (busy || complete) return
    const step = bSteps[stepIndex]
    const parsed: Partial<BValuationInput> = value ? {} : extractBInputFromText(displayText)
    const selectedValue = value ?? parsed[step.key] ?? matchStepOption(step, displayText)
    setMessages((current) => [...current, nextMessage('user', displayText)])
    setInput('')
    setInputError('')
    setBusy(true)
    setTraceStage(-1)
    if (!selectedValue) {
      await wait(360)
      setMessages((current) => [...current, nextMessage('assistant', `“${displayText}”还不足以确定当前机况档位，我没有擅自套用默认值。请点击下方选项或补充明确描述。`)])
      setBusy(false)
      return
    }
    const nextAnswers = { ...answers, ...parsed, [step.key]: selectedValue } as BValuationInput
    const additionCount = Object.keys(parsed).filter((key) => key !== step.key).length
    const remainingCount = bSteps.filter((item) => !nextAnswers[item.key]).length
    setAnswers(nextAnswers)
    const nextMissing = firstMissingBIndex(nextAnswers)
    if (nextMissing === -1) {
      const quote = calculateBQuote(nextAnswers)
      const trace = getBAgentTrace(quote)
      await playTrace(trace, 370)
      setBValuation(quote)
      setBIntakeRecord({ intakeId: createBIntakeId('MN'), createdAt: '2026/12/06 10:30', source: '手动对话录入', status: '已入库（内存演示）' })
      consumeBQuote()
      setMessages((current) => [...current, nextMessage('assistant', `${additionCount ? `已从这句话补齐 ${additionCount + 1} 项机况。` : '5 项信息已齐。'}测算完成：建议给到店客人的回收报价为 ¥${formatMoney(quote.suggestedPrice)}，对应预计兜底盈利 ¥${formatMoney(quote.profit)}，安全毛利率 ${quote.marginRate}%。完整算价过程如下。`, { quote, reasoning: getBValuationReasoning(nextAnswers), reasoningOpen: true, trace })])
      setStepIndex(bSteps.length)
    } else {
      await wait(420)
      setMessages((current) => [...current, nextMessage('assistant', `${additionCount ? `已先补齐 ${additionCount + 1} 项，还缺 ${remainingCount} 项。` : ''}${bSteps[nextMissing].question}`, { reasoning: getBValuationReasoning(nextAnswers) })])
      setStepIndex(nextMissing)
    }
    setBusy(false)
  }

  async function runTool(toolId: MerchantToolId, customPrompt?: string) {
    if (busy) return
    const tool = merchantTools.find((item) => item.id === toolId)
    if (!tool) return
    const quote = activeQuote
    const research = getBResearch(quote)
    setMessages((current) => [...current, nextMessage('user', customPrompt ?? tool.prompt)])
    setBusy(true)
    setTraceStage(-1)
    setInput('')
    setInputError('')
    let response: Partial<BMessage> = {}
    if (toolId === 'market') {
      const trace = getBAgentTrace(quote)
      await playTrace(trace, 250)
      response = { trace, text: `复核完成：${research.rawSamples} 条演示样本中保留 ${research.validSamples} 条有效归一样本。平台公开口径只用于行情参考，真正决定门店能否成交的是兼容渠道的净兜底价。`, bullets: [`同机况行情 ¥${formatMoney(quote.marketPrice)}`, `主兜底净价 ¥${formatMoney(quote.channelPrice)}`, `当前报价 ¥${formatMoney(quote.suggestedPrice)} · 毛利 ¥${formatMoney(quote.profit)}`], action: { label: '打开全网行情复核中心', to: '/b/market' } }
    } else if (toolId === 'floor') {
      const maxBid = Math.max(0, quote.channelPrice - 40)
      const headroom = maxBid - quote.suggestedPrice
      response = { text: `按主兜底净价 ¥${formatMoney(quote.channelPrice)} 和最低安全毛利 ¥40 计算，本单当前最高收货价为 ¥${formatMoney(maxBid)}，不是把毛利压到 0 的"理论价"。`, bullets: [`建议报价 ¥${formatMoney(quote.suggestedPrice)} · 保毛利 ¥${formatMoney(quote.profit)}`, `特殊议价空间 ¥${formatMoney(Math.max(0, headroom))}`, '若继续加价，须重新确认渠道或负责人审批'], copyPayload: `${quote.modelName} 当前最高收货价 ¥${formatMoney(maxBid)}（演示）：兜底净价 ¥${formatMoney(quote.channelPrice)} − 最低安全毛利 ¥40。建议报价 ¥${formatMoney(quote.suggestedPrice)}。`, action: { label: '做渠道下调压力测试', to: '/b/market' } }
      await wait(450)
    } else if (toolId === 'negotiate') {
      const script = `理解您想多卖一点。我们先不拿不同机况的网页最高价比较：这台是${quote.input.grade}、${quote.input.appearance}、${quote.input.functionStatus}。门店报价 ¥${formatMoney(quote.suggestedPrice)} 已按当前可成交兜底核算，验机与描述一致就按此结算；如果您有其他平台同机况到手价，我可以帮您逐项核对是否含券、是否后续验机追差。`
      response = { text: '先核实对方所谓"别家更高"到底是挂牌价、含券预估价还是验机后到手价，再决定是否让步。不要一开始就把安全毛利让光。', bullets: ['先认同：理解您想多卖一点', '再同口径：型号、机况、配件、是否含券与追差', '最后给边界：可解释报价与最高收货价分开使用'], copyPayload: script, action: { label: '回结算单复制正式报价话术', to: '/b/result' } }
      await wait(450)
    } else if (toolId === 'backup') {
      const compatible = research.channels.filter((channel) => channel.compatible).sort((a, b) => b.netPrice - a.netPrice)
      const backup = compatible[1]
      response = { text: backup ? `主渠道不可用时，当前可先试 ${backup.name}：净兜底 ¥${formatMoney(backup.netPrice)}，${backup.settlement}。维持当前门店报价时，演示毛利变为 ¥${formatMoney(backup.netPrice - quote.suggestedPrice)}。` : '当前机况只有一条兼容兜底渠道，不能伪装成"随时有人接"。建议先收渠道确认再向客人锁价。', bullets: compatible.map((channel) => `${channel.name}：净价 ¥${formatMoney(channel.netPrice)} · ${channel.fit}`), action: { label: '模拟切换备选渠道并测风险', to: '/b/market' } }
      await wait(500)
    } else if (toolId === 'batch') {
      const parsed = Number(customPrompt?.match(/(\d{1,3})\s*台/)?.[1] ?? 10)
      const quantity = Math.max(1, Math.min(100, parsed))
      const totalQuote = quote.suggestedPrice * quantity
      const totalChannel = quote.channelPrice * quantity
      const totalProfit = quote.profit * quantity
      response = { text: `按 ${quantity} 台同型号、同机况批次预演：终端收货 ¥${formatMoney(totalQuote)}，主兜底净回款 ¥${formatMoney(totalChannel)}，预计毛利 ¥${formatMoney(totalProfit)}。`, bullets: [`渠道统一下调 ¥30／台，本批毛利将减少 ¥${formatMoney(quantity * 30)}`, '批量价不等于免检价，序列号、账号锁与机况仍需逐台确认', '这是同机况测算，不生成批量真实入库或付款'], copyPayload: `${quote.modelName} 同机况 ${quantity} 台演示：收货 ¥${formatMoney(totalQuote)}；兜底 ¥${formatMoney(totalChannel)}；预计毛利 ¥${formatMoney(totalProfit)}。逐台验机后生效。`, action: { label: '先复核这批货的兜底风险', to: '/b/market' } }
      await wait(520)
    } else {
      const lockedProfit = deals.reduce((sum, deal) => sum + deal.profit, 0)
      const referenceProfit = deals.length ? Math.round(lockedProfit / deals.length) : quote.profit
      const breakEven = Math.max(1, Math.ceil(billing.monthlyPrice / Math.max(1, referenceProfit)))
      response = { text: deals.length ? `本会话已确认 ${deals.length} 笔演示成交，锁定演示毛利 ¥${formatMoney(lockedProfit)}，约为 ¥${billing.monthlyPrice} 月费的 ${(lockedProfit / billing.monthlyPrice).toFixed(1)} 倍。` : `按当前单预计毛利 ¥${formatMoney(referenceProfit)} 计算，约 ${breakEven} 笔成交可覆盖 ¥${billing.monthlyPrice} 月费；目前还没有本会话成交，所以这只是测算，不是收益。`, bullets: [`本月已用 ${billing.usedQuotes}/${billing.monthlyQuota} 次`, `超额演示价 ¥${billing.overageUnitPrice.toFixed(1)}/次`, '续费决策应看真实成交回写，不能只看报价次数'], action: { label: '回到结算单确认一笔演示成交', to: '/b/result' } }
      await wait(450)
    }
    setMessages((current) => [...current, nextMessage('assistant', response.text ?? '', response)])
    setBusy(false)
  }

  function submitCustom(event: FormEvent) {
    event.preventDefault()
    const value = input.trim()
    if (busy) return
    if (!value) {
      setInputError(complete ? '可以继续问最高收货价、客户议价、备选兜底或批量测算。' : '请录入机况，或点击上方示例。')
      return
    }
    if (!complete) {
      void answerStep(value)
      return
    }
    if (/行情|同行|全网|样本|平台/.test(value)) void runTool('market', value)
    else if (/最高|最多|上限|加价空间/.test(value)) void runTool('floor', value)
    else if (/嫌|议价|别家|谈判|话术/.test(value)) void runTool('negotiate', value)
    else if (/备选|不接|兜底|掉价/.test(value)) void runTool('backup', value)
    else if (/批量|\d+\s*台|一批/.test(value)) void runTool('batch', value)
    else if (/续费|会员|回本|值不值/.test(value)) void runTool('renewal', value)
    else {
      setMessages((current) => [...current, nextMessage('user', value), nextMessage('assistant', '可以继续按"行情、收货上限、客户议价、备选兜底、批量、续费"六类任务处理。若要修改本单机况，请点"重新测算"，避免在已确认报价上混用另一台设备。', { action: { label: '先打开行情复核中心', to: '/b/market' } })])
      setInput('')
    }
  }

  async function copyMessage(payload: string) {
    try {
      await copyText(payload)
      setToast('内容已复制，可直接用于门店接待或内部核对')
    } catch {
      setToast('复制受限，请进入结算单或行情中心保存证据')
    }
  }

  const pricingWorkspace = (
    <>
      <div className="mcp-live-heading">
        <span><i /> 定价面板</span>
        <PlugZap size={18} />
      </div>
      <h2>定价数据流</h2>
      <p>机况输入、行情快照、兜底渠道与毛利结果在同一面板联动。</p>
      <dl className="b-input-summary">
        <div><dt>型号</dt><dd>{answers.model ? MODELS[answers.model].shortName : '—'}</dd></div>
        <div><dt>成色</dt><dd>{answers.grade ?? '—'}</dd></div>
        <div><dt>外观</dt><dd>{answers.appearance ?? '—'}</dd></div>
        <div><dt>功能</dt><dd>{answers.functionStatus ?? '—'}</dd></div>
        <div><dt>配件</dt><dd>{answers.accessories ?? '—'}</dd></div>
      </dl>
      {!valuation ? (
        <div className="mcp-empty-preview">
          <span className="radar-node"><i /></span>
          <strong>{traceStage >= 0 && traceStage < activeTrace.length ? 'Agent 正在执行' : '等待完整机况'}</strong>
          <small>{traceStage >= 0 && traceStage < activeTrace.length ? activeTrace[traceStage].title : '完成 5 项输入后生成三路价格'}</small>
        </div>
      ) : (
        <div className="mcp-price-preview">
          <div><span>当日行情参考</span><strong>¥{formatMoney(valuation.marketPrice)}</strong></div>
          <div><span>兜底渠道价</span><strong>¥{formatMoney(valuation.channelPrice)}</strong></div>
          <div className="preview-quote"><span>建议对外报价</span><strong>¥{formatMoney(valuation.suggestedPrice)}</strong></div>
          <div className="preview-profit">
            <span>预计兜底盈利</span>
            <strong>+¥{formatMoney(valuation.profit)}</strong>
            <small>安全毛利率 {valuation.marginRate}%</small>
          </div>
          <button onClick={() => navigate('/b/result')}>打开完整结果 <ArrowRight size={16} /></button>
        </div>
      )}
      <button className="mcp-evidence-link" onClick={() => navigate('/b/market')}>
        <SearchCheck size={16} />
        <span>查看 {getBResearch(activeQuote).validSamples} 条有效样本与渠道条款</span>
        <ArrowRight size={15} />
      </button>
      <div className="mcp-security"><Building2 size={15} /> 仅展示本店报价，不向客人暴露渠道价</div>
      {valuation && <SellerPriceAlertCard quote={valuation} />}
      {valuation && <RiskSection quote={valuation} />}
    </>
  )

  return (
    <main className="role-page b-page">
      <RoleHeader role="B" page="门店 Agent 工作台" purpose="收购价 · 虚构毛利 · 报价依据" backTo="/" onReset={reset} />
      <div className="b-status-ticker" aria-label="报价内核状态">
        <span><i /> 报价内核</span>
        <span>watch_pricing.quote</span>
        <span>行情快照 2026/12/06 10:30</span>
        <span>演示环境 · 非实时接口</span>
      </div>

      <div className="b-workspace-grid">
        <aside className="merchant-side-panel">
          <div className="merchant-store">
            <span><Store size={20} /></span>
            <div><strong>南山数码 · 门店 02</strong><small>到店收货 · 接待中</small></div>
          </div>
          <div className="merchant-side-section">
            <span className="section-kicker">WORKFLOW</span>
            <h2>本单测算进度</h2>
            <StepRail dark steps={['型号', '成色', '外观', '功能', '配件', '报价']} current={stepIndex} />
          </div>
          <div className="merchant-side-section merchant-value">
            <span><Zap size={16} /> 平均 30 秒出价</span>
            <span><Check size={16} /> 报价口径统一</span>
            <span><Check size={16} /> 毛利先于成交</span>
          </div>
          <button className="merchant-market-shortcut" onClick={() => navigate('/b/market')}>
            <SearchCheck size={19} />
            <span><strong>行情复核中心</strong><small>样本、渠道、压力测试</small></span>
            <ArrowRight size={15} />
          </button>
          <BillingCard compact />
          <div className="merchant-side-note">完成新订单仅计 1 次报价；同单行情复核、议价与压力测试不重复计次。</div>
        </aside>

        <section className="chat-panel merchant-chat" aria-label="商家定价助手对话">
          <div className="chat-titlebar">
            <div className="chat-agent-avatar"><Bot size={21} /></div>
            <div>
              <strong>TickCirc · 门店定价 Agent</strong>
              <span><i /> AI Agent 在线 · 6 类实战工具</span>
            </div>
            <span className="mcp-connected"><PlugZap size={14} /> 已加载</span>
          </div>
          <div className="chat-scroll" ref={scrollRef} aria-live="polite">
            <div className="chat-date-divider"><span>到店接待会话 · DEMO-1206</span></div>
            {messages.map((message) => (
              <div key={message.id} className={`message-row is-${message.sender}`}>
                <div className="message-avatar" aria-hidden="true">{message.sender === 'assistant' ? <Bot size={18} /> : <UserRound size={18} />}</div>
                <div className="message-content">
                  <div className="message-bubble">{message.text}</div>
                  {message.bullets && <ul className="chat-answer-bullets">{message.bullets.map((item) => <li key={item}><Check size={14} />{item}</li>)}</ul>}
                  {message.trace && <AgentTrace dark steps={message.trace} activeIndex={message.trace.length} />}
                  {message.reasoning && <PricingReasoning dark steps={message.reasoning} defaultOpen={message.reasoningOpen} />}
                  {message.quote && (
                    <div className="b-chat-result">
                      <div><span>建议对外报价</span><strong>¥{formatMoney(message.quote.suggestedPrice)}</strong></div>
                      <div><span>预计兜底盈利</span><strong>+¥{formatMoney(message.quote.profit)}</strong></div>
                      <button onClick={() => navigate('/b/result')}>查看完整测算卡 <ArrowRight size={16} /></button>
                      <button className="b-chat-market-link" onClick={() => navigate('/b/market')}>先复核行情与兜底证据 <SearchCheck size={15} /></button>
                    </div>
                  )}
                  {message.action && <button className="chat-message-action" onClick={() => navigate(message.action?.to ?? '/')}>{message.action.label}<ArrowRight size={15} /></button>}
                  {message.copyPayload && <button className="chat-message-copy" onClick={() => void copyMessage(message.copyPayload ?? '')}><Copy size={14} /> 复制可用于接待的内容</button>}
                  <time>{message.time}</time>
                </div>
              </div>
            ))}
            {traceStage >= 0 && traceStage < activeTrace.length && <AgentTrace dark steps={activeTrace} activeIndex={traceStage} defaultOpen />}
            {busy && traceStage < 0 && (
              <div className="message-row is-assistant">
                <div className="message-avatar"><Bot size={18} /></div>
                <div className="message-content">
                  <div className="message-bubble typing-bubble"><i /><i /><i /><span>正在理解门店任务</span></div>
                </div>
              </div>
            )}
          </div>
          <div className="chat-composer-area">
            {!complete ? (
              <div className="quick-replies" aria-label="可点击的示例机况">
                {stepIndex === 0 && quickModelChips.map((chip) => (
                  <button key={chip.value} disabled={busy} onClick={() => void answerStep(chip.label, chip.value)}>{chip.label}</button>
                ))}
                {stepIndex > 0 && bSteps[stepIndex].options.map((option) => (
                  <button key={option.value} disabled={busy} onClick={() => void answerStep(option.label, option.value)}>{option.label}</button>
                ))}
              </div>
            ) : (
              <div className="chat-complete-actions">
                <button className="button button-cyan" onClick={() => navigate('/b/result')}>查看报价与盈利 <ArrowRight size={18} /></button>
                <button className="button button-dark-ghost" onClick={reset}>重新测算</button>
              </div>
            )}
            <div className="chat-tool-dock is-dark">
              <div>
                <span><Zap size={14} /> 门店实战工具</span>
                <small>{complete ? '按当前订单计算' : '未报价前使用默认演示单'}</small>
              </div>
              <div className="chat-tool-grid">
                {merchantTools.map((tool) => { const Icon = tool.icon; return <button key={tool.id} disabled={busy} onClick={() => void runTool(tool.id)}><Icon size={15} />{tool.label}</button> })}
              </div>
            </div>
            <form className="chat-composer" onSubmit={submitCustom}>
              <label className="sr-only" htmlFor="b-chat-input">录入机况或门店任务</label>
              <input id="b-chat-input" value={input} onChange={(event) => { setInput(event.target.value); setInputError('') }} placeholder={busy ? 'Agent 执行中…' : complete ? '例如：20 台批量、客人嫌低、最多能出多少…' : '像聊天一样录入机况，也可先用下方工具'} disabled={busy} />
              <button type="submit" disabled={busy} aria-label="发送机况"><Send size={19} /><span>发送</span></button>
            </form>
            {inputError && <p className="composer-error" role="alert">{inputError}</p>}
          </div>
        </section>

        <aside className="mcp-live-panel is-desktop">
          {pricingWorkspace}
        </aside>
      </div>

      {/* Mobile result entry and drawer */}
      {valuation && (
        <button
          className="b-mobile-result-fab"
          onClick={() => setDrawerOpen(true)}
          aria-label="打开定价工作区"
        >
          <PlugZap size={18} />
          <span>报价 ¥{formatMoney(valuation.suggestedPrice)}</span>
        </button>
      )}

      {drawerOpen && (
        <div className="b-mobile-drawer-overlay" onClick={() => setDrawerOpen(false)}>
          <div className="b-mobile-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="b-mobile-drawer-handle" onClick={() => setDrawerOpen(false)}>
              <span />
            </div>
            <div className="b-mobile-drawer-content">
              {pricingWorkspace}
            </div>
            <button className="b-mobile-drawer-close" onClick={() => setDrawerOpen(false)} aria-label="关闭定价工作区">
              <X size={20} />
            </button>
          </div>
        </div>
      )}

      {toast && <Toast message={toast} tone="info" />}
    </main>
  )
}
