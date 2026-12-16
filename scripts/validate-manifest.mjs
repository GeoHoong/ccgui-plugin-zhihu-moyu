// 本地校验：与市场 CI 的核心检查保持一致（manifest schema、权限形状、素材路径、
// 黑名单、体积、CSS 自包含、i18n 注册）。零依赖，Node 18+。
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const errors = [];
const warnings = [];
const fail = (msg) => errors.push(msg);
const warn = (msg) => warnings.push(msg);
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");
const exists = (rel) => fs.existsSync(path.join(root, rel));

function semverOk(value) {
  return typeof value === "string" && /^\d+\.\d+\.\d+$/.test(value);
}

// ── manifest.json ─────────────────────────────────────────────────────────
let manifest;
try {
  manifest = JSON.parse(read("manifest.json"));
} catch (e) {
  console.error("manifest.json 无法解析：" + e.message);
  process.exit(1);
}

if (typeof manifest.id !== "string" || !/^[a-z0-9][a-z0-9-]{1,63}$/.test(manifest.id)) fail("id 不合法（^[a-z0-9][a-z0-9-]{1,63}$）");
if (typeof manifest.name !== "string" || !manifest.name.trim()) fail("name 必填");
else if ([...manifest.name].length > 30) fail("name 超过 30 字");
if (!semverOk(manifest.version)) fail("version 必须为 x.y.z");
if (!semverOk(manifest.minAppVersion)) fail("minAppVersion 必须为 x.y.z");
if (typeof manifest.author !== "string" || !manifest.author.trim()) fail("author 必填");
if (typeof manifest.repo !== "string" || !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(manifest.repo)) fail("repo 必须为 owner/repo");
if (typeof manifest.license !== "string" || !manifest.license.trim()) fail("license 必填");
if (typeof manifest.description !== "string" || !manifest.description.trim()) fail("description 必填");
else if ([...manifest.description].length > 120) fail("description 超过 120 字");
if (!["js", "declarative"].includes(manifest.tier)) fail("tier 必须为 js 或 declarative");
if (typeof manifest.sdkVersion !== "string" || !/^(\*|>=|~|\^)?\d+\.\d+\.\d+$/.test(manifest.sdkVersion)) fail("sdkVersion 区间不合法");
if (manifest.keywords !== undefined) {
  if (!Array.isArray(manifest.keywords) || manifest.keywords.length > 8 || manifest.keywords.some((k) => typeof k !== "string")) fail("keywords 必须 ≤8 个字符串");
}

// ── permissions ───────────────────────────────────────────────────────────
const BASE_PERMS = new Set([
  "storage", "ui:settings-section", "ui:add-menu", "ui:composer-status", "ui:panel-tab", "ui:status-bar",
  "ui:overlay", "ui:command", "ui:markdown", "ui:page", "ui:timeline-row", "ui:workspace-menu",
  "ui:session-menu", "ui:file-link-menu", "ui:sidebar-entry", "ui:center-tab", "ui:conversation-mode",
  "ui:worktree-badge", "mcp:tool", "agent", "theme", "i18n", "events", "network:none", "composer:draft",
  "host:session", "host:workspace", "host:workspace:remote", "host:worktree", "host:window", "host:models",
  "usage.read", "limits.read", "session.lifecycle.read", "runtime.events.read", "runtime.switch.observe",
  "prompt.contribute.internal", "workspace.metadata.read", "plugin.storage", "assets:bundle", "assets:directory",
]);
const NETWORK_SHAPE = /^network:[A-Za-z0-9.-]+(?::(\d{1,5}|\d{1,5}-\d{1,5}))?$/;
const EXEC_SHAPE = /^exec:[A-Za-z0-9._-]+$/;
if (!Array.isArray(manifest.permissions) || manifest.permissions.some((p) => typeof p !== "string")) {
  fail("permissions 必须为字符串数组");
} else {
  const seen = new Set();
  for (const perm of manifest.permissions) {
    if (seen.has(perm)) fail("permissions 重复：" + perm);
    seen.add(perm);
    if (BASE_PERMS.has(perm)) continue;
    if (NETWORK_SHAPE.test(perm) || EXEC_SHAPE.test(perm)) continue;
    fail("未知权限：" + perm);
  }
  if (manifest.permissions.includes("theme") && !/injectCss|setTokens/.test(read("src/main.js"))) {
    warn("声明了 theme 权限但源码未调用 ctx.theme.*");
  }
}

