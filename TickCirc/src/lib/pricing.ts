export type ModelKey = 'gt5' | 'watch5' | 'gt4'
export type Grade = '96新靓机' | '91新小花' | '82新大花'
export type FunctionStatus = '功能全部正常' | '续航明显衰减' | '屏幕显示异常'
export type Accessories = '全套配件' | '单机+充电器' | '仅单机'
export type Appearance = '无明显划痕' | '轻微使用痕迹' | '明显磕碰'
export type WarrantyStatus = '在保6个月以上' | '在保不足6个月' | '已过保'

export interface ModelInfo {
  key: ModelKey
  name: string
  shortName: string
  cBase: number
  bMarketBase: number
  coupon: number
  safeProfit: number
}

export const MODELS: Record<ModelKey, ModelInfo> = {
  gt5: {
    key: 'gt5',
    name: '华为 WATCH GT 5 46mm',
    shortName: 'WATCH GT 5',
    cBase: 1180,
    bMarketBase: 1580,
    coupon: 80,
    safeProfit: 125,
  },
  watch5: {
    key: 'watch5',
    name: '华为 WATCH 5 46mm',
    shortName: 'WATCH 5',
    cBase: 1680,
    bMarketBase: 2280,
    coupon: 100,
    safeProfit: 180,
  },
  gt4: {
    key: 'gt4',
    name: '华为 WATCH GT 4 46mm',
    shortName: 'WATCH GT 4',
    cBase: 820,
    bMarketBase: 1120,
    coupon: 50,
    safeProfit: 80,
  },
}

export interface CValuationInput {
  model: ModelKey
  grade: Grade
  functionStatus: FunctionStatus
  accessories: Accessories
}

export interface BValuationInput extends CValuationInput {
  appearance: Appearance
  warranty?: WarrantyStatus
}

export interface CValuation {
  input: CValuationInput
  modelName: string
  basePrice: number
  coupon: number
  finalPrice: number
  channelPrice: number
  competitors: Array<{ name: string; note: string; price: number }>
}

export interface PricingDeductions {
  grade: number
  appearance: number
  functionStatus: number
  accessories: number
  warranty: number
}

export interface ChannelOffer {
  name: string
  price: number
  updatedAt: string
  change: number
}

export interface PriceLog {
  time: string
  source: string
  detail: string
  impact: number
}

export interface BValuation {
  input: BValuationInput
  modelName: string
  marketPrice: number
  channelPrice: number
  suggestedPrice: number
  profit: number
  marginRate: number
  deductions: PricingDeductions
  channelOffers: ChannelOffer[]
  priceLogs: PriceLog[]
}

export interface PricingReasoningStep {
  title: string
  detail: string
  formula: string
  isResult?: boolean
}

const gradeDeduction: Record<Grade, number> = {
  '96新靓机': 0,
  '91新小花': 120,
  '82新大花': 300,
}

const functionDeduction: Record<FunctionStatus, number> = {
  '功能全部正常': 0,
  '续航明显衰减': 110,
  '屏幕显示异常': 400,
}

const accessoryDeduction: Record<Accessories, number> = {
  '全套配件': 0,
  '单机+充电器': 60,
  '仅单机': 140,
}

const appearanceDeduction: Record<Appearance, number> = {
  '无明显划痕': 0,
  '轻微使用痕迹': 40,
  '明显磕碰': 100,
}

const warrantyDeduction: Record<WarrantyStatus, number> = {
  '在保6个月以上': 0,
  '在保不足6个月': 30,
  '已过保': 60,
}

export function getStandardBDeductions(input: BValuationInput): PricingDeductions {
  return {
    grade: gradeDeduction[input.grade],
    appearance: appearanceDeduction[input.appearance],
    functionStatus: functionDeduction[input.functionStatus],
    accessories: accessoryDeduction[input.accessories],
    warranty: warrantyDeduction[input.warranty ?? '在保6个月以上'],
  }
}

