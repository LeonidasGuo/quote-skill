import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import {
  ArrowLeft,
  ArrowRight,
  BadgeDollarSign,
  Check,
  CheckCircle2,
  Clipboard,
  Clock3,
  Database,
  Download,
  Gauge,
  LoaderCircle,
  Network,
  RefreshCw,
  SearchCheck,
  ShieldCheck,
  Store,
  TriangleAlert,
} from 'lucide-react'
import AgentTrace from '../components/AgentTrace'
import BillingCard from '../components/BillingCard'
import { RoleHeader, Toast, useAutoDismissToast } from '../components/Common'
import {
  DataSourceFootnote,
  EvidenceSectionHeading,
  ExclusionLog,
  ResearchStats,
  SnapshotNotice,
  SourceEvidenceGrid,
} from '../components/Evidence'
import { copyText, downloadText } from '../lib/actions'
import {
  buildBQuoteReceipt,
  getBAgentTrace,
  getBResearch,
  getBStressTest,
} from '../lib/intelligence'
import { formatMoney, MODELS } from '../lib/pricing'
import { useDemoStore } from '../store'

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms))
const stressOptions = [0, 30, 60, 100]

export default function BMarketPage() {
  const navigate = useNavigate()
  const { bValuation: quote, resetDemo } = useDemoStore()
  const research = useMemo(() => getBResearch(quote), [quote])
  const totalDeduction = Object.values(quote.deductions).reduce((sum, value) => sum + Math.max(0, value), 0)
  const trace = useMemo(() => getBAgentTrace(quote), [quote])
  const sortedChannels = useMemo(() => [...research.channels].sort((a, b) => b.netPrice - a.netPrice), [research])
  const defaultChannel = sortedChannels.find((channel) => channel.compatible && channel.netPrice === quote.channelPrice)?.name
    ?? sortedChannels.find((channel) => channel.compatible)?.name
    ?? sortedChannels[0].name
  const [stage, setStage] = useState(trace.length)
  const [selectedChannelName, setSelectedChannelName] = useState(defaultChannel)
  const [stressDrop, setStressDrop] = useState(30)
  const [targetProfit, setTargetProfit] = useState(Math.max(40, quote.profit))
  const [toast, setToast] = useState('')
  useAutoDismissToast(setToast, toast)
  const running = stage >= 0 && stage < trace.length
  const selectedChannel = research.channels.find((channel) => channel.name === selectedChannelName) ?? research.channels[0]
  const channelDelta = quote.channelPrice - selectedChannel.netPrice
  const stress = getBStressTest(quote, stressDrop + channelDelta, targetProfit)
  const currentProfitAfterStress = selectedChannel.netPrice - stressDrop - quote.suggestedPrice
  const highestCurrentBid = Math.max(0, selectedChannel.netPrice - 40)

  async function runResearch() {
    if (running) return
    for (let index = 0; index < trace.length; index += 1) {
      setStage(index)
      await wait(index === 1 ? 650 : 430)
    }
    setStage(trace.length)
    setToast('同一订单行情复核完成，未重复计次')
  }

  async function copyFloor() {
    const content = `${quote.modelName} 门店收货底线（演示）：当前选择 ${selectedChannel.name}，净兜底 ¥${formatMoney(selectedChannel.netPrice)}；渠道再下调 ¥${stressDrop} 后为 ¥${formatMoney(stress.stressedChannel)}。目标毛利 ¥${targetProfit} 时，建议最高收货价 ¥${formatMoney(stress.maxQuote)}；当前报价 ¥${formatMoney(quote.suggestedPrice)}，压力后毛利 ¥${formatMoney(currentProfitAfterStress)}。数据为内置演示快照，非真实渠道承诺。`
    try {
      await copyText(content)
      setToast('收货底线与压力测试已复制')
    } catch {
      setToast('复制受限，请保存完整证据单')
    }
  }

  function saveEvidence() {
    downloadText(`门店定价证据单-${quote.input.model}.txt`, buildBQuoteReceipt(quote))
    setToast('定价与兜底证据单已保存')
  }

  return (
    <main className="role-page b-page market-research-page">
      <RoleHeader role="B" page="B2+ · 全网行情复核中心" purpose="检索 → 清洗 → 归一 → 净兜底 → 压力测试，全链路可复核" backTo="/b/result" />
      <div className="market-research-hero page-width-wide">
        <div><span className="section-kicker">VERIFIABLE MARKET INTELLIGENCE</span><h1>不是给门店一个数，<br />而是给出这个数为什么能成交</h1><p>{quote.modelName} · {quote.input.grade} · {quote.input.functionStatus}</p></div>
        <div className="market-research-actions"><button className="button button-dark-ghost" onClick={saveEvidence}><Download size={17} /> 保存证据单</button><button className="button button-cyan" onClick={() => void runResearch()} disabled={running}>{running ? <LoaderCircle className="spin" size={18} /> : <RefreshCw size={17} />}{running ? '正在复核演示快照…' : '重新复核本单行情'}</button></div>
      </div>
      <div className="page-width-wide"><SnapshotNotice dark /></div>

      <div className="market-research-layout page-width-wide">
        <div className="market-research-main">
          <AgentTrace steps={trace} activeIndex={stage} dark defaultOpen />
          <ResearchStats research={research} dark />

          <section className="research-section">
            <EvidenceSectionHeading dark index="01" title="多源行情检索与归一" description="展开每个来源，核对检索条件、样本量、原始区间和归一规则。" />
            <SourceEvidenceGrid research={research} dark />
            <div className="market-mean-proof"><Database size={19} /><div><strong>同机况 B 端行情参考 ¥{formatMoney(quote.marketPrice)}</strong><span>型号行情基准 ¥{formatMoney(MODELS[quote.input.model].bMarketBase)}，五项扣减合计 ¥{formatMoney(totalDeduction)}，最低行情价 ¥220；门店核心报价公式未改。三个 C 端平台样本与卖家价格选择提醒同源同值，仅用于竞争参考，不与 B 端行情混合求均值。</span></div></div>
          </section>

          <section className="research-section">
            <EvidenceSectionHeading dark index="02" title="样本清洗与异常剔除" description="公开平台挂牌、个人闲置和合规风险样本不能混为一谈。" />
            <ExclusionLog research={research} dark />
          </section>

          <section className="research-section channel-research-section">
            <EvidenceSectionHeading dark index="03" title="兜底商比较：看净价，也看能不能接" description="点击兼容渠道可模拟备选兜底；不会悄悄改写已确认结算单。" />
            <div className="channel-evidence-head"><span>选择／渠道</span><span>毛价 − 费用</span><span>净到手</span><span>结算与条款</span></div>
            <div className="channel-evidence-list">
              {sortedChannels.map((channel) => (
                <button
                  type="button"
                  key={channel.name}
                  className={`${selectedChannel.name === channel.name ? 'is-selected' : ''} ${!channel.compatible ? 'is-incompatible' : ''}`}
                  onClick={() => { if (channel.compatible) setSelectedChannelName(channel.name) }}
                  disabled={!channel.compatible}
                  aria-pressed={selectedChannel.name === channel.name}
                >
                  <span className="channel-choice">{selectedChannel.name === channel.name ? <CheckCircle2 size={18} /> : <span />}<strong>{channel.name}</strong><small>{channel.fit}</small></span>
                  <span className="channel-gross">¥{formatMoney(channel.grossPrice)} <i>−</i> ¥{channel.fee}</span>
                  <strong className="channel-net">¥{formatMoney(channel.netPrice)}</strong>
                  <span className="channel-terms"><b><Clock3 size={13} />{channel.settlement}</b><small>{channel.terms}</small><time>{channel.updatedAt} · 演示</time></span>
                </button>
              ))}
            </div>
            <p className="channel-selection-note"><ShieldCheck size={15} /> 当前模拟：{selectedChannel.name} · 净兜底 ¥{formatMoney(selectedChannel.netPrice)}；{selectedChannel.netPrice === quote.channelPrice ? '与已确认主兜底一致。' : `比主兜底少 ¥${formatMoney(channelDelta)}，仅用于备选压力测试。`}</p>
          </section>

          <section className="research-section stress-section">
            <EvidenceSectionHeading dark index="04" title="渠道降价，门店还能不能收？" description="把备选渠道差价与后续降价一起压力测试，先算底线再和客人谈。" />
            <div className="stress-controls">
              <div><span>在选中渠道净价上再下调</span><div className="stress-option-row" role="group" aria-label="渠道降价幅度">{stressOptions.map((value) => <button type="button" key={value} className={stressDrop === value ? 'is-active' : ''} aria-pressed={stressDrop === value} onClick={() => setStressDrop(value)}>{value === 0 ? '不再下调' : `−¥${value}`}</button>)}</div></div>
              <label><span>目标安全毛利 <strong>¥{targetProfit}</strong></span><input type="range" min="40" max="180" step="5" value={targetProfit} onChange={(event) => setTargetProfit(Number(event.target.value))} aria-label="目标安全毛利" /><small>¥40</small><small>¥180</small></label>
            </div>
            <div className="stress-formula"><span>选中渠道净价 ¥{formatMoney(selectedChannel.netPrice)}</span><i>−</i><span>继续下调 ¥{stressDrop}</span><i>=</i><strong>压力后净兜底 ¥{formatMoney(stress.stressedChannel)}</strong></div>
            <div className="stress-result-grid">
              <div><span>目标毛利下最高收货价</span><strong>¥{formatMoney(stress.maxQuote)}</strong><small>压力后净兜底 − 目标毛利 ¥{targetProfit}</small></div>
              <div className={currentProfitAfterStress >= 40 ? 'is-safe' : 'is-risk'}><span>维持当前报价的压力后毛利</span><strong>{currentProfitAfterStress >= 0 ? '+' : '−'}¥{formatMoney(Math.abs(currentProfitAfterStress))}</strong><small>当前给客人 ¥{formatMoney(quote.suggestedPrice)} · 最低毛利线 ¥40</small></div>
              <div><span>不跌破最低毛利的当前最高价</span><strong>¥{formatMoney(highestCurrentBid)}</strong><small>未叠加后续降价 · 选中渠道净价 − ¥40</small></div>
            </div>
            <div className={`stress-verdict ${stress.viable && currentProfitAfterStress >= 40 ? 'is-safe' : 'is-risk'}`}>{stress.viable && currentProfitAfterStress >= 40 ? <CheckCircle2 size={21} /> : <TriangleAlert size={21} />}<div><strong>{stress.viable && currentProfitAfterStress >= 40 ? '当前报价通过这组压力测试' : '当前报价不宜直接沿用，先重新议价或更换渠道'}</strong><span>{stress.viable && currentProfitAfterStress >= 40 ? `按当前报价成交仍保留 ¥${formatMoney(currentProfitAfterStress)} 演示毛利；这不是真实渠道结算承诺。` : '压力后毛利已低于门店设定的 ¥40 最低线，不能用“预计盈利”掩盖风险。'}</span></div></div>
            <button className="button button-cyan" onClick={() => void copyFloor()}><Clipboard size={17} /> 复制本单收货底线</button>
          </section>
        </div>

        <aside className="market-research-side">
          <section className="market-decision-card">
            <span className="section-kicker">LIVE DECISION</span><h2>本单成交决策</h2>
            <dl><div><dt>同机况行情</dt><dd>¥{formatMoney(quote.marketPrice)}</dd></div><div><dt>主兜底净价</dt><dd>¥{formatMoney(quote.channelPrice)}</dd></div><div><dt>建议终端报价</dt><dd>¥{formatMoney(quote.suggestedPrice)}</dd></div><div className="is-profit"><dt>预计安全毛利</dt><dd>+¥{formatMoney(quote.profit)}</dd></div></dl>
            <div className="market-decision-divider" />
            <div className="market-decision-check"><Check size={15} /><span>样本口径与本单机况一致</span></div><div className="market-decision-check"><Check size={15} /><span>兜底费用和机况兼容已比较</span></div><div className="market-decision-check"><Check size={15} /><span>备选渠道与下调风险可测试</span></div>
            <button className="button button-cyan button-full" onClick={() => navigate('/b/result')}>回到三层结算单 <ArrowRight size={17} /></button>
            <button className="button button-dark-ghost button-full" onClick={() => navigate('/b/workspace')}><ArrowLeft size={16} /> 回门店对话调整</button>
          </section>
          <BillingCard compact />
          <section className="production-readiness-card">
            <div><Network size={21} /><span className="section-kicker">PRODUCTION GATE</span></div><h2>真实经营前，还要过四道闸</h2>
            <ol><li><span>1</span>授权平台／渠道数据接入</li><li><span>2</span>快照时间与过期状态校验</li><li><span>3</span>真实验机与渠道确认单回写</li><li><span>4</span>成交、追差、打款形成对账闭环</li></ol>
            <p>只有真实回写后，“预计兜底盈利”才能升级为“已结算盈利”；本 Demo 不跨级承诺。</p>
          </section>
          <section className="market-source-contract"><SearchCheck size={20} /><div><strong>正式数据源适配契约</strong><code>MarketEvidenceProvider</code><span>统一输出 sourceId、queriedAt、samples、normalization、channelTerms 与 settlementProof。</span></div></section>
          <button className="market-store-link" onClick={() => { resetDemo(); navigate('/b/intake'); window.location.reload() }}><Store size={18} /><span><strong>重置并用新订单跑一遍</strong><small>自动验机 → 行情复核 → 成交</small></span><ArrowRight size={16} /></button>
        </aside>
      </div>
      <div className="page-width-wide"><DataSourceFootnote dark /></div>
      <div className="market-research-bottom page-width-wide"><Gauge size={17} /><span>本页重新复核与压力测试不重复计报价次数；新订单仍在最终确认时计 1 次。</span><BadgeDollarSign size={17} /></div>
      {toast && <Toast message={toast} tone="info" />}
    </main>
  )
}
