import { useState } from 'react'
import { useNavigate } from 'react-router'
import {
  ArrowRight,
  Bot,
  Check,
  CheckCircle2,
  ClipboardCheck,
  LoaderCircle,
  MessageSquareText,
  PackagePlus,
  ScanLine,
} from 'lucide-react'
import BillingCard from '../components/BillingCard'
import AgentTrace from '../components/AgentTrace'
import MediaPicker from '../components/MediaPicker'
import { getBAgentTrace } from '../lib/intelligence'
import { PricingReasoning, RoleHeader, StepRail } from '../components/Common'
import {
  calculateBQuote,
  defaultBInput,
  formatMoney,
  getBValuationReasoning,
  MODELS,
  type Accessories,
  type Appearance,
  type BValuationInput,
  type FunctionStatus,
  type Grade,
  type ModelKey,
  type WarrantyStatus,
} from '../lib/pricing'
import type { MediaItem, VideoItem } from '../lib/media'
import { useDemoStore } from '../store'
import { createBIntakeId } from '../lib/actions'

const intakeStages = ['型号识别', '成色分级', '故障判定', '报价生成', '入库单创建']
const grades: Grade[] = ['96新靓机', '91新小花', '82新大花']
const appearances: Appearance[] = ['无明显划痕', '轻微使用痕迹', '明显磕碰']
const functions: FunctionStatus[] = ['功能全部正常', '续航明显衰减', '屏幕显示异常']
const accessories: Accessories[] = ['全套配件', '单机+充电器', '仅单机']
const warranties: WarrantyStatus[] = ['在保6个月以上', '在保不足6个月', '已过保']
const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms))

