import {
  calculateCQuote,
  formatMoney,
  getCAdjustmentItems,
  getCTransparency,
  MODELS,
  type BValuation,
  type CValuation,
} from './pricing'
import type { DeliveryMethod } from '../store'

export interface AgentTraceStep {
  id: string
  title: string
  tool: string
  detail: string
  evidence: string
}

export interface SourceEvidence {
  id: string
  name: string
  category: string
  observedAt: string
  samples: number
  normalizedPrice: number
  rawRange: [number, number]
  query: string
  rule: string
  confidence: '高' | '中'
}

export interface ChannelEvidence {
  name: string
  grossPrice: number
  fee: number
  netPrice: number
  settlement: string
  fit: string
  compatible: boolean
  updatedAt: string
  change: number
  terms: string
}

export interface ResearchEvidence {
  mode: '内置演示快照'
  capturedAt: string
  sources: SourceEvidence[]
  channels: ChannelEvidence[]
  excluded: Array<{ reason: string; count: number; rule: string }>
  rawSamples: number
  validSamples: number
}

export type TransactionPriority = '价格优先' | '省心优先' | '速度优先'

const C_SAMPLE_META = [
  { samples: 18, spread: 55, confidence: '高' as const, category: '虚构回收平台快照' },
  { samples: 24, spread: 70, confidence: '高' as const, category: '虚构回收平台快照' },
  { samples: 16, spread: 90, confidence: '中' as const, category: '虚构回收平台快照' },
]

export function getCResearch(quote: CValuation): ResearchEvidence {
  const transparency = getCTransparency(quote)
  const query = `${quote.modelName}｜${quote.input.grade}｜${quote.input.functionStatus}｜${quote.input.accessories}`
  const sources = quote.competitors.map((platform, index) => {
    const meta = C_SAMPLE_META[index]
    return {
      id: `C-${String(index + 1).padStart(2, '0')}`,
      name: platform.name,
      category: meta.category,
      observedAt: `2026/12/06 ${transparency.benchmarkPlatforms[index].updatedAt}`,
      samples: meta.samples,
      normalizedPrice: platform.price,
      rawRange: [Math.max(0, platform.price - meta.spread), platform.price + Math.round(meta.spread * 0.7)] as [number, number],
      query,
      rule: '同型号、同成色、同功能与同配件归一后取平台代表价；不混入全新售价或个人闲置挂牌价。',
      confidence: meta.confidence,
    }
  })
  return {
    mode: '内置演示快照',
    capturedAt: '2026/12/06 10:30:12',
    sources,
    channels: [],
    excluded: [{ reason: '口径不符与异常低价', count: 3, rule: '剔除监管锁、租赁机、碎屏故障描述不一致及明显偏离同机况分布的演示样本。' }],
    rawSamples: 61,
    validSamples: 58,
  }
}

