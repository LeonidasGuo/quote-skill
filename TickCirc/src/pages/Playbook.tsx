import { useNavigate } from 'react-router'
import {
  ArrowLeft,
  ArrowRight,
  Bluetooth,
  Camera,
  CheckCircle2,
  CreditCard,
  Database,
  Layers3,
  ReceiptText,
  Route,
  ShieldCheck,
  Store,
  Video,
  Wrench,
} from 'lucide-react'
import { BrandMark } from '../components/Common'

const consumerOptimizations = [
  { module: '首页「核心亮点快捷演示」', action: '开场直接点“拍照两步估价”或“展开定价明细”，无需先听完产品介绍。', content: '拍照入口与基础估价 ¥1,180 ＋ 新人加价券（虚构演示）¥80 ＝ 预估到手 ¥1,260 的透明公式同时前置。', viewpoint: '核心亮点前置 · 小团队聚焦' },
  { module: '/c/scan 拍照秒估价', action: '上传 1—3 张图片或载入演示样本，点击模拟识别；用户只核对型号、成色、配件并补充功能故障。', content: '识别阶段、证据摘要、可修改机况和实时预估价同屏展示。', viewpoint: '行为输入替代提问输入' },
  { module: '/c/quote 三步透明定价', action: '依次查看锚定基准、成色核算、最终报价；修改机况后所有金额同步重算。', content: '三家虚构平台基准价与虚构更新时间、逐项扣减标准、虚构平台均价及演示口径差值；最终价只由基础估价与新人加价券（虚构演示）构成。', viewpoint: '信任 = 让智能可见' },
  { module: '/c/decision 售机决策助手', action: '基于内置折损假设比较 0／7／30 天情景测算，用于演示延后出售可能带来的残值变化，帮助个人卖家理解时间因素；选择价格／省心／速度偏好并完成安心清单。', content: '动态出售建议、上门与邮寄推荐、隐私清除、封箱交接和可保存决策摘要。', viewpoint: '从报价工具升级为交易决策助手' },
  { module: '/c/order 履约与能力演进', action: '提交订单并模拟验机结算，结尾查看视频验机与蓝牙诊断接口。', content: '当前图文版与后续扩展边界明确，不用假按钮冒充未来能力。', viewpoint: '为 6 个月后的模型能力设计' },
]
const merchantOptimizations = [
  { module: '/b/intake 自动验机录入', action: '上传图片与 10 秒视频，依次执行型号识别、成色分级、故障判定、报价生成、入库单创建；商家最终核对。', content: '五项任务进度、六项自动回填机况、入库单草稿与报价预览。', viewpoint: '行为输入替代提问输入' },
  { module: '/b/market 全网行情复核中心', action: '重放 6 步 Agent 轨迹，展开来源证据、剔除日志，切换兼容备选渠道并模拟渠道继续降价。', content: '78 条有效演示样本、四源归一均值、渠道毛价／费用／净价、结算条款、最高收货价和压力后毛利。', viewpoint: '信任 = 数据、规则与风险全部可核查' },
  { module: '/b/result 第一层行情底层', action: '展开四家兜底商报价与价格波动日志，核对最佳兜底价。', content: '行业大盘、收购价、调价幅度、更新时间及具体调价来源。', viewpoint: '信任 = 让智能可见' },
  { module: '/b/result 第二层扣减明细', action: '修改五项扣减或保修状态，先预览，再点击“应用扣减规则”。', content: '标准扣减、门店自定义值、预览报价；应用后话术与成交单同源更新且不重复计次。', viewpoint: '透明规则 + 商家可控' },
  { module: '/b/result 第三层盈利测算', action: '确认建议终端报价、兜底保底价和安全毛利，再复制话术或演示成交。', content: '渠道价 − 终端报价 = 安全毛利，未应用的调整会阻止复制与成交。', viewpoint: '核心功能打透' },
  { module: '门店专业版会员卡', action: '每确认一个新订单计 1 次；确认成交后回写本会话演示毛利，再查看月费回本进度。', content: '¥39/月含 30 次、超额 ¥1.5/次、成交数、锁定演示毛利与预计回本次数；预计收益不冒充真实结算。', viewpoint: '付费筛选真实需求 · ROI 可核算' },
]
const demoTimeline = [
  { time: '0—30 秒', title: '先亮出“拍照 + 透明”', detail: '首页直接展示两个核心入口和一条可口算的报价公式，不讲空泛愿景。', action: '打开拍照估价', to: '/c/scan' },
  { time: '30—80 秒', title: 'C 端两步出价与动态路径', detail: '载入演示图片，执行模拟识别；在对话链路观察检索、清洗、归一、比价和交易建议的 5 步轨迹。', action: '查看透明报价', to: '/c/quote' },
  { time: '80—125 秒', title: '从价格走到交易决策', detail: '展开平台证据，基于内置折损假设比较 0／7／30 天情景测算，按偏好选择上门或邮寄，再完成交接清单。', action: '体验售机决策', to: '/c/decision' },
  { time: '125—195 秒', title: 'B 端自动验机与全网证据', detail: '完成自动录入后，重放 6 步 Agent；展开样本清洗、渠道净价，并做一次渠道下调压力测试。', action: '打开行情复核', to: '/b/market' },
  { time: '195—240 秒', title: '成交、续费账本与赛后复用', detail: '回结算单复制话术并成交，查看锁定演示毛利和月费回本，再落到真实数据与对账替换边界。', action: '打开三层结算单', to: '/b/result' },
]

