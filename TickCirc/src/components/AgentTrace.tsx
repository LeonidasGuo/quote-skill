import { useEffect, useRef } from 'react'
import { BrainCircuit, Check, ChevronDown, CircleDashed, LoaderCircle, ScanSearch } from 'lucide-react'
import type { AgentTraceStep } from '../lib/intelligence'

interface AgentTraceProps {
  steps: AgentTraceStep[]
  activeIndex: number
  dark?: boolean
  defaultOpen?: boolean
  title?: string
}

export default function AgentTrace({ steps, activeIndex, dark = false, defaultOpen = false, title = 'AI Agent 决策路径' }: AgentTraceProps) {
  const running = activeIndex >= 0 && activeIndex < steps.length
  const complete = activeIndex >= steps.length
  const completedCount = Math.min(Math.max(activeIndex, 0), steps.length)
  const detailsRef = useRef<HTMLDetailsElement>(null)
  const initiallyOpen = useRef(defaultOpen || activeIndex < steps.length)

  useEffect(() => {
    if ((initiallyOpen.current || running) && detailsRef.current) detailsRef.current.open = true
  }, [running])

  return (
    <details ref={detailsRef} className={`agent-trace ${dark ? 'is-dark' : ''} ${running ? 'is-running' : ''}`}>
      <summary>
        <span className="agent-trace-symbol">{running ? <ScanSearch size={18} /> : <BrainCircuit size={18} />}</span>
        <span><strong>{title}</strong><small>{running ? `正在执行 ${completedCount + 1} / ${steps.length} · 点击可收起` : complete ? `${steps.length} 步已完成 · 每步均可复核` : '查看完整任务轨迹'}</small></span>
        <span className="agent-trace-status">{running ? 'RUNNING' : complete ? 'VERIFIABLE' : 'TRACE'}</span>
        <ChevronDown className="agent-trace-chevron" size={17} />
      </summary>
      <div className="agent-trace-progress" aria-label={`决策路径已完成 ${completedCount} 步，共 ${steps.length} 步`}><span style={{ width: `${(completedCount / steps.length) * 100}%` }} /></div>
      <ol className="agent-trace-steps" aria-live="polite">
        {steps.map((step, index) => {
          const done = activeIndex > index
          const active = activeIndex === index
          return (
            <li key={step.id} className={`${done ? 'is-done' : ''} ${active ? 'is-active' : ''}`}>
              <span className="agent-trace-node">{done ? <Check size={14} /> : active ? <LoaderCircle className="spin" size={15} /> : <CircleDashed size={14} />}</span>
              <div className="agent-trace-copy">
                <div className="agent-trace-step-title"><strong>{step.title}</strong><code>{step.tool}</code></div>
                <p>{step.detail}</p>
                {(done || active || complete) && <div className="agent-trace-evidence"><span>{done || complete ? '依据' : '正在核对'}</span>{step.evidence}</div>}
                <small className="agent-trace-state">{done || complete ? '已完成' : active ? '执行中' : '等待上一步'}</small>
              </div>
            </li>
          )
        })}
      </ol>
      <p className="agent-trace-note">展示可复核的任务步骤、数据来源与计算依据，不展示或虚构模型隐层思维。</p>
    </details>
  )
}
