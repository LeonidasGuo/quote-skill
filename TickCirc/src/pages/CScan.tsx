import { useState } from 'react'
import { useNavigate } from 'react-router'
import {
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  LoaderCircle,
  MessageCircleMore,
  ScanLine,
  ShieldCheck,
} from 'lucide-react'
import MediaPicker from '../components/MediaPicker'
import AgentTrace from '../components/AgentTrace'
import { PricingReasoning, RoleHeader, StepRail } from '../components/Common'
import { getCAgentTrace } from '../lib/intelligence'
import {
  calculateCQuote,
  defaultCInput,
  formatMoney,
  getCValuationReasoning,
  MODELS,
  type Accessories,
  type CValuationInput,
  type FunctionStatus,
  type Grade,
  type ModelKey,
} from '../lib/pricing'
import type { MediaItem } from '../lib/media'
import { useDemoStore } from '../store'

const recognitionStages = ['识别表壳与型号特征', '检测划痕、磕碰与配件', '回填机况并准备人工核对']
const grades: Grade[] = ['96新靓机', '91新小花', '82新大花']
const functions: FunctionStatus[] = ['功能全部正常', '续航明显衰减', '屏幕显示异常']
const accessories: Accessories[] = ['全套配件', '单机+充电器', '仅单机']
const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms))