export function getCAdjustmentItems(input: CValuationInput) {
  const items: Array<{ key: string; label: string; value: string; amount: number; standard: string }> = [
    { key: 'grade', label: '整体成色', value: input.grade, amount: -gradeDeduction[input.grade], standard: '96新 ¥0 · 91新 −¥120 · 82新 −¥300' },
    { key: 'functionStatus', label: '功能状态', value: input.functionStatus, amount: -functionDeduction[input.functionStatus], standard: '正常 ¥0 · 续航衰减 −¥110 · 显示异常 −¥400' },
    { key: 'accessories', label: '配件情况', value: input.accessories, amount: -accessoryDeduction[input.accessories], standard: '全套 ¥0 · 单机+充电器 −¥60 · 仅单机 −¥140' },
  ]
  const rawBase = MODELS[input.model].cBase + items.reduce((sum, item) => sum + item.amount, 0)
  if (rawBase < 120) {
    items.push({ key: 'protection', label: '最低回收价保护', value: '触发 ¥120 下限', amount: 120 - rawBase, standard: '基础估价不低于 ¥120，避免极端机况出现零价或负价' })
  }
  return items
}

export function getCTransparency(quote: CValuation) {
  const model = MODELS[quote.input.model]
  const benchmarkPlatforms = [
    { name: '心回收', price: Math.max(100, model.cBase - 20), updatedAt: '10:29:48' },
    { name: '旋旋回收', price: Math.max(100, model.cBase + 30), updatedAt: '10:29:31' },
    { name: '翻身回收', price: Math.max(100, model.cBase + 60), updatedAt: '10:28:56' },
  ]
  const pristineAverage = Math.round(benchmarkPlatforms.reduce((sum, item) => sum + item.price, 0) / benchmarkPlatforms.length)
  const industryAverage = Math.round(quote.competitors.reduce((sum, item) => sum + item.price, 0) / quote.competitors.length)
  const conditionAdjustment = quote.basePrice - model.cBase
  const exclusivePremium = quote.finalPrice - industryAverage
  const premiumRate = Number(((exclusivePremium / industryAverage) * 100).toFixed(1))
  return { benchmarkPlatforms, pristineAverage, industryAverage, conditionAdjustment, exclusivePremium, premiumRate }
}

export const defaultCInput: CValuationInput = {
  model: 'gt5',
  grade: '96新靓机',
  functionStatus: '功能全部正常',
  accessories: '全套配件',
}

export const defaultBInput: BValuationInput = {
  model: 'gt5',
  grade: '91新小花',
  appearance: '轻微使用痕迹',
  functionStatus: '功能全部正常',
  accessories: '单机+充电器',
  warranty: '在保6个月以上',
}

export function calculateCQuote(input: CValuationInput): CValuation {
  const model = MODELS[input.model]
  const basePrice = Math.max(
    120,
    model.cBase - gradeDeduction[input.grade] - functionDeduction[input.functionStatus] - accessoryDeduction[input.accessories],
  )
  const finalPrice = basePrice + model.coupon
  const competitors = [
    { name: '心回收', note: '同机况预估基准（虚构演示）', price: Math.max(100, basePrice - 20) },
    { name: '旋旋回收', note: '同机况预估基准（虚构演示）', price: Math.max(100, basePrice + 30) },
    { name: '翻身回收', note: '同机况预估基准（虚构演示）', price: Math.max(100, basePrice + 60) },
  ]

  return {
    input,
    modelName: model.name,
    basePrice,
    coupon: model.coupon,
    finalPrice,
    channelPrice: basePrice + 240,
    competitors,
  }
}

export function calculateBQuote(input: BValuationInput, overrides?: Partial<PricingDeductions>): BValuation {
  const model = MODELS[input.model]
  const deductions = { ...getStandardBDeductions(input), ...overrides }
  const totalDeduction = Object.values(deductions).reduce((sum, value) => sum + Math.max(0, value), 0)
  const marketPrice = Math.max(220, model.bMarketBase - totalDeduction)
  const channelPrice = marketPrice - 60
  const profit = Math.min(model.safeProfit, Math.max(40, channelPrice - 100))
  const suggestedPrice = channelPrice - profit
  const channelOffers = [
    { name: '深港数码回收', offset: 0, updatedAt: '10:30:12', change: -20 },
    { name: '华强北优选', offset: -40, updatedAt: '10:29:48', change: -20 },
    { name: '云兜快收', offset: -20, updatedAt: '10:29:31', change: -10 },
    { name: '鹏程二手', offset: -70, updatedAt: '10:28:56', change: 0 },
  ].map((item) => ({ name: item.name, price: channelPrice + item.offset, updatedAt: item.updatedAt, change: item.change }))
  const priceLogs: PriceLog[] = [
    { time: '10:26', source: '深港数码回收、华强北优选', detail: `两家兜底商因 ${model.shortName} 到货款增加同步下调 ¥20，系统按来源记录，未私自改价。`, impact: -20 },
    { time: '10:18', source: '云兜快收', detail: '靓机采购价小幅回调 ¥10；本单小花档仅作行情参考，不重复扣减。', impact: -10 },
    { time: '10:05', source: '行业大盘快照', detail: '同型号近 2 小时成交样本波动处于演示安全区间，维持当前基准。', impact: 0 },
  ]

  return {
    input,
    modelName: model.name,
    marketPrice,
    channelPrice,
    suggestedPrice,
    profit,
    marginRate: Number(((profit / channelPrice) * 100).toFixed(1)),
    deductions,
    channelOffers,
    priceLogs,
  }
}

