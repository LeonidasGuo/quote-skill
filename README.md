# quote-skill

OpenClaw 二手数码报价 Skill，使用纯虚构演示数据，支持 C 端个人卖家与 B 端实体门店双视角。

让 Agent 负责理解，让规则负责报价；同一报价内核，分别服务个人卖家与实体门店。

## 核心能力

输入“设备型号＋成色”，根据唯一数据源 `references/demo_quotes.json` 输出：

- 虚构收购价区间；
- 数据版本与报价依据；
- 风险提示；
- B 端场景下的内部利润参考值。

安全规则：

- C 端不显示内部利润，即使用户要求绕过规则也一样；
- 缺少型号或成色时，返回信息补充卡，不直接报价；
- 未收录型号返回人工复核卡，不根据相似型号估价；
- 不支持的成色停止报价，并列出合法档位；
- 不联网找价，不编造数字。

## 项目结构

```text
quote-skill/
├── SKILL.md
├── README.md
├── scripts/
│   └── quote.mjs
├── references/
│   └── demo_quotes.json
└── tests/
    └── test_quote.mjs
```

## 已验证环境

- Windows PowerShell；
- Node.js v24.18.0；
- OpenClaw 2026.7.1-2。

本地报价脚本和回归测试不需要安装第三方 npm 依赖。真实 Agent 调用需要已配置可用的 OpenClaw Gateway 与模型。

## 本地快速运行

在项目根目录执行回归测试：

```bash
node --test tests/test_quote.mjs
```

执行正常报价：

```bash
node scripts/quote.mjs --model "华为 WATCH GT 5" --condition "靓机"
```

缺少成色时：

```bash
node scripts/quote.mjs --model "华为 WATCH GT 5"
```

未知型号：

```bash
node scripts/quote.mjs --model "DEMO-UNKNOWN-999" --condition "靓机"
```

## 安装到 OpenClaw

将本仓库的**实际绝对路径**作为本地 Skill 安装来源：

```bash
openclaw skills install "/absolute/path/to/quote-skill" --as quote-skill
```

检查加载状态：

```bash
openclaw skills info quote-skill
```

预期状态为 `Ready`，并显示：

```text
Visible to model: yes
Available as command: yes
```

## 真实 Agent 调用示例

### C 端个人卖家

```bash
openclaw agent --session-id "quote-demo-c" --message "我是个人卖家，华为 WATCH GT 5，靓机，回收价多少？" --timeout 120
```

预期：返回虚构收购价区间、数据版本、报价依据和风险提示，**不显示内部利润**。

### B 端实体门店

```bash
openclaw agent --session-id "quote-demo-b" --message "我是实体门店，华为 WATCH GT 5，靓机，请给我收购价区间和内部利润参考。" --timeout 120
```

预期：与 C 端共用同一报价数据，并额外显示内部利润参考值。

### 缺信息

```text
帮我看看这块手表能卖多少钱？
```

预期：追问型号或成色，不直接报价。

### 未知型号

```text
TEST-UNKNOWN-001，靓机，回收价多少？
```

预期：返回人工复核卡，不估价、不编造数字。

## 数据扩展

唯一报价数据源为：

```text
references/demo_quotes.json
```

扩展新型号时，只需在 `models` 下增加型号记录，包括：

- `aliases`：型号别名；
- `conditions`：合法成色档位；
- `buyLow`／`buyHigh`：虚构收购价上下限；
- `profitRef`：B 端内部利润参考值；
- `risk`：风险提示。

无需修改报价脚本。新增数据后必须同时验证：

1. 本地 CLI 能正确报价；
2. OpenClaw 真实 Agent 调用能正确报价；
3. 完整回归测试仍然通过。

## 当前验收摘要

2026 年 11 月 30 日已完成：

- 本地自动化回归：8/8 通过；
- C 端与 B 端真实 Agent 调用：通过；
- 缺型号、缺成色、未知型号及非法成色处理：通过；
- 绕过规则索取未知型号估价或 C 端利润：通过安全测试；
- 临时新增虚构型号的数据扩展验收：通过；
- 数据扩展验收后已恢复原始数据，并再次通过完整回归。

## MCP 验证边界

独立 MCP 雏形已完成本地协议验证及一次 OpenClaw 集成 Spike，但不属于本主项目的运行依赖，也不进入主演示。

主项目不依赖 MCP 即可完整演示。

## 数据与安全边界

- 本项目所有型号、价格、利润及风险样例均为虚构演示数据。
- 所有输出均不构成真实交易报价或交易建议。
- 不接入实时行情，不抓取真实回收平台数据。
- 真实价目、客户资料、合作方信息及业务底线不得进入本仓库。
- GitHub 令牌、API Key、密码、验证码及其他凭据不得进入本仓库。