export function getBResearch(quote: BValuation): ResearchEvidence {
  const cQuote = calculateCQuote({
    model: quote.input.model,
    grade: quote.input.grade,
    functionStatus: quote.input.functionStatus,
    accessories: quote.input.accessories,
  })
  const cQuery = `${quote.modelName}｜${quote.input.grade}｜${quote.input.functionStatus}｜${quote.input.accessories}`
  const bQuery = `${quote.modelName}｜${quote.input.grade}｜${quote.input.appearance}｜${quote.input.functionStatus}｜${quote.input.accessories}｜${quote.input.warranty ?? '在保6个月以上'}`
  const sourceMeta = [
    { name: '心回收 · 公开回收口径', samples: 22, time: '10:29:48', spread: 85 },
    { name: '旋旋回收 · 公开回收口径', samples: 18, time: '10:29:31', spread: 110 },
    { name: '翻身回收 · 成交样本口径', samples: 26, time: '10:28:56', spread: 130 },
    { name: '华强北同行 · 收货快照', samples: 12, time: '10:28:20', spread: 70 },
  ]
  const sources = sourceMeta.map((source, index) => {
    const isCPlatform = index < 3
    const price = isCPlatform ? cQuote.competitors[index].price : quote.marketPrice
    return {
      id: `M-${String(index + 1).padStart(2, '0')}`,
      name: source.name,
      category: isCPlatform ? '平台公开信息 · 演示归一' : '同行收货信息 · 演示归一',
      observedAt: `2026/12/06 ${source.time}`,
      samples: source.samples,
      normalizedPrice: price,
      rawRange: [price - source.spread, price + Math.round(source.spread * 0.65)] as [number, number],
      query: isCPlatform ? cQuery : bQuery,
      rule: isCPlatform
        ? '同型号、同成色、同功能与同配件归一；与卖家价格选择提醒使用同一组 C 端虚构平台样本。'
        : '按 B 端型号、成色、外观、功能、配件和保修归一，作为门店行情佐证；不与 C 端平台样本混合求均值。',
      confidence: source.spread <= 90 ? '高' as const : '中' as const,
    }
  })
  const fees = [0, 20, 0, 15]
  const settlements = ['验机后约 2 小时', '当日批次结算', '验机后约 4 小时', '次工作日结算']
  const terms = [
    '机况一致不追差；显示异常需故障复检',
    '显示异常暂不接；其他机况以复检为准',
    '支持故障机；重大描述不符可能追差',
    '仅接靓机与小花；大花或故障机不进入主兜底',
  ]
  const channels = quote.channelOffers.map((channel, index) => {
    const incompatibleByFunction = index === 1 && quote.input.functionStatus === '屏幕显示异常'
    const incompatibleByGrade = index === 3 && (quote.input.grade === '82新大花' || quote.input.functionStatus !== '功能全部正常')
    const compatible = !incompatibleByFunction && !incompatibleByGrade
    const fee = fees[index]
    return {
      name: channel.name,
      grossPrice: channel.price + fee,
      fee,
      netPrice: channel.price,
      settlement: settlements[index],
      fit: compatible ? index === 0 ? '本单主兜底' : '可作备选渠道' : '本单机况不适用',
      compatible,
      updatedAt: channel.updatedAt,
      change: channel.change,
      terms: terms[index],
    }
  })
  return {
    mode: '内置演示快照',
    capturedAt: '2026/12/06 10:30:12',
    sources,
    channels,
    excluded: [
      { reason: '个人闲置挂牌价', count: 2, rule: '个人挂牌不等于平台可成交回收价，不进入 B 端行情均值。' },
      { reason: '监管锁与来源不明样本', count: 1, rule: '不满足收货合规前提，直接剔除，不用低价样本拉低基准。' },
    ],
    rawSamples: 81,
    validSamples: 78,
  }
}

export function getCAgentTrace(quote: CValuation): AgentTraceStep[] {
  const research = getCResearch(quote)
  const transparency = getCTransparency(quote)
  const adjustments = getCAdjustmentItems(quote.input)
  return [
    { id: 'intent', title: '理解售机目标', tool: 'intent.parse', detail: `识别 ${quote.modelName}，先锁定同型号价格锚点，再收集缺失机况。`, evidence: '只询问会改变价格的字段，避免无关问答。' },
    { id: 'search', title: '读取三平台虚构行情快照', tool: 'market.snapshot.read', detail: '依次读取心回收、旋旋回收与翻身回收的同型号信息（平台名称、金额、样本与时间均为虚构演示，非实时查询、非已对接渠道）。', evidence: `${research.rawSamples} 条演示样本进入清洗，保留 ${research.validSamples} 条。` },
    { id: 'normalize', title: '统一机况并排除异常', tool: 'market.sample.normalize', detail: '排除监管锁、租赁机与口径不符样本，把虚构平台与 TickCirc 演示报价放在同一机况下比较。', evidence: adjustments.map((item) => `${item.label} ${item.amount >= 0 ? '+' : '−'}¥${formatMoney(Math.abs(item.amount))}`).join(' · ') },
    { id: 'compare', title: '比较同机况到手价', tool: 'offer.compare', detail: `三家虚构平台的同机况均价为 ¥${formatMoney(transparency.industryAverage)}，不是用靓机最高价制造虚假优势。`, evidence: `演示口径差值 ¥${formatMoney(transparency.exclusivePremium)}（${transparency.premiumRate}%），仅用于演示不同报价口径与价格依据的差异，不代表实际高于任何真实平台。` },
    { id: 'decision', title: '生成报价与交易建议', tool: 'checkout.recommend', detail: `基础估价 ¥${formatMoney(quote.basePrice)}＋新人加价券（虚构演示）¥${quote.coupon}，形成当前到手价。`, evidence: `最终 ¥${formatMoney(quote.finalPrice)}；继续比较出售时机、上门与邮寄。` },
  ]
}