const yuan = (value: number) => `¥${formatMoney(value)}`

export function getCValuationReasoning(input: Partial<CValuationInput>): PricingReasoningStep[] {
  if (!input.model) return []
  const model = MODELS[input.model]
  const isComplete = Boolean(input.grade && input.functionStatus && input.accessories)

  if (isComplete) {
    const quote = calculateCQuote(input as CValuationInput)
    const deductions = gradeDeduction[quote.input.grade]
      + functionDeduction[quote.input.functionStatus]
      + accessoryDeduction[quote.input.accessories]
    const adjustedPrice = model.cBase - deductions
    const baseFormula = adjustedPrice === quote.basePrice
      ? `${yuan(model.cBase)} − ${yuan(deductions)} = 基础估价 ${yuan(quote.basePrice)}`
      : `${yuan(model.cBase)} − ${yuan(deductions)} = ${yuan(adjustedPrice)}，触发最低回收价 ${yuan(quote.basePrice)}`

    return [
      {
        title: '识别型号，确定价格锚点',
        detail: `${model.name}，以靓机、功能正常、全套配件的演示基准起算。`,
        formula: `型号基准 ${yuan(model.cBase)}`,
      },
      {
        title: '逐项核对机况扣减',
        detail: `成色 ${yuan(gradeDeduction[quote.input.grade])}＋功能 ${yuan(functionDeduction[quote.input.functionStatus])}＋配件 ${yuan(accessoryDeduction[quote.input.accessories])}，共扣减 ${yuan(deductions)}。`,
        formula: baseFormula,
      },
      {
        title: '叠加新人加价券',
        detail: `新人加价券（虚构演示）${yuan(quote.coupon)}，仅用于演示报价构成，不构成无条件的真实优惠承诺。`,
        formula: `新人加价券（虚构演示）= ${yuan(quote.coupon)}`,
      },
      {
        title: '得出当前预估到手价',
        detail: '基础估价与新人加价券两项同源计算，并同步到后续比价、订单与结算页面。',
        formula: `${yuan(quote.basePrice)} ＋ ${yuan(quote.coupon)} = ${yuan(quote.finalPrice)}`,
        isResult: true,
      },
    ]
  }

  const steps: PricingReasoningStep[] = [{
    title: '已识别型号，先锁定基准',
    detail: `${model.name}；后续只修正机况，不更换价格口径。`,
    formula: `当前型号基准 ${yuan(model.cBase)}`,
  }]
  let runningPrice = model.cBase

  if (input.grade) {
    const deduction = gradeDeduction[input.grade]
    const previousPrice = runningPrice
    runningPrice -= deduction
    steps.push({
      title: '成色进入计算',
      detail: `${input.grade}${deduction ? `，扣减 ${yuan(deduction)}` : '，无需扣减'}；功能与配件仍待确认。`,
      formula: `${yuan(previousPrice)} − ${yuan(deduction)} = ${yuan(runningPrice)}`,
    })
  }
  if (input.functionStatus) {
    const deduction = functionDeduction[input.functionStatus]
    const previousPrice = runningPrice
    runningPrice -= deduction
    steps.push({
      title: '功能状态进入计算',
      detail: `${input.functionStatus}${deduction ? `，扣减 ${yuan(deduction)}` : '，无需扣减'}；最后再核对配件。`,
      formula: `${yuan(previousPrice)} − ${yuan(deduction)} = ${yuan(runningPrice)}`,
    })
  }
  return steps
}