// ── 展示素材（docs/ 下，相对路径） ──────────────────────────────────────────
const IMAGE_EXT = /\.(png|jpe?g|webp|gif|svg|avif)$/i;
function checkAsset(rel, label) {
  if (typeof rel !== "string" || !rel) return fail(label + " 路径不合法");
  if (/^[a-z]+:\/\//i.test(rel)) return; // 允许绝对 https URL（本仓不使用）
  if (rel.startsWith("/") || rel.includes("\\") || rel.split("/").includes("..")) return fail(label + " 必须为仓库内相对路径且不能逃逸");
  if (!IMAGE_EXT.test(rel)) return fail(label + " 不是图片扩展名：" + rel);
  if (!exists(rel)) return fail(label + " 文件不存在：" + rel + "（运行前请先放好素材）");
}
if (manifest.icon) checkAsset(manifest.icon, "icon");
if (manifest.screenshots !== undefined) {
  if (!Array.isArray(manifest.screenshots)) fail("screenshots 必须为数组");
  else {
    if (manifest.screenshots.length > 5) fail("screenshots 最多 5 张");
    manifest.screenshots.forEach((s, i) => checkAsset(s, "screenshots[" + i + "]"));
  }
}

// ── 仓库必需文件 ──────────────────────────────────────────────────────────
for (const rel of ["README.md", "LICENSE", "src/main.js", "src/styles.css", "src/i18n.js", ".github/workflows/release.yml"]) {
  if (!exists(rel)) fail("缺少必需文件：" + rel);
}

// ── 黑名单与源码检查 ──────────────────────────────────────────────────────
const BANNED = [
  [/\beval\s*\(/, "eval("],
  [/\bnew\s+Function\b/, "new Function"],
  [/__TAURI_INTERNALS__/, "__TAURI_INTERNALS__"],
  [/__TAURI__/, "__TAURI__"],
  [/\blocalStorage\b/, "localStorage"],
  [/window\.__TAURI\b/, "window.__TAURI"],
];
function scanText(text, label) {
  for (const [re, name] of BANNED) if (re.test(text)) fail(label + " 命中黑名单：" + name);
}
const source = read("src/main.js");
scanText(source, "src/main.js");
scanText(read("src/i18n.js"), "src/i18n.js");

// i18n：资源注册 + 至少 en / zh-CN
if (!(manifest.permissions || []).includes("i18n")) fail("缺少 i18n 权限（UI 文本需走 ctx.i18n）");
if (!/ctx\.i18n\.addBundle\(\s*["']en["']/.test(source) || !/ctx\.i18n\.addBundle\(\s*["']zh-CN["']/.test(source)) {
  fail("src/main.js 需注册 en 与 zh-CN 的 ctx.i18n.addBundle");
}
if (!/ctx\.i18n\.addBundle/.test(source)) fail("未调用 ctx.i18n.addBundle");

// CSS 自包含
for (const rel of ["src/styles.css", "styles.css"]) {
  if (!exists(rel)) continue;
  const css = read(rel);
  if (/@import\b/i.test(css)) fail(rel + " 含 @import");
  if (/url\(\s*["']?https?:/i.test(css)) fail(rel + " 含远程 url(http…)");
}

// 构建产物（存在时）检查：体积 + 黑名单 + 单文件无裸 import
const LIMIT_WARN = 512 * 1024;
const LIMIT_HARD = 2 * 1024 * 1024;
if (exists("main.js")) {
  const built = read("main.js");
  const size = Buffer.byteLength(built, "utf8");
  if (size > LIMIT_HARD) fail("main.js 超过 2MB 硬上限：" + size);
  else if (size > LIMIT_WARN) warn("main.js 超过 512KB 警告阈值：" + size);
  scanText(built, "main.js");
  if (/^\s*import\s+[^(]/m.test(built)) fail("main.js 存在裸 import（构建应为单文件 ESM）");
  if (!exists("styles.css")) fail("已构建 main.js 但缺少 styles.css");
} else {
  warn("尚未构建 main.js（pnpm build 后可再次运行本校验）");
}

// ── 结果 ──────────────────────────────────────────────────────────────────
for (const w of warnings) console.warn("WARN  " + w);
if (errors.length) {
  for (const e of errors) console.error("ERROR " + e);
  console.error("\nvalidate failed: " + errors.length + " error(s)");
  process.exit(1);
}
console.log(
  "validate ok · id=" + manifest.id + " · name=" + manifest.name + " · version=" + manifest.version +
  " · permissions=" + (manifest.permissions || []).length + " · warnings=" + warnings.length
);
