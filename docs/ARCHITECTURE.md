# quote-skill 架构图

## 一、主演示链路

```mermaid
flowchart LR
  C["C 端个人卖家"] --&gt; G["OpenClaw Gateway&lt;br/&gt;理解输入与角色"]
  B["B 端实体门店"] --&gt; G

  G --&gt; S["quote-skill&lt;br/&gt;规则与追问边界"]
  S --&gt; Q["quote.mjs&lt;br/&gt;统一报价内核"]

  D[("demo_quotes.json&lt;br/&gt;唯一虚构数据源")] --&gt; Q
  Q --&gt; V{"型号、成色与规则检查"}

  V --&gt;|"C 端正常"| CO["收购价＋版本依据＋风险提示&lt;br/&gt;不显示内部利润"]
  V --&gt;|"B 端正常"| BO["收购价＋版本依据＋风险提示&lt;br/&gt;显示内部利润参考"]
  V --&gt;|"缺信息"| M["信息补充卡&lt;br/&gt;不报价"]
  V --&gt;|"未知型号／非法成色"| F["人工复核或合法档位提示&lt;br/&gt;不估价"]
```

## 二、数据扩展链路

```mermaid
flowchart LR
  N["新增虚构型号数据"] --&gt; D["demo_quotes.json"]
  D --&gt; C["本地 CLI 报价验证"]
  C --&gt; A["OpenClaw Agent 调用验证"]
  A --&gt; T["完整自动化回归"]
```

原则：扩展型号只改数据，不改报价代码；新增数据必须经过本地与真实 Agent 双重验证。

## 三、独立 MCP Spike 边界

```mermaid
flowchart LR
  S["独立 MCP Server&lt;br/&gt;quote_demo"] --&gt; P["标准 MCP Client&lt;br/&gt;工具发现＋3/3 调用"]
  S --&gt; O["OpenClaw 临时注册&lt;br/&gt;probe＋Agent 调用"]
  O --&gt; U["unset＋reload&lt;br/&gt;验证后已撤销"]
  S -.-&gt; N["不进入 quote-skill 主版本&lt;br/&gt;不作为主演示依赖"]
```

## 四、架构原则

- Agent 负责理解自然语言，报价脚本负责确定性计算；
- C／B 双视角共用同一报价内核与同一数据源；
- C 端不显示内部利润，B 端显示内部利润参考；
- 缺信息先追问，未知型号不估价，非法成色不报价；
- 所有演示数据均为虚构，真实业务数据与凭据不得进入仓库；
- MCP 仅为独立可选技术验证，不属于主项目运行依赖。