import { CheckCircle2, ChevronDown, Database, FlaskConical, SearchCheck, ShieldAlert } from 'lucide-react'
import { formatMoney } from '../lib/pricing'
import type { ResearchEvidence } from '../lib/intelligence'

export function SnapshotNotice({ dark = false, compact = false }: { dark?: boolean; compact?: boolean }) {
  return (
    <div className={`snapshot-notice ${dark ? 'is-dark' : ''} ${compact ? 'is-compact' : ''}`}>
      <FlaskConical size={17} />
      <div><strong>内置演示快照 · 非实时全网查询</strong><span>平台与渠道名称用于展示正式适配流程；金额、样本和时间均为可复现演示数据。</span></div>
    </div>
  )
}

export function ResearchStats({ research, dark = false }: { research: ResearchEvidence; dark?: boolean }) {
  return (
    <div className={`research-stats ${dark ? 'is-dark' : ''}`}>
      <div><span>原始演示样本</span><strong>{research.rawSamples}</strong><small>多源汇总</small></div>
      <div><span>有效归一样本</span><strong>{research.validSamples}</strong><small>剔除 {research.rawSamples - research.validSamples} 条</small></div>
      <div><span>行情快照时间</span><strong>10:30</strong><small>2026/12/06</small></div>
      <div><span>证据模式</span><strong>可复核</strong><small>演示数据</small></div>
    </div>
  )
}

export function SourceEvidenceGrid({ research, dark = false }: { research: ResearchEvidence; dark?: boolean }) {
  return (
    <div className={`source-evidence-grid ${dark ? 'is-dark' : ''}`}>
      {research.sources.map((source) => (
        <details className="source-evidence-card" key={source.id}>
          <summary>
            <span className="source-evidence-id">{source.id}</span>
            <span className="source-evidence-main"><strong>{source.name}</strong><small>{source.category}</small></span>
            <span className="source-evidence-price"><strong>¥{formatMoney(source.normalizedPrice)}</strong><small>{source.samples} 条归一样本</small></span>
            <span className={`source-confidence is-${source.confidence === '高' ? 'high' : 'medium'}`}>{source.confidence}置信</span>
            <ChevronDown size={16} />
          </summary>
          <dl>
            <div><dt>观察时间</dt><dd>{source.observedAt}</dd></div>
            <div><dt>演示原始区间</dt><dd>¥{formatMoney(source.rawRange[0])}—¥{formatMoney(source.rawRange[1])}</dd></div>
            <div><dt>检索条件</dt><dd>{source.query}</dd></div>
            <div><dt>归一规则</dt><dd>{source.rule}</dd></div>
          </dl>
        </details>
      ))}
    </div>
  )
}

export function ExclusionLog({ research, dark = false }: { research: ResearchEvidence; dark?: boolean }) {
  return (
    <div className={`exclusion-log ${dark ? 'is-dark' : ''}`}>
      <div className="exclusion-log-heading"><ShieldAlert size={18} /><div><strong>异常样本不是悄悄消失</strong><span>清洗规则与剔除数量同步留痕</span></div></div>
      {research.excluded.map((item) => <div className="exclusion-log-row" key={item.reason}><span>−{item.count} 条</span><div><strong>{item.reason}</strong><p>{item.rule}</p></div></div>)}
      <div className="exclusion-log-result"><CheckCircle2 size={16} /> 最终有效样本 {research.validSamples} 条 · 计算口径与本单报价一致</div>
    </div>
  )
}

export function EvidenceSectionHeading({ index, title, description, dark = false }: { index: string; title: string; description: string; dark?: boolean }) {
  return (
    <div className={`evidence-section-heading ${dark ? 'is-dark' : ''}`}>
      <span>{index}</span><div><h3>{title}</h3><p>{description}</p></div><SearchCheck size={20} />
    </div>
  )
}

export function DataSourceFootnote({ dark = false }: { dark?: boolean }) {
  return <p className={`data-source-footnote ${dark ? 'is-dark' : ''}`}><Database size={14} /> 当前为纯前端演示适配器；正式使用需由服务端接入授权行情、渠道 API 或经确认的人工快照。</p>
}
