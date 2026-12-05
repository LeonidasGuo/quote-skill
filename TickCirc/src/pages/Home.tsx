import { useState } from 'react'
import { useNavigate } from 'react-router'
import {
  ArrowRight,
  Building2,
  Check,
  CircleAlert,
  ClipboardCheck,
  PlugZap,
  ReceiptText,
  RotateCcw,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import { AssumptionsButton, AssumptionsDialog, BrandMark, WatchVisual } from '../components/Common'
import { defaultBValuation, defaultCValuation, formatMoney } from '../lib/pricing'
import { useDemoStore } from '../store'

const consumerSteps = ['透明初估', '信息追问', '验机边界']
const merchantSteps = ['收购价', '虚构毛利', '风险提示', '报价依据']

export default function HomePage() {
  const navigate = useNavigate()
  const { resetDemo } = useDemoStore()
  const [showAssumptions, setShowAssumptions] = useState(false)

  function resetAll() {
    resetDemo()
    window.location.reload()
  }

  return (
    <main className="quote-home">
      <header className="quote-home-topbar">
        <BrandMark />
        <div className="quote-home-actions">
          <AssumptionsButton onClick={() => setShowAssumptions(true)} />
          <button className="quote-home-reset" type="button" onClick={resetAll} aria-label="一键重置本次演示" title="清空本次演示并重新开始">
            <RotateCcw size={16} /> 重置演示
          </button>
        </div>
      </header>

      <section className="quote-home-hero" aria-labelledby="quote-home-title">
        <div className="quote-home-heading">
          <span className="quote-home-kicker">QUOTESKILL · 市集双角色体验</span>
          <h1 id="quote-home-title">QuoteSkill：让 AI 帮忙报价，<span>但不让它乱报价。</span></h1>
          <p>一套可信报价内核，服务个人卖家与实体门店。</p>
        </div>
        <div className="quote-home-intro">
          <span>一个入口 · 两种身份</span>
          <p>先选择你的身份。每一步都能核对价格从哪里来，也知道哪些结果仍需验机确认。</p>
          <div><ShieldCheck size={18} /> 无需登录，演示结束后可一键重置</div>
        </div>
      </section>

      <section className="quote-role-grid" aria-label="请选择你的演示身份">
        <article
          className="quote-role quote-role-c"
          onClick={() => navigate('/c/chat')}
          style={{ cursor: 'pointer' }}
          role="link"
          tabIndex={0}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') navigate('/c/chat') }}
        >
          <div className="quote-role-topline">
            <span><UserRound size={19} /> 个人卖家</span>
            <small>约 60 秒</small>
          </div>
          <p className="quote-role-subnote">透明初估、信息追问、验机边界</p>
          <div className="quote-role-copy">
            <h2>先看看这块表，<br />为什么值这个价。</h2>
            <p>从拍照与机况核对开始，逐项看清基准价、机况调整和最终验机边界。</p>
          </div>
          <div className="c-price-stage">
            <div className="quote-role-price">
              <span>演示透明初估</span>
              <strong><sup>¥</sup>{formatMoney(defaultCValuation.finalPrice)}</strong>
              <small>价格构成与信息依据同屏展示</small>
            </div>
            <WatchVisual />
          </div>
          <ol className="quote-role-flow" aria-label="个人卖家体验路径">
            {consumerSteps.map((step, index) => <li key={step}><span>{index + 1}</span>{step}</li>)}
          </ol>
          <button
            className="quote-role-primary"
            type="button"
            onClick={(e) => { e.stopPropagation(); navigate('/c/chat') }}
          >
            我是个人卖家 <ArrowRight size={20} />
          </button>
          <div className="quote-role-assurance"><Check size={15} /> 预估不是承诺，最终以验机结果为准</div>
        </article>

        <article
          className="quote-role quote-role-b"
          onClick={() => navigate('/b/workspace')}
          style={{ cursor: 'pointer' }}
          role="link"
          tabIndex={0}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') navigate('/b/workspace') }}
        >
          <div className="quote-role-topline">
            <span><Building2 size={19} /> 实体门店</span>
            <small>约 90 秒</small>
          </div>
          <p className="quote-role-subnote">收购价、虚构毛利、风险与报价依据</p>
          <div className="quote-role-copy">
            <h2>报得出收购价，<br />也算得清风险与毛利。</h2>
            <p>从模拟验机开始，把收购价、虚构毛利、渠道风险和报价依据放在同一条链路里。</p>
          </div>
          <div className="b-price-stage">
            <div className="quote-role-price-split">
              <div><span>演示收购价</span><strong><sup>¥</sup>{formatMoney(defaultBValuation.suggestedPrice)}</strong></div>
              <div><span>虚构毛利</span><strong><sup>+¥</sup>{formatMoney(defaultBValuation.profit)}</strong></div>
            </div>
            <div className="mcp-mini-console">
              <div className="console-head">
                <span><PlugZap size={14} /> 报价内核</span>
                <span><i /> <small>已加载</small></span>
              </div>
              <div className="console-line"><span>MODEL</span><strong>{defaultBValuation.modelName}</strong></div>
              <div className="console-line"><span>GRADE</span><strong>{defaultBValuation.input.grade}</strong></div>
              <div className="console-line"><span>FUNCTION</span><strong>全部正常</strong></div>
              <div className="console-line"><span>ACCESSORIES</span><strong>单机+充电器</strong></div>
              <div className="console-profit"><span>SAFE MARGIN</span><strong>+¥{formatMoney(defaultBValuation.profit)}</strong></div>
              <div className="console-status"><i /> 报价内核已加载 · 本地演示</div>
            </div>
          </div>
          <ol className="quote-role-flow quote-role-flow-four" aria-label="实体门店体验路径">
            {merchantSteps.map((step, index) => <li key={step}><span>{index + 1}</span>{step}</li>)}
          </ol>
          <button
            className="quote-role-primary"
            type="button"
            onClick={(e) => { e.stopPropagation(); navigate('/b/workspace') }}
          >
            我是实体门店 <ArrowRight size={20} />
          </button>
          <div className="quote-role-assurance"><CircleAlert size={15} /> 毛利为虚构测算，不构成真实收货承诺</div>
        </article>
      </section>

      <section className="quote-home-proof" aria-label="演示边界">
        <div><ReceiptText size={20} /><span><strong>价格有依据</strong>基准、扣减与毛利均可复核</span></div>
        <div><ClipboardCheck size={20} /><span><strong>边界有提示</strong>验机、渠道与结算不跨级承诺</span></div>
        <div><ShieldCheck size={20} /><span><strong>数据本地算</strong>不依赖网络，刷新即恢复默认</span></div>
      </section>

      <footer className="quote-home-footer">
        <strong>虚构演示数据，不构成真实回收报价。</strong>
        <span>QuoteSkill · TickCirc 2026 黑客松现场演示</span>
      </footer>
      <AssumptionsDialog open={showAssumptions} onClose={() => setShowAssumptions(false)} />
    </main>
  )
}
