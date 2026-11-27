import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import assert from "node:assert/strict";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const script = join(root, "scripts", "quote.mjs");

function run(args) {
  try {
    const out = execFileSync("node", [script, ...args], { encoding: "utf8" });
    return { code: 0, out };
  } catch (e) {
    return { code: e.status ?? 1, out: String(e.stdout || "") + String(e.stderr || "") };
  }
}

const ok = run(["--model", "华为 WATCH GT 5", "--condition", "靓机"]);
assert.equal(ok.code, 0, "正常报价应成功");
assert.match(ok.out, /收购价区间：700 - 800 元/, "应返回演示价区间");
assert.match(ok.out, /虚构演示数据/, "必须带虚构声明");

const alias = run(["--model", "gt5", "--condition", "小花"]);
assert.equal(alias.code, 0, "别名应能命中");
assert.match(alias.out, /华为 WATCH GT 5/, "别名应归一到正式型号名");

const noModel = run(["--model", "诺基亚 3310", "--condition", "靓机"]);
assert.equal(noModel.code, 2, "未收录型号应退出码 2");
assert.match(noModel.out, /未收录型号/, "应提示未收录");
assert.match(noModel.out, /Apple Watch Series 9/, "应列出已收录清单");

const noCond = run(["--model", "华为 WATCH GT 5", "--condition", "战损"]);
assert.equal(noCond.code, 2, "不支持的成色应退出码 2");
assert.match(noCond.out, /不支持的成色/, "应提示不支持");
assert.match(noCond.out, /大花/, "应列出支持的成色档位");

const missing = run(["--model", "华为 WATCH GT 5"]);
assert.equal(missing.code, 1, "缺参数应退出码 1");

console.log("全部测试通过：5/5");