export default function CScanPage() {
  const navigate = useNavigate()
  const { setCValuation } = useDemoStore()
  const [images, setImages] = useState<MediaItem[]>([])
  const [stage, setStage] = useState(-1)
  const [recognized, setRecognized] = useState(false)
  const [form, setForm] = useState<CValuationInput>({ ...defaultCInput })
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState('')
  const busy = stage >= 0 && stage < recognitionStages.length
  const preview = calculateCQuote(form)

  function updateImages(items: MediaItem[]) {
    setImages(items)
    setRecognized(false)
    setStage(-1)
    setError('')
  }

  function reset() {
    setImages([])
    setRecognized(false)
    setStage(-1)
    setForm({ ...defaultCInput })
    setGenerating(false)
    setError('')
  }

  async function runRecognition() {
    if (!images.length) {
      setError('请先上传至少 1 张图片，或载入演示图片。')
      return
    }
    setError('')
    setRecognized(false)
    for (let index = 0; index < recognitionStages.length; index += 1) {
      setStage(index)
      await wait(520)
    }
    setForm({ ...defaultCInput })
    setStage(recognitionStages.length)
    setRecognized(true)
  }

  function updateField<K extends keyof CValuationInput>(key: K, value: CValuationInput[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function generateQuote() {
    setGenerating(true)
    await wait(520)
    setCValuation(calculateCQuote(form))
    navigate('/c/quote', { state: { from: 'scan' } })
  }

  return (
    <main className="role-page c-page scan-page">
      <RoleHeader role="C" page="A1 · 拍照秒估价" purpose="两步完成：上传实拍 → 核对并生成透明报价" backTo="/" onReset={reset} />
      <div className="scan-intro page-width">
        <div><span className="section-kicker">PHOTO FIRST · 2 STEPS</span><h1>拍一拍，先把型号与成色填好</h1><p>你不需要理解回收术语，只需核对识别结果、补充功能故障。</p></div>
        <button className="text-button" onClick={() => navigate('/c/chat')}><MessageCircleMore size={17} /> 改为手动对话估价</button>
      </div>
      <StepRail steps={['上传实拍', '核对报价']} current={recognized ? 1 : 0} />
      <div className="scan-layout page-width">
        <section className="scan-capture-panel">
          <MediaPicker idPrefix="c-scan" images={images} onImagesChange={updateImages} busy={busy || generating} demoCondition="pristine" />
          {error && <p className="scan-error" role="alert">{error}</p>}
          <button className="button button-coral button-full scan-primary" type="button" onClick={() => void runRecognition()} disabled={busy || generating || recognized}>
            {busy ? <><LoaderCircle className="spin" size={19} /> 正在模拟识别…</> : recognized ? <><CheckCircle2 size={19} /> 识别结果已回填</> : <><ScanLine size={19} /> 开始模拟识别</>}
          </button>
          <p className="recognition-boundary">当前为图文识别交互演示：使用预标注样本结果，不调用真实视觉模型。</p>
          {stage >= 0 && (
            <ol className="recognition-stage-list" aria-live="polite">
              {recognitionStages.map((item, index) => (
                <li key={item} className={stage > index ? 'is-done' : stage === index ? 'is-running' : ''}>
                  {stage > index ? <Check size={16} /> : stage === index ? <LoaderCircle className="spin" size={16} /> : <span />}
                  <strong>{item}</strong><small>{stage > index ? '完成' : stage === index ? '执行中' : '等待'}</small>
                </li>
              ))}
            </ol>
          )}
        </section>

        <aside className={`scan-review-panel ${recognized ? 'is-ready' : ''}`}>
          {!recognized ? (
            <div className="scan-empty-review">
              <Camera size={34} />
              <span className="section-kicker">WAITING FOR PHOTOS</span>
              <h2>把 5 次问答压缩成 2 步</h2>
              <ol><li><strong>01</strong><span>上传实拍，模拟识别型号、成色和配件。</span></li><li><strong>02</strong><span>只核对功能状态，生成可追溯报价。</span></li></ol>
              <div className="trust-note"><ShieldCheck size={20} /><div><strong>结果可修改，价格同源</strong><span>后续比价、订单与结算共用同一份估值。</span></div></div>
            </div>
          ) : (
            <div className="scan-result-review">
              <div className="scan-review-heading"><div><span className="section-kicker">STEP 2 · HUMAN CHECK</span><h2>核对机况，补充功能故障</h2></div><span className="demo-flag">演示识别</span></div>
              <div className="recognition-evidence">
                <div><CheckCircle2 size={16} /><span>型号特征</span><strong>WATCH GT 5 · 46mm</strong></div>
                <div><CheckCircle2 size={16} /><span>外观证据</span><strong>未见达扣减档的划痕或磕碰</strong></div>
                <div><CheckCircle2 size={16} /><span>配件证据</span><strong>充电器、包装盒样本齐全</strong></div>
              </div>
              <div className="inspection-form">
                <label className="inspection-field"><span>手表型号 <small>可纠正</small></span><select value={form.model} onChange={(event) => updateField('model', event.target.value as ModelKey)}>{Object.values(MODELS).map((model) => <option value={model.key} key={model.key}>{model.name}</option>)}</select></label>
                <label className="inspection-field"><span>整体成色 <small>已自动回填</small></span><select value={form.grade} onChange={(event) => updateField('grade', event.target.value as Grade)}>{grades.map((item) => <option key={item}>{item}</option>)}</select></label>
                <label className="inspection-field"><span>功能状态 <small>请重点核对</small></span><select value={form.functionStatus} onChange={(event) => updateField('functionStatus', event.target.value as FunctionStatus)}>{functions.map((item) => <option key={item}>{item}</option>)}</select></label>
                <label className="inspection-field"><span>配件情况 <small>已自动回填</small></span><select value={form.accessories} onChange={(event) => updateField('accessories', event.target.value as Accessories)}>{accessories.map((item) => <option key={item}>{item}</option>)}</select></label>
              </div>
              <div className="scan-price-preview"><span>当前预估到手</span><strong><sup>¥</sup>{formatMoney(preview.finalPrice)}</strong><small>修改任一项都会实时重算</small></div>
              <PricingReasoning steps={getCValuationReasoning(form)} />
              <AgentTrace steps={getCAgentTrace(preview)} activeIndex={5} />
              <button className="button button-coral button-full" type="button" onClick={() => void generateQuote()} disabled={generating}>
                {generating ? <><LoaderCircle className="spin" size={18} /> 正在生成透明报价…</> : <>核对无误，查看透明报价 <ArrowRight size={18} /></>}
              </button>
            </div>
          )}
        </aside>
      </div>
    </main>
  )
}
