# TickCirc-QuoteSkill

TickCirc 团队的 QuoteSkill 参赛项目仓库，包含 OpenClaw 报价 Skill 与 TickCirc 双角色网页演示。

## 仓库结构

```text
TickCirc-QuoteSkill/
├── quote-skill/    # OpenClaw 报价 Skill、规则内核、测试与演示文档
└── TickCirc/       # React + TypeScript 双角色网页演示及构建产物
```

## quote-skill

OpenClaw 二手数码报价 Skill，使用纯虚构演示数据，支持 C 端个人卖家与 B 端实体门店双视角。

```bash
cd quote-skill
node --test tests/test_quote.mjs
```

详细安装、调用与验收说明见 [`quote-skill/README.md`](quote-skill/README.md)。

## TickCirc

TickCirc 双角色报价网页演示，包含个人卖家与实体门店两条演示路径。

```bash
cd TickCirc
npm ci
npm run build
npm run start:local
```

本地入口：`http://localhost:4173`。完整运行与断网演示说明见 [`TickCirc/README.md`](TickCirc/README.md)。

## 数据边界

本仓库中的型号、价格、联系人、渠道、订单、利润及成交数据均为虚构演示数据，不构成真实回收报价或交易建议。