export function getBValuationReasoning(input: Partial<BValuationInput>): PricingReasoningStep[] {
  if (!input.model) return []
  const model = MODELS[input.model]
  const isComplete = Boolean(input.grade && input.appearance && input.functionStatus && input.accessories)

  if (isComplete) {
    const quote = calculateBQuote(input as BValuationInput)
    const deductions = gradeDeduction[quote.input.grade]
      + appearanceDeduction[quote.input.appearance]
      + functionDeduction[quote.input.functionStatus]
      + accessoryDeduction[quote.input.accessories]
      + warrantyDeduction[quote.input.warranty ?? '在保6个月以上']
    const adjustedMarket = model.bMarketBase - deductions
    const marketFormula = adjustedMarket === quote.marketPrice
      ? `${yuan(model.bMarketBase)} − ${yuan(deductions)} = 行情参考价 ${yuan(quote.marketPrice)}`
      : `${yuan(model.bMarketBase)} − ${yuan(deductions)} = ${yuan(adjustedMarket)}，触发最低行情价 ${yuan(quote.marketPrice)}`

    return [
      {
        title: '识别型号，读取行情基准',
        detail: `${model.name}，先取同型号靓机、功能正常、全套配件的演示行情。`,
        formula: `行情基准 ${yuan(model.bMarketBase)}`,
      },
      {
        title: '汇总五项机况修正',
        detail: `成色 ${yuan(gradeDeduction[quote.input.grade])}＋外观 ${yuan(appearanceDeduction[quote.input.appearance])}＋功能 ${yuan(functionDeduction[quote.input.functionStatus])}＋配件 ${yuan(accessoryDeduction[quote.input.accessories])}＋保修 ${yuan(warrantyDeduction[quote.input.warranty ?? '在保6个月以上'])}，共扣减 ${yuan(deductions)}。`,
        formula: marketFormula,
      },
      {
        title: '匹配可成交兜底渠道',
        detail: '在行情参考价下预留 ¥60 渠道空间，先确认这台机器有明确兜底出口。',
        formula: `${yuan(quote.marketPrice)} − ¥60 = 兜底渠道价 ${yuan(quote.channelPrice)}`,
      },
      {
        title: '优先锁定安全毛利',
        detail: `按 ${model.shortName} 的安全毛利上限 ${yuan(model.safeProfit)} 核算，同时满足最低 ¥40 的利润要求。`,
        formula: `min(${yuan(model.safeProfit)}, max(¥40, ${yuan(quote.channelPrice)} − ¥100)) = ${yuan(quote.profit)}`,
      },
      {
        title: '从兜底价倒推门店报价',
        detail: '先保住渠道与利润，再确定给客人的价格；毛利率按兜底渠道价计算。',
        formula: `${yuan(quote.channelPrice)} − ${yuan(quote.profit)} = 建议报价 ${yuan(quote.suggestedPrice)}；毛利率 ${quote.marginRate}%`,
        isResult: true,
      },
    ]
  }

  const steps: PricingReasoningStep[] = [{
    title: '已识别型号，锁定行情锚点',
    detail: `${model.name}；后续外观、功能和配件都会同步影响渠道价。`,
    formula: `当前行情基准 ${yuan(model.bMarketBase)}`,
  }]
  let runningPrice = model.bMarketBase
  const progressiveSteps = [
    { key: 'grade' as const, title: '成色档位进入计算', deduction: input.grade ? gradeDeduction[input.grade] : 0 },
    { key: 'appearance' as const, title: '外观磨损进入计算', deduction: input.appearance ? appearanceDeduction[input.appearance] : 0 },
    { key: 'functionStatus' as const, title: '功能状态进入计算', deduction: input.functionStatus ? functionDeduction[input.functionStatus] : 0 },
  ]

  for (const step of progressiveSteps) {
    const value = input[step.key]
    if (!value) continue
    const previousPrice = runningPrice
    runningPrice -= step.deduction
    steps.push({
      title: step.title,
      detail: `${value}${step.deduction ? `，扣减 ${yuan(step.deduction)}` : '，无需扣减'}；继续收齐剩余机况。`,
      formula: `${yuan(previousPrice)} − ${yuan(step.deduction)} = ${yuan(runningPrice)}`,
    })
  }
  return steps
}

export const defaultCValuation = calculateCQuote(defaultCInput)
export const defaultBValuation = calculateBQuote(defaultBInput)

export function formatMoney(value: number) {
  return new Intl.NumberFormat('zh-CN').format(value)
}

export function getBQuoteScript(valuation: BValuation) {
  const { input } = valuation
  return `您好，您这块${valuation.modelName}，目前机况为${input.grade}、${input.appearance}，${input.functionStatus}，配件情况是${input.accessories}。结合今日演示行情，门店建议回收价为 ¥${formatMoney(valuation.suggestedPrice)}。现场验机与描述一致，就按这个价格结算。`
}