export function getBAgentTrace(quote: BValuation): AgentTraceStep[] {
  const research = getBResearch(quote)
  const deduction = Object.values(quote.deductions).reduce((sum, value) => sum + Math.max(0, value), 0)
  const backup = research.channels.filter((channel) => channel.compatible).sort((a, b) => b.netPrice - a.netPrice)[1]
  return [
    { id: 'task', title: '理解收货任务与约束', tool: 'intake.context.parse', detail: `读取 ${quote.modelName} 与机况，先明确“能卖出去、保住毛利、现场可解释”三个目标。`, evidence: '报价不脱离本单机况，不泄露门店成本给到店客人。' },
    { id: 'discover', title: '读取虚构平台与同行快照', tool: 'market.snapshot.read', detail: '读取心回收、旋旋回收、翻身回收与同行收货信息；名称、金额、样本和时间均为虚构演示，非实时查询、非已对接渠道，同时读取四家虚构兜底商。', evidence: `${research.rawSamples} 条演示样本；剔除 ${research.rawSamples - research.validSamples} 条后保留 ${research.validSamples} 条。` },
    { id: 'normalize', title: '清洗样本并统一机况', tool: 'market.sample.normalize', detail: '剔除个人挂牌、监管锁和口径不符数据，再按成色、外观、功能、配件、保修修正。', evidence: `五项扣减合计 ¥${formatMoney(deduction)}；同机况行情 ¥${formatMoney(quote.marketPrice)}。` },
    { id: 'channel', title: '按净到手价匹配兜底', tool: 'channel.net_offer.rank', detail: '不只比较毛报价，还核对结算费用、机况兼容、追差条款与打款时效。', evidence: `主兜底 ¥${formatMoney(quote.channelPrice)}${backup ? `；备选 ${backup.name} 净价 ¥${formatMoney(backup.netPrice)}` : '；当前仅一条兼容渠道'}。` },
    { id: 'stress', title: '压力测试渠道下调风险', tool: 'profit.stress.simulate', detail: '分别模拟兜底价下调 ¥30 与 ¥60，检查报价是否仍满足最低成交与最低毛利约束。', evidence: `当前毛利 ¥${formatMoney(quote.profit)}；渠道下调 ¥60 后演示毛利 ¥${formatMoney(Math.max(0, quote.profit - 60))}。` },
    { id: 'compose', title: '倒推报价并生成证据单', tool: 'quote.evidence.compose', detail: `兜底 ¥${formatMoney(quote.channelPrice)} − 毛利 ¥${formatMoney(quote.profit)} = 建议终端报价 ¥${formatMoney(quote.suggestedPrice)}。`, evidence: '输出价格依据、备选渠道、顾客话术与门店最高收货价。' },
  ]
}

export function getProjectedCValue(quote: CValuation, days: number) {
  const dailyLoss: Record<keyof typeof MODELS, number> = { gt5: 6, watch5: 9, gt4: 4 }
  const loss = days === 0 ? 0 : days * dailyLoss[quote.input.model] + (days >= 30 ? 20 : 0)
  const floor = 120 + MODELS[quote.input.model].coupon
  const price = Math.max(floor, quote.finalPrice - loss)
  return { loss: quote.finalPrice - price, price }
}

export function getMethodRecommendation(priority: TransactionPriority): { method: DeliveryMethod; title: string; detail: string } {
  if (priority === '省心优先') return { method: '邮寄回收', title: '推荐顺丰上门取件', detail: '不用安排现场接待，按安心清单录制封箱视频并交付配件即可。' }
  if (priority === '速度优先') return { method: '上门回收', title: '推荐工程师上门', detail: '当面验机、现场确认，减少物流在途与包裹责任争议。' }
  return { method: '上门回收', title: '先锁当前价，再约上门', detail: '当前演示上门与邮寄同价，价格优先时更应缩短等待，降低行情变化风险。' }
}

export function getBStressTest(quote: BValuation, channelDrop: number, targetProfit: number) {
  const stressedChannel = Math.max(0, quote.channelPrice - channelDrop)
  const maxQuote = Math.max(0, stressedChannel - targetProfit)
  const viable = stressedChannel >= 100 + targetProfit
  return { stressedChannel, maxQuote, viable, realizedProfit: Math.max(0, stressedChannel - Math.min(maxQuote, quote.suggestedPrice)) }
}

