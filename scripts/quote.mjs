#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const data = JSON.parse(readFileSync(join(root, "references", "demo_quotes.json"), "utf8"));

function argValue(name) {
  const i = process.argv.indexOf(name);
  return i >= 0 && i + 1 < process.argv.length ? process.argv[i + 1] : null;
}

const modelInput = argValue("--model");
const conditionInput = argValue("--condition");

if (!modelInput || !conditionInput) {
  const missing = [];
  if (!modelInput) missing.push("设备型号");
  if (!conditionInput) missing.push("成色");
  console.error("请先补充" + missing.join("和") + "，再生成虚构演示报价。");
  console.error("用法: node scripts/quote.mjs --model \"<设备型号>\" --condition \"<成色>\"");
  console.error("声明：" + data.meta.disclaimer);
  process.exit(1);
}

const norm = (s) => String(s).trim().toLowerCase();
const models = data.models;

let matchedName = null;
for (const [name, info] of Object.entries(models)) {
  const names = [name, ...(info.aliases || [])];
  if (names.some((n) => norm(n) === norm(modelInput))) {
    matchedName = name;
    break;
  }
}

if (!matchedName) {
  console.log("未收录型号：" + modelInput);
  console.log("已收录型号清单：");
  for (const name of Object.keys(models)) console.log("- " + name);
  process.exit(2);
}

const conditions = models[matchedName].conditions;
if (!Object.prototype.hasOwnProperty.call(conditions, conditionInput)) {
  console.log("型号「" + matchedName + "」不支持的成色：" + conditionInput);
  console.log("该型号支持的成色档位：");
  for (const c of Object.keys(conditions)) console.log("- " + c);
  process.exit(2);
}

const q = conditions[conditionInput];
console.log("设备型号：" + matchedName);
console.log("成色：" + conditionInput);
console.log("收购价区间：" + q.buyLow + " - " + q.buyHigh + " 元");
console.log("利润参考：约 " + q.profitRef + " 元");
console.log("风险提示：" + q.risk);
console.log("声明：" + data.meta.disclaimer);