export default function PlaybookPage() {
  const navigate = useNavigate()
  return (
    <main className="playbook-page">
      <header className="playbook-topbar page-width-wide">
        <button className="icon-button" onClick={() => navigate('/')} aria-label="返回首页"><ArrowLeft size={20} /></button>
        <BrandMark />
        <button className="button button-dark" onClick={() => navigate('/c/scan')}>进入现场演示 <ArrowRight size={17} /></button>
      </header>
      <div className="playbook-content page-width">
        <section className="playbook-hero">
          <span className="section-kicker">HACKATHON → REAL OPERATIONS</span>
          <h1>核心优化总思路</h1>
          <p>把定价从黑盒结果变成可复核的结算过程，把录入从连续提问变成一次采集，再用轻付费验证真实门店需求。</p>
          <div className="playbook-principles"><span><Camera size={17} /> 行为输入</span><span><ReceiptText size={17} /> 智能可见</span><span><CreditCard size={17} /> 轻付费</span><span><Layers3 size={17} /> 可演进架构</span></div>
        </section>

        <section className="playbook-section">
          <div className="playbook-section-heading"><span>C 端 · 个人用户</span><h2>链路优化详情</h2><p>每一项都对应现有页面、真实交互和可见内容。</p></div>
          <div className="optimization-list">{consumerOptimizations.map((item) => <article key={item.module}><div className="optimization-title"><Camera size={20} /><h3>{item.module}</h3><span>{item.viewpoint}</span></div><dl><div><dt>页面模块</dt><dd>{item.module}</dd></div><div><dt>交互动作</dt><dd>{item.action}</dd></div><div><dt>展示内容</dt><dd>{item.content}</dd></div></dl></article>)}</div>
        </section>

        <section className="playbook-section is-merchant">
          <div className="playbook-section-heading"><span>B 端 · 实体商家</span><h2>链路优化详情</h2><p>只打透验机、定价、盈利和付费四个门店核心决策。</p></div>
          <div className="optimization-list">{merchantOptimizations.map((item) => <article key={item.module}><div className="optimization-title"><Store size={20} /><h3>{item.module}</h3><span>{item.viewpoint}</span></div><dl><div><dt>页面模块</dt><dd>{item.module}</dd></div><div><dt>交互动作</dt><dd>{item.action}</dd></div><div><dt>展示内容</dt><dd>{item.content}</dd></div></dl></article>)}</div>
        </section>

        <section className="playbook-section">
          <div className="playbook-section-heading"><span>4 分钟现场节奏</span><h2>黑客松现场演示流程建议</h2><p>按钮可直达对应页面；现场仍按顺序操作，避免只讲静态方案。</p></div>
          <ol className="demo-timeline">{demoTimeline.map((item) => <li key={item.time}><time>{item.time}</time><div><h3>{item.title}</h3><p>{item.detail}</p></div><button className="button button-ghost" onClick={() => navigate(item.to)}>{item.action} <ArrowRight size={16} /></button></li>)}</ol>
        </section>

        <section className="playbook-section reuse-section">
          <div className="playbook-section-heading"><span>赛后不是重做</span><h2>赛后业务落地复用指引</h2><p>保留页面流程与统一定价口径，只替换明确标注的演示适配器。</p></div>
          <div className="reuse-table">
            <div className="reuse-row reuse-head"><span>能力层</span><span>当前 Demo</span><span>赛后替换</span><span>直接复用</span></div>
            <div className="reuse-row"><strong>图文／视频识别</strong><span>预标注样本结果</span><span>真实视觉模型与验机服务</span><span>素材采集、进度、人工核对</span></div>
            <div className="reuse-row"><strong>行情与兜底渠道</strong><span>多样本演示快照、清洗与净价规则</span><span>授权行情、真实渠道条款与结算回写</span><span>Agent 轨迹、证据单、压力测试、三层结算单</span></div>
            <div className="reuse-row"><strong>订单与入库</strong><span>当前页面内存状态</span><span>订单、库存与履约持久化服务</span><span>确认、订单号、成交与结算交互</span></div>
            <div className="reuse-row"><strong>会员计费</strong><span>本地计次与演示续费</span><span>订阅、超额账单与支付服务</span><span>额度展示、计次时点、超额反馈</span></div>
          </div>
          <div className="adapter-grid">
            <article><Video size={21} /><h3>视频远程验机</h3><code>VideoInspectionProvider</code><p>输入视频与门店验机上下文，输出故障项、证据和置信状态；仍进入人工核对。</p><span>接口预留 · 当前不可连接</span></article>
            <article><Bluetooth size={21} /><h3>蓝牙故障诊断</h3><code>BluetoothDiagnosticsProvider</code><p>输入设备诊断结果，回填功能状态；无权限或连接失败时回退手动确认。</p><span>接口预留 · 当前不可检测</span></article>
            <article><Layers3 size={21} /><h3>多品类定价策略</h3><code>CategoryPricingStrategy</code><p>无人机、平板、耳机各自提供基准、扣减和渠道规则，共享三层结算单。</p><span>当前仅实现智能手表</span></article>
          </div>
          <div className="rollout-plan">
            <div><Wrench size={20} /><span><strong>第 1 阶段 · 规则校准</strong>用历史验机单核对型号基准、扣减标准和兜底渠道映射，先让金额可复现。</span></div>
            <div><Store size={20} /><span><strong>第 2 阶段 · 小范围试单</strong>选择少量高频门店，对照人工报价记录识别修正率、报价耗时和成交差异。</span></div>
            <div><CreditCard size={20} /><span><strong>第 3 阶段 · 付费验证</strong>观察会员额度使用、超额付费与复购，不用无限免费数据误导迭代。</span></div>
          </div>
          <div className="reuse-boundary"><ShieldCheck size={19} /><p><strong>交付边界：</strong>当前是可运行的纯前端演示，不含真实视觉识别、实时行情、支付、数据库或跨设备持久化；所有真实上传只在浏览器本地预览。</p></div>
        </section>

        <section className="playbook-final-cta"><div><Route size={25} /><span><strong>从真实痛点开始，也从真实业务继续</strong><small>双端演示、完整假设与复用边界均已内置。</small></span></div><div><button className="button button-coral" onClick={() => navigate('/c/scan')}>演示 C 端 <ArrowRight size={17} /></button><button className="button button-dark" onClick={() => navigate('/b/intake')}>演示 B 端 <ArrowRight size={17} /></button></div></section>
      </div>
      <footer className="playbook-footer page-width"><CheckCircle2 size={16} /> 聚焦智能手表单品类 · 演示数据不构成实时回收报价 <button className="text-button" onClick={() => navigate('/')}><Database size={15} /> 返回角色首页</button></footer>
    </main>
  )
}