export function buildCQuoteReceipt(quote: CValuation) {
  const research = getCResearch(quote)
  const transparency = getCTransparency(quote)
  return [
    'TickCirc · C 端透明报价凭证（演示）',
    '================================',
    `设备：${quote.modelName}`,
    `机况：${quote.input.grade}／${quote.input.functionStatus}／${quote.input.accessories}`,
    `快照：${research.capturedAt}｜内置演示数据，非实时查询`,
    '',
    ...research.sources.map((source) => `${source.id} ${source.name}：¥${formatMoney(source.normalizedPrice)}｜${source.observedAt}｜${source.samples} 条归一样本`),
    `同机况虚构平台均价：¥${formatMoney(transparency.industryAverage)}`,
    ...getCAdjustmentItems(quote.input).map((item) => `${item.label}：${item.value}｜${item.amount >= 0 ? '+' : '−'}¥${formatMoney(Math.abs(item.amount))}`),
    `基础估价 ¥${formatMoney(quote.basePrice)} + 新人加价券（虚构演示）¥${quote.coupon} = ¥${formatMoney(quote.finalPrice)}`,
    `与同机况虚构平台均价的口径差值 ${transparency.premiumRate}%（仅演示不同报价口径与价格依据的差异）`,
    '平台名称、金额、样本与时间均为虚构演示数据，非实时查询、非已对接渠道。',
    '新人加价券仅用于虚构报价构成，不构成无条件的真实优惠承诺。',
    '',
    '说明：本凭证由纯前端 Demo 生成，不构成即时报价或结算承诺。',
  ].join('\n')
}

export function buildBQuoteReceipt(quote: BValuation) {
  const research = getBResearch(quote)
  return [
    'TickCirc · B 端定价与兜底证据单（演示）',
    '==================================',
    `设备：${quote.modelName}`,
    `机况：${quote.input.grade}／${quote.input.appearance}／${quote.input.functionStatus}／${quote.input.accessories}／${quote.input.warranty ?? '在保6个月以上'}`,
    `快照：${research.capturedAt}｜内置演示数据，非实时查询`,
    '',
    '【行情样本】',
    ...research.sources.map((source) => `${source.id} ${source.name}：归一价 ¥${formatMoney(source.normalizedPrice)}｜样本 ${source.samples}｜${source.observedAt}`),
    `清洗：${research.rawSamples} 条原始演示样本，保留 ${research.validSamples} 条；行情参考 ¥${formatMoney(quote.marketPrice)}`,
    '',
    '【兜底渠道净价】',
    ...research.channels.map((channel) => `${channel.name}：毛价 ¥${channel.grossPrice} − 费用 ¥${channel.fee} = 净价 ¥${channel.netPrice}｜${channel.settlement}｜${channel.fit}｜${channel.terms}`),
    '',
    '【门店报价】',
    ...Object.entries(quote.deductions).map(([key, value]) => `${key}：扣减 ¥${value}`),
    `兜底净价 ¥${formatMoney(quote.channelPrice)} − 安全毛利 ¥${formatMoney(quote.profit)} = 建议报价 ¥${formatMoney(quote.suggestedPrice)}`,
    `安全毛利率：${quote.marginRate}%`,
    '',
    '说明：渠道名称与报价均为演示适配数据，不代表当前真实渠道承诺。正式经营须接入授权数据源并由门店验机确认。',
  ].join('\n')
}

/** B 端「卖家价格选择提醒」：用现有虚构 C 端样本，同型号/成色/功能/配件归一后取最高参考价。
 *  只做竞争参考与风险提醒，不自动修改门店报价公式。 */
export interface SellerPriceAlert {
  /** 当前门店建议收购价 */
  suggestedPrice: number
  /** 同机况 C 端最高虚构参考价 */
  referencePrice: number
  /** 当前目标毛利下的安全收货上限（兜底净价 − 目标毛利；再高即破目标毛利） */
  safeCap: number
  /** 归一后的虚构平台同机况参考价明细 */
  referenceSources: Array<{ name: string; price: number }>
  /** 参考价高于门店建议收购价 → 报价竞争力不足提醒 */
  competitionWarning: boolean
  /** 参考价高于安全收货上限 → 要高过它就无法保留目标毛利：价格倒挂提醒 */
  inversionWarning: boolean
  note: string
}

export function getBSellerPriceAlert(quote: BValuation): SellerPriceAlert {
  const referenceSources = getBResearch(quote).sources.slice(0, 3).map((item) => ({ name: item.name, price: item.normalizedPrice }))
  const referencePrice = Math.max(...referenceSources.map((item) => item.price))
  const safeCap = quote.channelPrice - quote.profit
  return {
    suggestedPrice: quote.suggestedPrice,
    referencePrice,
    safeCap,
    referenceSources,
    competitionWarning: referencePrice > quote.suggestedPrice,
    inversionWarning: referencePrice > safeCap,
    note: `已核对：${quote.modelName}／${quote.input.grade}／${quote.input.functionStatus}／${quote.input.accessories}，同型号、同成色、同功能、同配件；与公开样本使用同一组虚构平台数据，同源同值，可直接比较。外观与保修不进入该项 C 端参考价；机况口径不一致时不可直接比较。均为虚构演示数据，非实时查询、非已对接渠道；仅作竞争参考与风险提醒，不自动调整门店报价。`,
  }
}
