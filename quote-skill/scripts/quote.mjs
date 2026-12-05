#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dataPath = join(root, "references", "demo_quotes.json");
const data = JSON.parse(readFileSync(dataPath, "utf8"));

function argValue(name) {
  const i = process.argv.indexOf(name);
  if (i < 0) return null;
  const value = process.argv[i + 1];
  return value && !value.startsWith("--") ? value : null;
}

const modelInput = argValue("--model");
const conditionInput = argValue("--condition");
const roleInput = argValue("--role") || "C";
const role = roleInput.toUpperCase();
const dataVersion = data.meta?.dataVersion || data.meta?.updated || "未标注";
const disclaimer = data.meta?.disclaimer || "本结果来自虚构演示数据，仅供黑客松演示，不构成真实交易报价。";

if (!["C", "B"].includes(role)) {
  console.error("不支持的角色：" + roleInput + "。只支持 C 或 B。");
  process.exit(1);
}

const missing = [];
if (!modelInput) missing.push("设备型号");
if (!conditionInput) missing.push("成色");

if (missing.length > 0) {
  console.log("信息补充卡");
  console.log("状态：缺少必填信息，已停止自动报价");
  console.log("缺少字段：" + missing.join("、"));
  console.log("请补充：" + missing.join("与") + "后重试。");
  console.log("声明：" + disclaimer);
  process.exit(1);
}

const norm = (s) => String(s).trim().toLowerCase();
const models = data.models || {};
let matchedName = null;

for (const [name, info] of Object.entries(models)) {
  const names = [name, ...(info.aliases || [])];
  if (names.some((n) => norm(n) === norm(modelInput))) {
    matchedName = name;
    break;
  }
}

if (!matchedName) {
  console.log("人工复核卡");
  console.log("状态：未收录型号，已停止自动报价");
  console.log("输入型号：" + modelInput);
  console.log("输入成色：" + conditionInput);
  console.log("数据版本：" + dataVersion);
  console.log("复核原因：当前 JSON 未收录该型号，规则内核不得估算、联想或联网找价。");
  console.log("复核动作：核对型号与别名；如确认应收录，由人工补充并审核 JSON 后重试。");
  console.log("声明：" + disclaimer);
  process.exit(2);
}

const conditions = models[matchedName].conditions || {};
if (!Object.prototype.hasOwnProperty.call(conditions, conditionInput)) {
  console.log("成色复核卡");
  console.log("状态：不支持的成色，已停止自动报价");
  console.log("设备型号：" + matchedName);
  console.log("不支持的成色：" + conditionInput);
  console.log("该型号支持的成色档位：");
  for (const condition of Object.keys(conditions)) console.log("- " + condition);
  console.log("复核动作：请从上述档位中选择；无法对应时转人工定级，不做近似报价。");
  console.log("声明：" + disclaimer);
  process.exit(2);
}

const quote = conditions[conditionInput];
const quoteBasis = `references/demo_quotes.json → models["${matchedName}"].conditions["${conditionInput}"]`;

console.log(role === "C" ? "角色视图：C 端·个人卖家" : "角色视图：B 端·实体门店（内部）");
console.log("设备型号：" + matchedName);
console.log("成色：" + conditionInput);
console.log("收购价区间：" + quote.buyLow + " - " + quote.buyHigh + " 元");
if (role === "B") console.log("利润参考：约 " + quote.profitRef + " 元");
console.log("数据版本：" + dataVersion);
console.log("报价依据：" + quoteBasis);
console.log("风险提示：" + quote.risk);
console.log("声明：" + disclaimer);