export default function BIntakePage() {
  const navigate = useNavigate()
  const { setBValuation, setBIntakeRecord, consumeBQuote, billing } = useDemoStore()
  const [images, setImages] = useState<MediaItem[]>([])
  const [video, setVideo] = useState<VideoItem | null>(null)
  const [stage, setStage] = useState(-1)
  const [recognized, setRecognized] = useState(false)
  const [form, setForm] = useState<BValuationInput>({ ...defaultBInput })
  const [draftIntakeId, setDraftIntakeId] = useState(() => createBIntakeId('RK'))
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState('')
  const busy = stage >= 0 && stage < intakeStages.length
  const preview = calculateBQuote(form)

  function invalidateResult() {
    setRecognized(false)
    setStage(-1)
    setError('')
  }

  function reset() {
    setImages([])
    setVideo(null)
    setRecognized(false)
    setStage(-1)
    setForm({ ...defaultBInput })
    setDraftIntakeId(createBIntakeId('RK'))
    setConfirming(false)
    setError('')
  }

  async function runIntake() {
    if (!images.length || !video) {
      setError('请先准备至少 1 张图片和 1 段功能测试视频；可分别载入演示素材。')
      return
    }
    setError('')
    setRecognized(false)
    for (let index = 0; index < intakeStages.length; index += 1) {
      setStage(index)
      await wait(470)
    }
    setForm({ ...defaultBInput })
    setStage(intakeStages.length)
    setRecognized(true)
  }

  function updateField<K extends keyof BValuationInput>(key: K, value: BValuationInput[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function confirmIntake() {
    setConfirming(true)
    await wait(450)
    setBValuation(calculateBQuote(form))
    setBIntakeRecord({ intakeId: draftIntakeId, createdAt: '2026/12/06 10:31', source: '拍照 + 10 秒视频', status: '已入库（内存演示）' })
    consumeBQuote()
    navigate('/b/result', { state: { from: 'intake' } })
  }

  return (
    <main className="role-page b-page intake-page">
      <RoleHeader role="B" page="B1 · 自动验机录入" purpose="拍照 + 10 秒视频 → 模拟验机 → 核对入库与报价" backTo="/" onReset={reset} />
      <div className="intake-status-line page-width-wide"><span><i /> 视觉识别流程 · 本地演示</span><span>当前品类：智能手表</span><span>人工只做最终核对</span></div>
      <div className="intake-heading page-width-wide">
        <div><span className="section-kicker">AUTOMATED INTAKE</span><h1>让门店新人也按同一标准收货</h1><p>模拟完成型号识别、成色分级、故障判定、报价生成和入库单创建。</p></div>
        <button className="text-button is-inverse" onClick={() => navigate('/b/workspace')}><MessageSquareText size={17} /> 改为手动对话录入</button>
      </div>
      <div className="intake-step-wrap page-width-wide"><StepRail dark steps={['采集素材', '模拟验机', '核对入库']} current={recognized ? 2 : stage >= 0 ? 1 : 0} /></div>
      <div className="intake-layout page-width-wide">
        <section className="intake-capture-panel">
          <MediaPicker
            idPrefix="b-intake"
            images={images}
            onImagesChange={(items) => { setImages(items); invalidateResult() }}
            video={video}
            onVideoChange={(item) => { setVideo(item); invalidateResult() }}
            dark
            busy={busy || confirming}
            demoCondition="used"
          />
          {error && <p className="intake-error" role="alert">{error}</p>}
          <button className="button button-cyan button-full" type="button" onClick={() => void runIntake()} disabled={busy || confirming || recognized}>
            {busy ? <><LoaderCircle className="spin" size={19} /> 正在模拟自动验机…</> : recognized ? <><CheckCircle2 size={19} /> 验机结果待人工核对</> : <><ScanLine size={19} /> 开始模拟验机</>}
          </button>
          <p className="intake-boundary">演示识别不调用真实视觉模型；真实上传只用于本地预览，结果来自预标注样本。</p>
          {stage >= 0 && (
            <ol className="intake-stage-list" aria-live="polite">
              {intakeStages.map((item, index) => (
                <li key={item} className={stage > index ? 'is-done' : stage === index ? 'is-running' : ''}>
                  <span className="intake-stage-index">{stage > index ? <Check size={15} /> : stage === index ? <LoaderCircle className="spin" size={15} /> : index + 1}</span>
                  <strong>{item}</strong><small>{stage > index ? '完成' : stage === index ? '执行中' : '等待'}</small>
                </li>
              ))}
            </ol>
          )}
        </section>

        <aside className="intake-side-column">
          <BillingCard compact />
          <section className={`intake-review-panel ${recognized ? 'is-ready' : ''}`}>
            {!recognized ? (
              <div className="intake-empty-review"><Bot size={34} /><span className="section-kicker">MERCHANT COPILOT</span><h2>验机自动化，成交标准化</h2><p>采集素材后，这里会生成可修改的机况、报价预览与入库单草稿。</p><dl><div><dt>会员剩余</dt><dd>{Math.max(0, billing.monthlyQuota - billing.usedQuotes)} 次</dd></div><div><dt>本单计费</dt><dd>确认时计 1 次</dd></div><div><dt>超额规则</dt><dd>¥{billing.overageUnitPrice.toFixed(1)} / 次</dd></div></dl></div>
            ) : (
              <div className="intake-result-review">
                <div className="intake-review-heading"><div><span className="section-kicker">FINAL HUMAN CHECK</span><h2>核对验机与入库单</h2></div><span className="intake-draft"><PackagePlus size={14} /> {draftIntakeId} · 草稿</span></div>
                <div className="intake-autofill-note"><ClipboardCheck size={17} /><span>以下 6 项已由演示样本自动回填，商家可纠正后再确认。</span></div>
                <div className="intake-form-grid">
                  <label className="inspection-field"><span>手表型号</span><select value={form.model} onChange={(event) => updateField('model', event.target.value as ModelKey)}>{Object.values(MODELS).map((model) => <option value={model.key} key={model.key}>{model.name}</option>)}</select></label>
                  <label className="inspection-field"><span>整体成色</span><select value={form.grade} onChange={(event) => updateField('grade', event.target.value as Grade)}>{grades.map((item) => <option key={item}>{item}</option>)}</select></label>
                  <label className="inspection-field"><span>外观磨损</span><select value={form.appearance} onChange={(event) => updateField('appearance', event.target.value as Appearance)}>{appearances.map((item) => <option key={item}>{item}</option>)}</select></label>
                  <label className="inspection-field"><span>故障判定</span><select value={form.functionStatus} onChange={(event) => updateField('functionStatus', event.target.value as FunctionStatus)}>{functions.map((item) => <option key={item}>{item}</option>)}</select></label>
                  <label className="inspection-field"><span>配件情况</span><select value={form.accessories} onChange={(event) => updateField('accessories', event.target.value as Accessories)}>{accessories.map((item) => <option key={item}>{item}</option>)}</select></label>
                  <label className="inspection-field"><span>保修状态</span><select value={form.warranty} onChange={(event) => updateField('warranty', event.target.value as WarrantyStatus)}>{warranties.map((item) => <option key={item}>{item}</option>)}</select></label>
                </div>
                <div className="intake-price-preview"><div><span>建议终端报价</span><strong>¥{formatMoney(preview.suggestedPrice)}</strong></div><div><span>兜底保底价</span><strong>¥{formatMoney(preview.channelPrice)}</strong></div><div><span>安全毛利</span><strong>+¥{formatMoney(preview.profit)}</strong></div></div>
                <PricingReasoning dark steps={getBValuationReasoning(form)} />
                <AgentTrace dark steps={getBAgentTrace(preview)} activeIndex={6} />
                <button className="button button-cyan button-full" type="button" onClick={() => void confirmIntake()} disabled={confirming}>
                  {confirming ? <><LoaderCircle className="spin" size={18} /> 正在入库并计次…</> : <><CheckCircle2 size={18} /> 核对无误 · 生成三层结算单 <ArrowRight size={18} /></>}
                </button>
                <p className="intake-confirm-note">确认后创建内存演示入库单并计 1 次报价；后续修改扣减不重复计次。</p>
              </div>
            )}
          </section>
        </aside>
      </div>
    </main>
  )
}
