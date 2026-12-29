// 带薪知乎 · CC GUI 插件（Tier-1，源码入口：Vite 构建为单文件 ESM main.js）
import "./styles.css";
import { EN_I18N } from "./i18n.js";
// 右下角悬浮窗刷知乎推荐：匿名可用；在设置页粘贴浏览器 Cookie 后为账号个性化推荐。

const RECOMMEND_ENDPOINT = "https://api.zhihu.com/topstory/recommend";
const RECOMMEND_FIRST_URL = RECOMMEND_ENDPOINT + "?limit=10";
const ME_URL = "https://api.zhihu.com/me";
const COMMENTS_URL_PREFIX = "https://api.zhihu.com/answers/";
const ARTICLE_COMMENTS_URL_PREFIX = "https://api.zhihu.com/articles/";
const CHILD_COMMENTS_URL_PREFIX = "https://api.zhihu.com/comments/";
const SEARCH_ENDPOINT = "https://api.zhihu.com/search_v3";
const SEARCH_PAGE_SIZE = 20;
const SEARCH_URL_PREFIX = SEARCH_ENDPOINT + "?";
const MEMBER_URL_PREFIX = "https://www.zhihu.com/api/v4/members/";
const MEMBER_INCLUDE =
  "include=name,headline,description,avatar_url,avatar_url_template,url_token,answer_count,articles_count,follower_count,voteup_count,is_org";
// 知乎图片 CDN 主机白名单：必须与 manifest.json / 市场索引中的 network:<host> 授权逐项一致；
// 所有远程图片都经 ctx.assets.remoteUrl 生成宿主受控地址，未授权主机跳过不加载。
const IMAGE_HOSTS = [
  "pic1.zhimg.com",
  "pic2.zhimg.com",
  "pic3.zhimg.com",
  "pic4.zhimg.com",
  "picx.zhimg.com",
  "pica.zhimg.com",
];
const ALLOWED_IMAGE_HOSTS = new Set(IMAGE_HOSTS);
const COMMENT_PAGE_SIZE = 20;
// 评论列表的 include 参数：让服务端把作者 / 回复对象 / 子评论数完整带回来（web v4 约定）
const COMMENT_INCLUDE =
  "data[*].author,reply_to_author,content,vote_count,likes_count,child_comments_count,reply_count,child_comments";
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const REQUEST_TIMEOUT_MS = 20000;
const FEED_CACHE_LIMIT = 30;
const FEED_CACHE_VERSION = 2; // 缓存结构变更（v2 增加文章发布/编辑时间）后旧缓存自动丢弃重拉
const READ_LIMIT = 200;
const LIST_LOAD_MORE_PX = 240;
const FONT_SIZES = [14, 15, 16, 17, 18];
const BALL_STYLE_DEFAULTS = {
  accent: "#60a5fa",
  ring: "normal", // off | slow | normal | fast
  glow: "medium", // off | low | medium | high
  shadow: "medium", // off | low | medium | high
  size: 34,
  opacity: 72, // 40–100 (%)
};
const BALL_SIZE_OPTIONS = [30, 34, 38, 44];
const BALL_RING_OPTIONS = ["off", "slow", "normal", "fast"];
const BALL_LEVEL_OPTIONS = ["off", "low", "medium", "high"];
// 面板顶栏图标（与文字/emoji 字形无关，统一用 currentColor 线性 SVG）
const UI_ICON_PATHS = {
  settings: [
    "M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z",
    "M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z",
  ],
  refresh: ["M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8", "M21 3v5h-5"],
  collapse: ["M5 12h14"],
  search: ["M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0z", "M21 21l-4.35-4.35"],
};
const BALL_ACCENT_PRESETS = [
  { label: "浅蓝", hex: "#60a5fa" },
  { label: "蓝", hex: "#3b82f6" },
  { label: "紫", hex: "#a78bfa" },
  { label: "粉", hex: "#f472b6" },
  { label: "青", hex: "#2dd4bf" },
  { label: "琥珀", hex: "#fbbf24" },
  { label: "灰", hex: "#94a3b8" },
];

// 知乎评论表情：placeholder → 静态图片地址（提取自知乎前端表情定义）
const ZHIHU_EMOJI = {
  "[感谢]": "https://pic1.zhimg.com/v2-694cac2ec9f3c63f774e723f77d8c840.png",
  "[哇]": "https://picx.zhimg.com/v2-6a766571a6d6d3a4d8d16f433e5b284c.png",
  "[打招呼]": "https://picx.zhimg.com/v2-95c560d0c9c0491f6ef404cc010878fc.png",
  "[握手]": "https://pic2.zhimg.com/v2-f5aa165e86b5c9ed3b7bee821da59365.png",
  "[放平心态]": "https://picx.zhimg.com/v2-43971c41eb303aae4bf1ea2b42411125.png",
  "[知乎益蜂]": "https://pica.zhimg.com/v2-11d9b8b6edaae71e992f95007c777446.png",
  "[百分百赞]": "https://picx.zhimg.com/v2-27521d5ba23dfc1ea58fd9ebb220e304.png",
  "[为爱发乎]": "https://pic1.zhimg.com/v2-609b1f168acfa22d59fa09d3cb0846ee.png",
  "[脑爆]": "https://pica.zhimg.com/v2-b6f53e9726998343e7713f564a422575.png",
  "[跪了]": "https://picx.zhimg.com/v2-5f98ae37d404af62333f0d94a278903c.png",
  "[暗中学习]": "https://pica.zhimg.com/v2-5dc88b4f8cbc58d7597e2134a384e392.png",
  "[匿了]": "https://pic1.zhimg.com/v2-c1e799b8357888525ec45793e8270306.png",
  "[谢邀]": "https://pic2.zhimg.com/v2-6fe2283baa639ae1d7c024487f1d68c7.png",
  "[赞同]": "https://pic2.zhimg.com/v2-419a1a3ed02b7cfadc20af558aabc897.png",
  "[蹲]": "https://pic4.zhimg.com/v2-66e5de3da039ac969d3b9d4dc5ef3536.png",
  "[爱]": "https://pic1.zhimg.com/v2-0942128ebfe78f000e84339fbb745611.png",
  "[耶]": "https://pic2.zhimg.com/v2-f3b3b8756af8b42bd3cb534cbfdbe741.png",
  "[惊喜]": "https://pic1.zhimg.com/v2-5c9b7521eb16507c9d2f747f3a32a813.png",
  "[思考]": "https://pic4.zhimg.com/v2-bffb2bf11422c5ef7d8949788114c2ab.png",
  "[酷]": "https://pic4.zhimg.com/v2-c96dd18b15beb196b2daba95d26d9b1c.png",
  "[丞相]": "https://picx.zhimg.com/v2-486e80773877135b29a25470a197b55d.png",
  "[大笑]": "https://pic1.zhimg.com/v2-3ac403672728e5e91f5b2d3c095e415a.png",
  "[微笑]": "https://pic1.zhimg.com/v2-3700cc07f14a49c6db94a82e989d4548.png",
  "[捂脸]": "https://pic1.zhimg.com/v2-b62e608e405aeb33cd52830218f561ea.png",
  "[捂嘴]": "https://pic4.zhimg.com/v2-0e26b4bbbd86a0b74543d7898fab9f6a.png",
  "[飙泪笑]": "https://pic4.zhimg.com/v2-3bb879be3497db9051c1953cdf98def6.png",
  "[害羞]": "https://pic4.zhimg.com/v2-52f8c87376792e927b6cf0896b726f06.png",
  "[可怜]": "https://pic1.zhimg.com/v2-aa15ce4a2bfe1ca54c8bb6cc3ea6627b.png",
  "[我吗]": "https://picx.zhimg.com/v2-f1390e8bd832c821e1b88da4d163f7f3.png",
  "[好奇]": "https://pic2.zhimg.com/v2-72b9696632f66e05faaca12f1f1e614b.png",
  "[流泪]": "https://pic4.zhimg.com/v2-dd613c7c81599bcc3085fc855c752950.png",
  "[大哭]": "https://pic1.zhimg.com/v2-41f74f3795489083630fa29fde6c1c4d.png",
  "[生气]": "https://pic4.zhimg.com/v2-6a976b21fd50b9535ab3e5b17c17adc7.png",
  "[惊讶]": "https://pic4.zhimg.com/v2-0d9811a7961c96d84ee6946692a37469.png",
  "[调皮]": "https://pic1.zhimg.com/v2-76c864a7fd5ddc110965657078812811.png",
  "[衰]": "https://pic1.zhimg.com/v2-d6d4d1689c2ce59e710aa40ab81c8f10.png",
  "[发呆]": "https://pic2.zhimg.com/v2-7f09d05d34f03eab99e820014c393070.png",
  "[机智]": "https://pic1.zhimg.com/v2-4e025a75f219cf79f6d1fda7726e297f.png",
  "[嘘]": "https://pic4.zhimg.com/v2-f80e1dc872d68d4f0b9ac76e8525d402.png",
  "[尴尬]": "https://pic3.zhimg.com/v2-b779f7eb3eac05cce39cc33e12774890.png",
  "[鼠了]": "https://pic1.zhimg.com/v2-a33882dedf8a9ce493b9fc430bc011a0.png",
  "[小情绪]": "https://pic1.zhimg.com/v2-c65aaaa25730c59f5097aca04e606d88.png",
  "[为难]": "https://pic1.zhimg.com/v2-132ab52908934f6c3cd9166e51b99f47.png",
  "[吃瓜]": "https://pic4.zhimg.com/v2-74ecc4b114fce67b6b42b7f602c3b1d6.png",
  "[语塞]": "https://pic2.zhimg.com/v2-58e3ec448b58054fde642914ebb850f9.png",
  "[看看你]": "https://pic3.zhimg.com/v2-4e4870fc6e57bb76e7e5924375cb20b6.png",
  "[撇嘴]": "https://pic2.zhimg.com/v2-1043b00a7b5776e2e6e1b0af2ab7445d.png",
  "[魔性笑]": "https://pic2.zhimg.com/v2-e6270881e74c90fc01994e8cd072bd3a.png",
  "[潜水]": "https://pic1.zhimg.com/v2-99bb6a605b136b95e442f5b69efa2ccc.png",
  "[口罩]": "https://pic4.zhimg.com/v2-6551348276afd1eaf836551b93a94636.png",
  "[开心]": "https://pic2.zhimg.com/v2-c99cdc3629ff004f83ff44a952e5b716.png",
  "[滑稽]": "https://pic4.zhimg.com/v2-8a8f1403a93ddd0a458bed730bebe19b.png",
  "[笑哭]": "https://pic4.zhimg.com/v2-ca0015e8ed8462cfce839fba518df585.png",
  "[白眼]": "https://pic2.zhimg.com/v2-d4f78d92922632516769d3f2ce055324.png",
  "[红心]": "https://pic2.zhimg.com/v2-9ab384e3947547851cb45765e6fc1ea8.png",
  "[柠檬]": "https://pic4.zhimg.com/v2-a8f46a21217d58d2b4cdabc4568fde15.png",
  "[拜托]": "https://pic2.zhimg.com/v2-3e36d546a9454c8964fbc218f0db1ff8.png",
  "[赞]": "https://pic1.zhimg.com/v2-c71427010ca7866f9b08c37ec20672e0.png",
  "[发火]": "https://pic1.zhimg.com/v2-d5c0ed511a09bf5ceb633387178e0d30.png",
  "[不抬杠]": "https://pic4.zhimg.com/v2-395d272d5635143119b1dbc0b51e05e4.png",
  "[种草]": "https://pic2.zhimg.com/v2-cb191a92f1296e33308b2aa16f61bfb9.png",
  "[抱抱]": "https://pic2.zhimg.com/v2-b2e3fa9e0b6f431bd18d4a9d5d3c6596.png",
  "[doge]": "https://pic4.zhimg.com/v2-501ff2e1fb7cf3f9326ec5348dc8d84f.png",
  "[666]": "https://pic3.zhimg.com/v2-35808905e85664eda2125a334fc7dff8.png",
  "[闭嘴]": "https://pic1.zhimg.com/v2-1b6c8a81fe19f2ceda77241733aadf8b.png",
  "[吃瓜中]": "https://pic1.zhimg.com/v2-36ee7432e619319d858b202015a80d3f.png",
  "[打脸]": "https://pic4.zhimg.com/v2-bb0c68fefe47605ebc91c55b7f0a167d.png",
  "[哈士奇]": "https://pic1.zhimg.com/v2-ffb16dd9ff04470d4efc37130ec82542.png",
  "[加油]": "https://pic1.zhimg.com/v2-13d3fcb823a2d323704cd74e48260627.png",
  "[纠结]": "https://pic1.zhimg.com/v2-57502a494dceb07009c68de3f98f7c73.png",
  "[哭]": "https://pic2.zhimg.com/v2-5507bf46889ec156eb781f60859ae415.png",
  "[流口水]": "https://pic2.zhimg.com/v2-43496a438dbde374d53c3e09dafde6c8.png",
  "[社会人]": "https://pic2.zhimg.com/v2-43496a438dbde374d53c3e09dafde6c8.png",
  "[生气了]": "https://pic2.zhimg.com/v2-76230e3ed1edcc8d3cb7047a5b78ba0e.png",
  "[思考中]": "https://pic1.zhimg.com/v2-9de57d1821502441814913e963f502c7.png",
  "[酸了]": "https://pic1.zhimg.com/v2-d53a13cbc6dac54eb406b47652fc66b8.png",
  "[偷看]": "https://pic1.zhimg.com/v2-a31cd513ddc2b487587805d17629d570.png",
  "[头秃]": "https://pic2.zhimg.com/v2-0e52bbdc84106d8a64edd043b53e8775.png",
  "[吐血]": "https://pic1.zhimg.com/v2-e9df774ecb65c03f359eadff6872ce02.png",
  "[旺柴]": "https://pic4.zhimg.com/v2-56873671e39c80904f745a895d93d0b8.png",
  "[学到了]": "https://pic4.zhimg.com/v2-0b0cabfad4695a46347ea494034b2c9c.png",
  "[疑问]": "https://pic4.zhimg.com/v2-57d961f9da6b0601c0f48686cbc848aa.png",
  "[晕]": "https://pic4.zhimg.com/v2-34af8e9abc783c171bb47496a7773e89.png",
  "[裂开]": "https://pic1.zhimg.com/v2-5533319c4f5740bd45897429c1ad3553.png",
};
const EDGE_GAP = 12;
const PANEL_WIDTH = 380;
const PANEL_HEIGHT = 560;
const PANEL_MIN_WIDTH = 320;
const PANEL_MAX_WIDTH = 720;
const PANEL_MIN_HEIGHT = 360;
const PANEL_GAP = 10;
const DRAG_THRESHOLD_PX = 4;
const DOCK_PEEK_PX = 14; // 半隐时露在屏幕内的宽度
const DOCK_TRIGGER_PX = 8; // 松手时距左右边缘多少像素内触发靠边收缩
const DOCK_BAR_WIDTH_PX = 6; // 全收（边缘竖条）的宽度
const DOCK_BAR_HEIGHT_PX = 30; // 全收（边缘竖条）的高度
const DEFAULT_SETTINGS = {
  fontSize: 15,
  stealthTitle: "工作笔记",
  filterAds: true,
  ball: { rx: 1, ry: 1, dock: null, dockMode: "half" },
  panel: null,
  ballStyle: Object.assign({}, BALL_STYLE_DEFAULTS),
};

// ── 纯函数 ──────────────────────────────────────────────────────────────────

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function normalizeDockMode(value) {
  return value === "none" || value === "bar" ? value : "half";
}

function clampUnit(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? clamp(n, 0, 1) : fallback;
}

function normalizePanelRect(raw) {
  if (!raw || typeof raw !== "object") return null;
  const x = Number(raw.x);
  const y = Number(raw.y);
  const w = Number(raw.w);
  const h = Number(raw.h);
  if (![x, y, w, h].every(Number.isFinite)) return null;
  return { x: Math.round(x), y: Math.round(y), w: Math.max(0, Math.round(w)), h: Math.max(0, Math.round(h)) };
}

function normalizeAccent(raw) {
  let value = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  if (/^#[0-9a-f]{3}$/.test(value)) {
    value = "#" + value[1] + value[1] + value[2] + value[2] + value[3] + value[3];
  }
  return /^#[0-9a-f]{6}$/.test(value) ? value : BALL_STYLE_DEFAULTS.accent;
}

function hexToRgbTriplet(hex) {
  const h = normalizeAccent(hex).slice(1);
  return (
    parseInt(h.slice(0, 2), 16) +
    ", " +
    parseInt(h.slice(2, 4), 16) +
    ", " +
    parseInt(h.slice(4, 6), 16)
  );
}

function normalizeBallStyle(raw) {
  const src = raw && typeof raw === "object" ? raw : {};
  const size = Number(src.size);
  const opacity = Number(src.opacity);
  return {
    accent: normalizeAccent(src.accent),
    ring: BALL_RING_OPTIONS.includes(src.ring) ? src.ring : BALL_STYLE_DEFAULTS.ring,
    glow: BALL_LEVEL_OPTIONS.includes(src.glow) ? src.glow : BALL_STYLE_DEFAULTS.glow,
    shadow: BALL_LEVEL_OPTIONS.includes(src.shadow) ? src.shadow : BALL_STYLE_DEFAULTS.shadow,
    size: BALL_SIZE_OPTIONS.includes(size) ? size : BALL_STYLE_DEFAULTS.size,
    opacity: Number.isFinite(opacity)
      ? Math.max(40, Math.min(100, Math.round(opacity)))
      : BALL_STYLE_DEFAULTS.opacity,
  };
}

function normalizeSettings(raw) {
  const src = raw && typeof raw === "object" ? raw : {};
  const srcBall = src.ball && typeof src.ball === "object" ? src.ball : {};
  const size = Number(src.fontSize);
  return {
    fontSize: FONT_SIZES.includes(size) ? size : DEFAULT_SETTINGS.fontSize,
    stealthTitle:
      typeof src.stealthTitle === "string" && src.stealthTitle.trim()
        ? src.stealthTitle.trim()
        : DEFAULT_SETTINGS.stealthTitle,
    filterAds: src.filterAds !== false,
    ball: {
      rx: clampUnit(srcBall.rx, DEFAULT_SETTINGS.ball.rx),
      ry: clampUnit(srcBall.ry, DEFAULT_SETTINGS.ball.ry),
      dock: srcBall.dock === "left" || srcBall.dock === "right" ? srcBall.dock : null,
      dockMode: normalizeDockMode(srcBall.dockMode),
    },
    panel: normalizePanelRect(src.panel),
    ballStyle: normalizeBallStyle(src.ballStyle),
  };
}

function resolveBallSize(size) {
  const n = Number(size);
  return BALL_SIZE_OPTIONS.includes(n) ? n : BALL_STYLE_DEFAULTS.size;
}

// 悬浮球位置：按视口可用范围的比例 (rx, ry) 落到像素，窗口缩放时自动跟随
function ballPx(ball, vp, size) {
  const s = resolveBallSize(size);
  const rx = clampUnit(ball && ball.rx, DEFAULT_SETTINGS.ball.rx);
  const ry = clampUnit(ball && ball.ry, DEFAULT_SETTINGS.ball.ry);
  const spanX = Math.max(0, vp.w - s - 2 * EDGE_GAP);
  const spanY = Math.max(0, vp.h - s - 2 * EDGE_GAP);
  return {
    x: Math.round(EDGE_GAP + rx * spanX),
    y: Math.round(EDGE_GAP + ry * spanY),
  };
}

// 面板跟随球的位置：水平居中于球并夹在视口内，球在下半屏时向上展开、否则向下展开
function panelPx(ball, vp, size) {
  const s = resolveBallSize(size);
  const panelW = Math.max(0, Math.min(PANEL_WIDTH, vp.w - 2 * EDGE_GAP));
  const panelH = Math.max(0, Math.min(PANEL_HEIGHT, vp.h - 2 * EDGE_GAP));
  const bp = ballPx(ball, vp, s);
  const centerX = bp.x + s / 2;
  const centerY = bp.y + s / 2;
  const left = clamp(
    Math.round(centerX - panelW / 2),
    EDGE_GAP,
    Math.max(EDGE_GAP, vp.w - panelW - EDGE_GAP)
  );
  const preferredTop =
    centerY >= vp.h / 2 ? bp.y - PANEL_GAP - panelH : bp.y + s + PANEL_GAP;
  const top = clamp(
    Math.round(preferredTop),
    EDGE_GAP,
    Math.max(EDGE_GAP, vp.h - panelH - EDGE_GAP)
  );
  return { left: left, top: top };
}

function panelLimits(vp) {
  const availW = Math.max(0, vp.w - 2 * EDGE_GAP);
  const availH = Math.max(0, vp.h - 2 * EDGE_GAP);
  const maxW = Math.min(PANEL_MAX_WIDTH, availW);
  return {
    minW: Math.min(PANEL_MIN_WIDTH, maxW),
    maxW: maxW,
    minH: Math.min(PANEL_MIN_HEIGHT, availH),
    maxH: availH,
  };
}

// 面板最终矩形：用户拖过/缩放过（settings.panel）就沿用并夹进视口，否则跟随球的位置锚定
function resolvePanel(panel, ball, vp, size) {
  const limits = panelLimits(vp);
  if (panel) {
    const width = clamp(panel.w, limits.minW, limits.maxW);
    const height = clamp(panel.h, limits.minH, limits.maxH);
    return {
      left: Math.round(clamp(panel.x, EDGE_GAP, Math.max(EDGE_GAP, vp.w - width - EDGE_GAP))),
      top: Math.round(clamp(panel.y, EDGE_GAP, Math.max(EDGE_GAP, vp.h - height - EDGE_GAP))),
      width: Math.round(width),
      height: Math.round(height),
    };
  }
  const anchor = panelPx(ball, vp, size);
  return {
    left: anchor.left,
    top: anchor.top,
    width: Math.round(Math.min(PANEL_WIDTH, limits.maxW)),
    height: Math.round(Math.min(PANEL_HEIGHT, limits.maxH)),
  };
}

function isAllowedFeedUrl(url) {
  return typeof url === "string" && url.indexOf(RECOMMEND_ENDPOINT + "?") === 0;
}

function buildSearchUrl(query, offset) {
  return (
    SEARCH_ENDPOINT +
    "?t=general&q=" +
    encodeURIComponent(query) +
    "&correction=1&limit=" +
    SEARCH_PAGE_SIZE +
    "&offset=" +
    offset +
    "&lc_idx=" +
    offset +
    "&show_all_topics=0"
  );
}

function isAllowedSearchUrl(url) {
  return typeof url === "string" && url.indexOf(SEARCH_URL_PREFIX) === 0;
}

let COUNT_LOCALE = "zh";

function formatCount(n) {
  const v = Number(n) || 0;
  if (COUNT_LOCALE === "en") {
    if (v >= 1000000) return String(Math.round((v / 1000000) * 10) / 10).replace(/\.0$/, "") + "M";
    if (v >= 1000) return String(Math.round((v / 1000) * 10) / 10).replace(/\.0$/, "") + "K";
    return String(v);
  }
  if (v >= 10000) {
    const w = v / 10000;
    return (w >= 10 ? Math.round(w) : Math.round(w * 10) / 10) + " 万";
  }
  return String(v);
}

function pickThumb(target) {
  const candidates = [];
  if (typeof target.thumbnail === "string") candidates.push(target.thumbnail);
  if (Array.isArray(target.thumbnails)) {
    for (const t of target.thumbnails) {
      if (typeof t === "string") candidates.push(t);
      else if (t && typeof t.url === "string") candidates.push(t.url);
    }
  }
  for (const url of candidates) {
    if (isZhimgHttpsUrl(url)) return url;
  }
  return "";
}

function pickUnixSeconds(obj, keys) {
  if (!obj || typeof obj !== "object") return 0;
  for (const key of keys) {
    const raw = obj[key];
    if (raw == null || raw === "") continue;
    const n = Number(raw);
    if (Number.isFinite(n) && n > 0) return n > 1e12 ? Math.floor(n / 1000) : Math.floor(n);
  }
  return 0;
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

function formatDate(seconds) {
  const n = Number(seconds);
  if (!Number.isFinite(n) || n <= 0) return "";
  const d = new Date(n * 1000);
  if (Number.isNaN(d.getTime())) return "";
  return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
}

function formatDateTime(seconds) {
  const n = Number(seconds);
  if (!Number.isFinite(n) || n <= 0) return "";
  const d = new Date(n * 1000);
  if (Number.isNaN(d.getTime())) return "";
  return formatDate(n) + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes());
}

function parseItem(raw, options) {
  if (!raw || raw.type !== "feed") return null;
  // 推荐流里的推广卡片（知+ 广告）顶层带 promotion_extra 字段；默认过滤，可在设置里关闭
  if (!options || options.filterAds !== false) {
    const promo = raw.promotion_extra;
    if (promo != null && (typeof promo !== "string" || promo.trim() !== "")) return null;
  }
  const target = raw.target;
  if (!target || typeof target !== "object") return null;
  if (typeof target.content !== "string" || !target.content.trim()) return null;
  const id = target.id != null ? String(target.id) : "";
  if (!id) return null;
  const question = target.question && typeof target.question === "object" ? target.question : {};
  const author = target.author && typeof target.author === "object" ? target.author : {};
  const title = String(question.title || target.title || "").trim();
  return {
    id: id,
    kind: target.type === "article" ? "article" : "answer",
    questionTitle: title || "（无标题）",
    author: String(author.name || "").trim() || "匿名用户",
    headline: String(author.headline || "").trim(),
    voteup: Number(target.voteup_count) || 0,
    comment: Number(target.comment_count) || 0,
    excerpt: String(target.excerpt || "").replace(/\s+/g, " ").trim(),
    thumbnail: pickThumb(target),
    contentHtml: target.content,
    // 回答用 created_time/updated_time，文章/想法用 created/updated
    createdAt: pickUnixSeconds(target, ["created_time", "created", "create_time", "published_time", "publish_time"]),
    updatedAt: pickUnixSeconds(target, ["updated_time", "updated", "edit_time", "edited_time"]),
  };
}

function stripHighlightText(value) {
  if (typeof value !== "string") return "";
  return value
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function rawSearchList(json) {
  if (!json || typeof json !== "object") return [];
  if (Array.isArray(json.data)) return json.data;
  if (Array.isArray(json.dataV1)) return json.dataV1;
  if (Array.isArray(json.items)) return json.items;
  return [];
}

function hasPromoMarker(raw) {
  if (!raw || typeof raw !== "object") return false;
  const promo = raw.promotion_extra;
  return promo != null && (typeof promo !== "string" || promo.trim() !== "");
}

function parseSearchItem(raw, options) {
  if (!raw || typeof raw !== "object") return null;
  if (!options || options.filterAds !== false) {
    if (hasPromoMarker(raw)) return null;
  }
  const rawType = String(raw.type || "").toLowerCase();
  if (rawType === "ad" || rawType === "ads" || rawType === "advert" || raw.is_ad === true) return null;
  const obj =
    raw.object && typeof raw.object === "object"
      ? raw.object
      : raw.target && typeof raw.target === "object"
        ? raw.target
        : raw.highlight && typeof raw.highlight === "object" && raw.highlight.object && typeof raw.highlight.object === "object"
          ? raw.highlight.object
          : null;
  if (!obj) return null;
  if (!options || options.filterAds !== false) {
    if (hasPromoMarker(obj)) return null;
  }
  const objType = String(obj.type || "").toLowerCase();
  const kind = objType === "article" ? "article" : objType === "answer" ? "answer" : "";
  if (!kind) return null;
  const content = typeof obj.content === "string" ? obj.content : "";
  if (!content.trim()) return null;
  const id = obj.id != null ? String(obj.id) : "";
  if (!id) return null;
  const highlight = raw.highlight && typeof raw.highlight === "object" ? raw.highlight : {};
  const rawAuthor = obj.author && typeof obj.author === "object" ? obj.author : {};
  const author = rawAuthor.member && typeof rawAuthor.member === "object" ? rawAuthor.member : rawAuthor;
  const question = obj.question && typeof obj.question === "object" ? obj.question : {};
  const title =
    stripHighlightText(highlight.title) ||
    String(question.title || obj.title || "").trim() ||
    "（无标题）";
  const excerpt =
    stripHighlightText(highlight.description) ||
    String(obj.excerpt || "").replace(/\s+/g, " ").trim();
  return {
    id: id,
    kind: kind,
    questionTitle: title,
    author: String(author.name || "").trim() || "匿名用户",
    headline: String(author.headline || "").trim(),
    voteup: Number(obj.voteup_count) || 0,
    comment: Number(obj.comment_count) || 0,
    excerpt: excerpt,
    thumbnail: pickThumb(obj),
    contentHtml: content,
    createdAt: pickUnixSeconds(obj, ["created_time", "created", "create_time", "published_time", "publish_time"]),
    updatedAt: pickUnixSeconds(obj, ["updated_time", "updated", "edit_time", "edited_time"]),
  };
}

function extractSearchItems(json, options) {
  const list = rawSearchList(json);
  const out = [];
  const seen = new Set();
  for (const raw of list) {
    const item = parseSearchItem(raw, options);
    if (item && !seen.has(item.id)) {
      seen.add(item.id);
      out.push(item);
    }
  }
  return out;
}

function extractSearchNextUrl(json, query, offset, rawCount) {
  const paging = json && json.paging;
  if (paging) {
    if (paging.is_end === true) return null;
    if (typeof paging.next === "string" && isAllowedSearchUrl(paging.next)) return paging.next;
  }
  if (!rawCount || rawCount <= 0) return null;
  // 服务端没给可用 next 时按 offset 兜底翻页；返回空页或没有新结果时由调用方停止
  return buildSearchUrl(query, offset + rawCount);
}

function extractItems(json, options) {
  const list =
    json && Array.isArray(json.dataV1)
      ? json.dataV1
      : json && Array.isArray(json.data)
        ? json.data
        : [];
  const out = [];
  const seen = new Set();
  for (const raw of list) {
    const item = parseItem(raw, options);
    if (item && !seen.has(item.id)) {
      seen.add(item.id);
      out.push(item);
    }
  }
  return out;
}

function extractNextUrl(json) {
  const paging = json && json.paging;
  if (!paging || paging.is_end === true) return null;
  return isAllowedFeedUrl(paging.next) ? paging.next : null;
}

function rawCommentList(json) {
  if (!json || typeof json !== "object") return [];
  if (Array.isArray(json.data)) return json.data;
  if (Array.isArray(json.dataV1)) return json.dataV1;
  if (Array.isArray(json.comments)) return json.comments;
  return [];
}

// 知乎 v4 关系对象常把用户包在 { role, member: {...} } 里（如评论 author / reply_to_author），
// 也有直接是用户对象的形态：统一取出真正的用户成员对象。
function unwrapMember(raw) {
  if (!raw || typeof raw !== "object") return {};
  if (raw.member && typeof raw.member === "object") return raw.member;
  return raw;
}

// 仅放行已声明授权的 https 知乎图片 CDN 主机；返回规范化后的 URL，非法/未授权返回空串。
function normalizeImageUrl(value) {
  if (typeof value !== "string") return "";
  const raw = value.trim();
  if (!raw) return "";
  let parsed;
  try {
    parsed = new URL(raw);
  } catch (e) {
    return "";
  }
  if (parsed.protocol !== "https:" || parsed.username || parsed.password || parsed.port) return "";
  if (!ALLOWED_IMAGE_HOSTS.has(parsed.hostname.toLowerCase())) return "";
  return parsed.href;
}

// 兼容既有调用：仅判断是否属于已授权的 zhimg 图片主机
function isZhimgHttpsUrl(value) {
  return !!normalizeImageUrl(value);
}

// 知乎头像链接规整：替换 {size} 占位与 _xs/_s/_m/_l/_xl/_is 尺寸后缀，仅放行 zhimg.com 的 https 地址
function avatarVariant(raw, size) {
  if (typeof raw !== "string" || !raw.trim()) return "";
  let url = raw.trim();
  if (url.indexOf("{size}") !== -1) url = url.split("{size}").join(size);
  url = url.replace(/_(xl|is|l|m|s|xs)\.(jpg|jpeg|png|webp)(\?|$)/i, "_" + size + ".$2$3");
  return isZhimgHttpsUrl(url) ? url : "";
}

// 评论正文是纯文本（图片以 `[图片]` 占位、表情是 `[吃瓜]` 这类 token）；
// 图片附件地址可能挂在评论对象的其它字段下（pics / images / ...），统一从非用户字段里收集 zhimg 图片链接。
function collectCommentImages(raw) {
  const urls = [];
  const seen = new Set();
  // 顶层排除用户/正文/评论自身链接；嵌套层只排除用户对象与头像字段（附件对象里的 url/key 要保留）
  const skipTop = new Set([
    "author",
    "reply_to_author",
    "reply_to_member",
    "user",
    "content",
    "content_text",
    "text",
    "url",
    "attached_info",
    "address_text",
  ]);
  const skipNested = new Set([
    "author",
    "reply_to_author",
    "reply_to_member",
    "user",
    "member",
    "avatar_url",
    "avatar_url_template",
  ]);
  const walk = (value, depth) => {
    if (urls.length >= 9 || depth > 5 || value == null) return;
    if (typeof value === "string") {
      if (isZhimgHttpsUrl(value) && !seen.has(value)) {
        seen.add(value);
        urls.push(value);
      }
      return;
    }
    if (Array.isArray(value)) {
      for (const item of value.slice(0, 9)) walk(item, depth + 1);
      return;
    }
    if (typeof value === "object") {
      for (const key of Object.keys(value)) {
        if (skipNested.has(key)) continue;
        walk(value[key], depth + 1);
      }
    }
  };
  for (const key of Object.keys(raw)) {
    if (skipTop.has(key)) continue;
    walk(raw[key], 0);
  }
  return urls;
}

function parseComment(raw, index) {
  if (!raw || typeof raw !== "object") return null;
  const rawAuthor =
    raw.author && typeof raw.author === "object"
      ? raw.author
      : raw.user && typeof raw.user === "object"
        ? raw.user
        : {};
  const author = unwrapMember(rawAuthor);
  const content =
    typeof raw.content === "string" && raw.content.trim()
      ? raw.content
      : typeof raw.content_text === "string"
        ? raw.content_text
        : typeof raw.text === "string"
          ? raw.text
          : "";
  if (!content.trim()) return null;
  const rawReplyTo =
    raw.reply_to_author && typeof raw.reply_to_author === "object"
      ? raw.reply_to_author
      : raw.reply_to_member && typeof raw.reply_to_member === "object"
        ? raw.reply_to_member
        : null;
  const replyTo = rawReplyTo ? unwrapMember(rawReplyTo) : null;
  const likes =
    raw.likes_count != null ? raw.likes_count : raw.vote_count != null ? raw.vote_count : raw.like_count;
  const authorAvatarRaw =
    typeof author.avatar_url === "string"
      ? author.avatar_url
      : typeof author.avatar_url_template === "string"
        ? author.avatar_url_template
        : typeof rawAuthor.avatar_url === "string"
          ? rawAuthor.avatar_url
          : typeof rawAuthor.avatar_url_template === "string"
            ? rawAuthor.avatar_url_template
            : typeof author.avatarUrl === "string"
              ? author.avatarUrl
              : "";
  const authorToken = String(author.url_token || rawAuthor.url_token || author.urlToken || "").trim();
  const authorHeadline = String(
    author.headline || author.headline_render || rawAuthor.headline || rawAuthor.headline_render || ""
  ).trim();
  let replyCount = 0;
  let replyCountKnown = false;
  for (const key of Object.keys(raw)) {
    if (
      /^(child_?comments?|comments?|repl(y|ies)|sub_?comments?|children)(_?(count|total|num|number|size))$/i.test(
        key
      )
    ) {
      const n = Number(raw[key]);
      if (Number.isFinite(n)) {
        replyCountKnown = true;
        replyCount = Math.max(replyCount, n);
      }
    }
  }
  // 内嵌 child_comments 预览数组：即使没有计数字段，也能判断「有没有回复」
  const hasPreview = Array.isArray(raw.child_comments);
  const previewCount = hasPreview ? raw.child_comments.length : 0;
  if (!replyCountKnown && hasPreview) replyCount = previewCount;
  const replyKnown = replyCountKnown || hasPreview;
  const images = collectCommentImages(raw);
  return {
    id: raw.id != null ? String(raw.id) : "raw-" + index,
    author: String(author.name || "").trim() || "匿名用户",
    contentHtml: images.length > 0 ? content.replace(/\[图片\]/g, "") : content,
    images: images,
    likes: Number(likes) || 0,
    replyTo: replyTo
      ? String(replyTo.name || (rawReplyTo && rawReplyTo.name) || "").trim()
      : "",
    authorAvatar: avatarVariant(authorAvatarRaw, "s"),
    authorAvatarLarge: avatarVariant(authorAvatarRaw, "l"),
    authorHeadline: authorHeadline,
    authorToken: authorToken,
    replyCount: replyCount,
    replyKnown: replyKnown,
    replyExact: replyCountKnown,
  };
}

function parseMember(json) {
  if (!json || typeof json !== "object") return null;
  const name = String(json.name || "").trim();
  if (!name) return null;
  const avatarRaw =
    typeof json.avatar_url === "string"
      ? json.avatar_url
      : typeof json.avatar_url_template === "string"
        ? json.avatar_url_template
        : "";
  return {
    name: name,
    headline: String(json.headline || json.headline_render || "").trim(),
    description: String(json.description || "").trim(),
    avatar: avatarVariant(avatarRaw, "l"),
    urlToken: String(json.url_token || "").trim(),
    isOrg: !!json.is_org,
    voteup: Number(json.voteup_count) || 0,
    answers: Number(json.answer_count) || 0,
    articles: Number(json.articles_count) || 0,
    followers: Number(json.follower_count) || 0,
  };
}

function extractComments(json) {
  const out = [];
  rawCommentList(json).forEach((raw, index) => {
    const comment = parseComment(raw, index);
    if (comment) out.push(comment);
  });
  return out;
}

function commentsEnded(json) {
  const paging = json && json.paging;
  if (paging && paging.is_end === true) return true;
  return rawCommentList(json).length < COMMENT_PAGE_SIZE;
}

function toCachedItem(x) {
  if (!x || typeof x !== "object") return null;
  const id = typeof x.id === "string" ? x.id : "";
  const contentHtml = typeof x.contentHtml === "string" ? x.contentHtml : "";
  if (!id || !contentHtml) return null;
  return {
    id: id,
    kind: x.kind === "article" ? "article" : "answer",
    questionTitle:
      typeof x.questionTitle === "string" && x.questionTitle ? x.questionTitle : "（无标题）",
    author: typeof x.author === "string" && x.author ? x.author : "匿名用户",
    headline: typeof x.headline === "string" ? x.headline : "",
    voteup: Number(x.voteup) || 0,
    comment: Number(x.comment) || 0,
    excerpt: typeof x.excerpt === "string" ? x.excerpt : "",
    thumbnail: typeof x.thumbnail === "string" && isZhimgHttpsUrl(x.thumbnail) ? x.thumbnail : "",
    contentHtml: contentHtml,
    createdAt: Number(x.createdAt) > 0 ? Number(x.createdAt) : 0,
    updatedAt: Number(x.updatedAt) > 0 ? Number(x.updatedAt) : 0,
  };
}

// ── 正文 HTML 清洗（白名单 + 去属性 + <a> 降级为纯文本） ────────────────────

const ALLOWED_TAGS = new Set([
  "P", "DIV", "SPAN", "BR", "HR", "STRONG", "B", "EM", "I", "U", "S", "DEL", "INS", "MARK",
  "BLOCKQUOTE", "H1", "H2", "H3", "H4", "UL", "OL", "LI",
  "PRE", "CODE", "KBD", "SAMP",
  "FIGURE", "FIGCAPTION", "IMG", "TABLE", "THEAD", "TBODY", "TR", "TD", "TH", "SUP", "SUB",
]);

const DROP_TAGS = new Set([
  "SCRIPT", "STYLE", "IFRAME", "FRAME", "FRAMESET", "FORM", "INPUT", "BUTTON", "SELECT",
  "TEXTAREA", "VIDEO", "AUDIO", "SVG", "MATH", "OBJECT", "EMBED", "LINK", "META", "BASE",
  "NOSCRIPT", "TEMPLATE", "CANVAS", "DIALOG",
]);

function sanitizeArticleHtml(html, options) {
  if (typeof html !== "string" || !html) return "";
  if (typeof DOMParser === "undefined") return "";
  let doc;
  try {
    doc = new DOMParser().parseFromString(html, "text/html");
  } catch (e) {
    return "";
  }
  if (!doc || !doc.body) return "";

  const clean = (node) => {
    const children = Array.from(node.childNodes);
    for (const child of children) {
      if (child.nodeType === 3) continue; // 文本节点
      if (child.nodeType !== 1) {
        if (child.parentNode) child.parentNode.removeChild(child);
        continue;
      }
      const tag = String(child.tagName || "").toUpperCase();
      if (DROP_TAGS.has(tag)) {
        if (child.parentNode) child.parentNode.removeChild(child);
        continue;
      }
      if (tag === "A") {
        const href = (child.getAttribute("href") || "").trim();
        const originalHref = options && options.imageLinks ? normalizeImageUrl(href) : "";
        if (originalHref) {
          // 评论里「查看图片」实际是指向 zhimg 图片的链接：直接换成可点击放大的图片
          const proxiedHref =
            typeof options.resolveImage === "function" ? options.resolveImage(originalHref) : "";
          if (proxiedHref) {
            const linkText = (child.textContent || "").trim();
            const img = doc.createElement("img");
            img.setAttribute("class", "zm-comment-inline-image");
            img.setAttribute("src", proxiedHref);
            img.setAttribute("data-zm-src", originalHref);
            img.setAttribute("alt", linkText && linkText !== "查看图片" ? linkText : (options.imageAlt || "评论图片"));
            img.setAttribute("loading", "lazy");
            img.setAttribute("referrerpolicy", "no-referrer");
            if (child.parentNode) child.parentNode.replaceChild(img, child);
            continue;
          }
        }
        const span = doc.createElement("span");
        while (child.firstChild) span.appendChild(child.firstChild);
        if (child.parentNode) child.parentNode.replaceChild(span, child);
        clean(span);
        continue;
      }
      if (tag === "IMG") {
        // 知乎部分图片使用懒加载字段，真实地址可能在 data-original / data-actualsrc / data-src
        const original =
          [
            child.getAttribute("data-original"),
            child.getAttribute("data-actualsrc"),
            child.getAttribute("data-src"),
            child.getAttribute("src"),
          ]
            .map((value) => normalizeImageUrl(value))
            .find(Boolean) || "";
        const proxied =
          original && typeof options.resolveImage === "function"
            ? options.resolveImage(original)
            : "";
        const alt = child.getAttribute("alt") || "";
        for (const attr of Array.from(child.attributes)) child.removeAttribute(attr.name);
        if (!original || !proxied) {
          if (child.parentNode) child.parentNode.removeChild(child);
          continue;
        }
        child.setAttribute("src", proxied);
        child.setAttribute("data-zm-src", original);
        if (alt) child.setAttribute("alt", alt);
        child.setAttribute("loading", "lazy");
        child.setAttribute("referrerpolicy", "no-referrer");
        continue;
      }
      for (const attr of Array.from(child.attributes)) child.removeAttribute(attr.name);
      if (!ALLOWED_TAGS.has(tag)) {
        clean(child);
        const parent = child.parentNode;
        if (parent) {
          while (child.firstChild) parent.insertBefore(child.firstChild, child);
          parent.removeChild(child);
        }
        continue;
      }
      clean(child);
    }
  };

  clean(doc.body);
  return doc.body.innerHTML;
}

// 把评论正文里的 [吃瓜] 等表情 token 换成知乎表情图片（只处理文本节点，图片地址来自内置 ZHIHU_EMOJI）；
// 表情图片同样必须经 resolveImage 生成受控代理地址，未授权/代理不可用时保留原文 token，不直连外部 URL。
function injectEmojiIntoHtml(html, options) {
  if (typeof DOMParser === "undefined" || typeof html !== "string" || !html) return html;
  let doc;
  try {
    doc = new DOMParser().parseFromString(html, "text/html");
  } catch (e) {
    return html;
  }
  if (!doc || !doc.body) return html;
  const tokenRe = /\[[^\[\]]{1,8}\]/g;
  const walk = (node) => {
    const children = Array.from(node.childNodes);
    for (const child of children) {
      if (child.nodeType === 3) {
        const text = child.nodeValue || "";
        tokenRe.lastIndex = 0;
        if (!tokenRe.test(text)) continue;
        let lastIndex = 0;
        let changed = false;
        let m;
        const frag = doc.createDocumentFragment();
        tokenRe.lastIndex = 0;
        while ((m = tokenRe.exec(text))) {
          const token = m[0];
          const rawUrl = ZHIHU_EMOJI[token];
          const original = rawUrl ? normalizeImageUrl(rawUrl) : "";
          const proxied =
            original && options && typeof options.resolveImage === "function"
              ? options.resolveImage(original)
              : "";
          if (!original || !proxied) continue;
          changed = true;
          if (m.index > lastIndex) frag.appendChild(doc.createTextNode(text.slice(lastIndex, m.index)));
          const img = doc.createElement("img");
          img.setAttribute("class", "zm-comment-emoji");
          img.setAttribute("src", proxied);
          img.setAttribute("data-zm-src", original);
          img.setAttribute("alt", token);
          img.setAttribute("title", token.slice(1, -1));
          img.setAttribute("referrerpolicy", "no-referrer");
          frag.appendChild(img);
          lastIndex = m.index + token.length;
        }
        if (!changed) continue;
        if (lastIndex < text.length) frag.appendChild(doc.createTextNode(text.slice(lastIndex)));
        if (child.parentNode) child.parentNode.replaceChild(frag, child);
      } else if (child.nodeType === 1) {
        walk(child);
      }
    }
  };
  walk(doc.body);
  return doc.body.innerHTML;
}

// ── 样式 ────────────────────────────────────────────────────────────────────


// ── 插件入口 ────────────────────────────────────────────────────────────────

export default function activate(ctx) {
  const rawH = ctx.react.createElement;
  const useState = ctx.react.useState;
  const useEffect = ctx.react.useEffect;
  const useLayoutEffect = ctx.react.useLayoutEffect || ctx.react.useEffect;
  const useRef = ctx.react.useRef;
  const useMemo = ctx.react.useMemo || ((fn) => fn());

  // ── i18n（en / zh-CN）────────────────────────────────────────────────────
  // 资源通过 ctx.i18n.addBundle 注册；组件树上的文案由 h 包装器统一走 translateText，
  // 含 {name} 的键按模板匹配动态文案；注册点（设置页标题/命令标题）直接用 t()。

  const isEnLocale = /^en(?:-|$)/i.test(String((ctx.host && ctx.host.locale) || ""));
  COUNT_LOCALE = isEnLocale ? "en" : "zh";
  const exactI18n = new Map();
  const tplI18n = [];
  for (const key of Object.keys(EN_I18N)) {
    const value = EN_I18N[key];
    if (key.indexOf("{") !== -1 && key.indexOf("}") !== -1) {
      const parts = key.split(/\{(\w+)\}/);
      const names = [];
      let pattern = "^";
      for (let i = 0; i < parts.length; i++) {
        if (i % 2 === 0) pattern += parts[i].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        else {
          names.push(parts[i]);
          pattern += "(.+?)";
        }
      }
      pattern += "$";
      tplI18n.push({ re: new RegExp(pattern), names: names, value: value });
    } else if (key.indexOf("{") === -1) {
      exactI18n.set(key, value);
    }
  }
  function translateText(text, depth) {
    if (!isEnLocale || typeof text !== "string" || !text) return text;
    const exact = exactI18n.get(text);
    if (exact !== undefined) return exact;
    if ((depth || 0) >= 2) return text;
    for (const tpl of tplI18n) {
      const m = tpl.re.exec(text);
      if (!m) continue;
      let out = tpl.value;
      for (let i = 0; i < tpl.names.length; i++) {
        out = out
          .split("{" + tpl.names[i] + "}")
          .join(translateText(m[i + 1], (depth || 0) + 1));
      }
      return out;
    }
    return text;
  }
  function t(key, vars) {
    let out = key;
    if (isEnLocale) {
      out = exactI18n.has(key) ? exactI18n.get(key) : translateText(key);
    }
    if (vars) {
      for (const name of Object.keys(vars)) {
        out = out.split("{" + name + "}").join(String(vars[name]));
      }
    }
    return out;
  }
  function translateChild(child) {
    if (typeof child === "string") return translateText(child);
    if (Array.isArray(child)) return child.map(translateChild);
    return child;
  }
  function h(type, props, ...children) {
    let nextProps = props;
    if (isEnLocale && props && typeof props === "object") {
      let copied = null;
      for (const key of ["title", "aria-label", "placeholder", "alt", "aria-valuetext"]) {
        const value = props[key];
        if (typeof value === "string" && value) {
          const translated = translateText(value);
          if (translated !== value) {
            if (!copied) copied = Object.assign({}, props);
            copied[key] = translated;
          }
        }
      }
      if (copied) nextProps = copied;
    }
    if (!children.length) return rawH(type, nextProps);
    return rawH(type, nextProps, ...children.map(translateChild));
  }

  ctx.i18n.addBundle("en", "zhihu-moyu", EN_I18N);
  ctx.i18n.addBundle(
    "zh-CN",
    "zhihu-moyu",
    Object.fromEntries(Object.keys(EN_I18N).map((label) => [label, label]))
  );

  // ── 模块内状态 ────────────────────────────────────────────────────────────

  const state = {
    hydrated: false,
    open: false,
    view: "list", // "list" | "reader"
    items: [],
    nextUrl: null,
    mode: "anon", // "auth" | "anon"
    feedVersion: 0,
    loading: false,
    loadingMore: false,
    error: "",
    loadMoreError: "",
    authNotice: "",
    currentId: null,
    scrollTop: 0,
    readIds: new Set(),
    settings: normalizeSettings(null),
    auth: null, // { cookie, userName, updatedAt }
    lightbox: null, // { src, alt } | null
    readerSource: "feed", // "feed" | "search"
    searchOpen: false,
    searchQuery: "",
    searchItems: [],
    searchNextUrl: null,
    searchOffset: 0,
    searchLoading: false,
    searchLoadingMore: false,
    searchError: "",
    searchNeedLogin: false,
  };
  const listeners = new Set();
  let searchSeq = 0;

  function notify() {
    for (const fn of Array.from(listeners)) {
      try {
        fn();
      } catch (e) {
        /* 单个订阅者出错不影响其它订阅者 */
      }
    }
  }

  function setState(patch) {
    Object.assign(state, patch);
    notify();
  }

  function useStore() {
    const [, forceRender] = useState(0);
    useEffect(() => {
      let alive = true;
      const listener = () => {
        if (alive) forceRender((n) => n + 1);
      };
      listeners.add(listener);
      return () => {
        alive = false;
        listeners.delete(listener);
      };
    }, []);
    return state;
  }

  // ── 存储封装 ──────────────────────────────────────────────────────────────

  function storageGet(key) {
    try {
      return Promise.resolve(ctx.storage.get(key)).catch(() => null);
    } catch (e) {
      return Promise.resolve(null);
    }
  }

  function storageSet(key, value) {
    try {
      return Promise.resolve(ctx.storage.set(key, value)).catch(() => {});
    } catch (e) {
      return Promise.resolve();
    }
  }

  function storageDelete(key) {
    try {
      return Promise.resolve(ctx.storage.delete(key)).catch(() => {});
    } catch (e) {
      return Promise.resolve();
    }
  }

  // 远程图片统一经宿主的 ctx.assets.remoteUrl 生成受控代理地址（复用 network:<host> 授权）；
  // 未授权主机、宿主未提供该能力或生成失败时返回空串，由调用方跳过/占位，绝不回退直连。
  function proxiedImageUrl(value) {
    const original = normalizeImageUrl(value);
    if (!original) return "";
    if (!ctx.assets || typeof ctx.assets.remoteUrl !== "function") return "";
    try {
      const proxied = ctx.assets.remoteUrl(original);
      return typeof proxied === "string" && proxied ? proxied : "";
    } catch (e) {
      return "";
    }
  }

  // ── 网络 ──────────────────────────────────────────────────────────────────

  async function doRequestJson(url, headers) {
    let response;
    try {
      response = await ctx.bridge.invoke("plugin_http_request", {
        method: "GET",
        url: url,
        headers: headers,
      });
    } catch (e) {
      return { ok: false, status: 0, message: "网络请求失败：" + ((e && e.message) || String(e)) };
    }
    if (!response || typeof response.status !== "number") {
      return { ok: false, status: 0, message: "网络请求没有返回有效响应" };
    }
    if (response.status === 200) {
      try {
        return { ok: true, status: 200, json: JSON.parse(response.body) };
      } catch (e) {
        return { ok: false, status: 200, message: "返回的数据无法解析" };
      }
    }
    if (response.status === 401) {
      return { ok: false, status: 401, needLogin: true, message: "知乎登录已失效，请在设置里更新 Cookie" };
    }
    if (response.status === 403) {
      let needLogin = false;
      try {
        const err = JSON.parse(response.body || "{}").error;
        needLogin = !!(err && (err.need_login === true || err.code === 40353));
      } catch (e) {
        needLogin = false;
      }
      return {
        ok: false,
        status: 403,
        needLogin: needLogin,
        message: "知乎接口暂时拒绝访问，稍后再试",
      };
    }
    if (response.status === 429) return { ok: false, status: 429, message: "请求太频繁，请稍后再试" };
    return { ok: false, status: response.status, message: "请求失败（HTTP " + response.status + "）" };
  }

  async function requestJson(url, cookie) {
    const headers = { "User-Agent": USER_AGENT, Accept: "application/json" };
    if (cookie) headers.Cookie = cookie;
    let timer = null;
    const timeout = new Promise((resolve) => {
      timer = setTimeout(
        () => resolve({ ok: false, status: 0, message: "请求超时，请检查网络后重试" }),
        REQUEST_TIMEOUT_MS
      );
    });
    try {
      return await Promise.race([doRequestJson(url, headers), timeout]);
    } finally {
      if (timer !== null) clearTimeout(timer);
    }
  }

  // 带登录态拉一页推荐：401 时自动回落匿名并给出提示
  async function fetchFeedPage(url) {
    const cookie = state.auth && state.auth.cookie ? state.auth.cookie : "";
    let result = await requestJson(url, cookie);
    let mode = cookie ? "auth" : "anon";
    let authNotice = "";
    if (!result.ok && result.status === 401) {
      if (cookie) {
        const anon = await requestJson(url, "");
        if (anon.ok) {
          result = anon;
          mode = "anon";
          authNotice = "知乎登录已失效，已切回匿名推荐；可在设置里更新 Cookie。";
        } else {
          result = {
            ok: false,
            status: anon.status,
            message: "知乎登录已失效，匿名推荐也加载失败：" + anon.message,
          };
        }
      } else {
        result = { ok: false, status: 401, message: "知乎接口暂时拒绝访问，稍后再试" };
      }
    }
    return { result: result, mode: mode, authNotice: authNotice };
  }

  // 评论：匿名不可见（403 need_login），必须带有效 Cookie
  async function fetchComments(answerId, offset, kind) {
    const prefix = kind === "article" ? ARTICLE_COMMENTS_URL_PREFIX : COMMENTS_URL_PREFIX;
    const url =
      prefix +
      encodeURIComponent(answerId) +
      "/comments?limit=" +
      COMMENT_PAGE_SIZE +
      "&offset=" +
      offset +
      "&include=" +
      encodeURIComponent(COMMENT_INCLUDE);
    const cookie = state.auth && state.auth.cookie ? state.auth.cookie : "";
    const result = await requestJson(url, cookie);
    if (result.ok) return result;
    if (result.needLogin) {
      return {
        ok: false,
        needLogin: true,
        status: result.status,
        message: cookie
          ? "无法查看评论：登录 Cookie 可能已失效，请在设置里更新后重试"
          : "查看评论需要先登录知乎：请在设置里粘贴 Cookie",
      };
    }
    return result;
  }

  // 搜索：匿名不可用（403 need_login），必须带有效 Cookie
  async function fetchSearchPage(url) {
    const cookie = state.auth && state.auth.cookie ? state.auth.cookie : "";
    if (!cookie) {
      return {
        ok: false,
        needLogin: true,
        status: 0,
        message: "搜索需要先登录知乎：请在设置里粘贴 Cookie",
      };
    }
    const result = await requestJson(url, cookie);
    if (result.ok) return result;
    if (result.needLogin || result.status === 401) {
      return {
        ok: false,
        needLogin: true,
        status: result.status,
        message: cookie
          ? "无法搜索：登录 Cookie 可能已失效，请在设置里更新后重试"
          : "搜索需要先登录知乎：请在设置里粘贴 Cookie",
      };
    }
    return result;
  }

  async function runSearch(rawQuery) {
    const query = String(rawQuery || "").replace(/\s+/g, " ").trim();
    if (!query) return;
    const seq = ++searchSeq;
    const cookie = state.auth && state.auth.cookie ? state.auth.cookie : "";
    if (!cookie) {
      setState({
        searchQuery: query,
        searchItems: [],
        searchNextUrl: null,
        searchOffset: 0,
        searchLoading: false,
        searchLoadingMore: false,
        searchError: "搜索需要先登录知乎：请在设置里粘贴 Cookie",
        searchNeedLogin: true,
      });
      return;
    }
    setState({
      searchQuery: query,
      searchItems: [],
      searchNextUrl: null,
      searchOffset: 0,
      searchLoading: true,
      searchLoadingMore: false,
      searchError: "",
      searchNeedLogin: false,
    });
    const result = await fetchSearchPage(buildSearchUrl(query, 0));
    if (seq !== searchSeq) return;
    if (!result.ok) {
      setState({
        searchLoading: false,
        searchError: result.message,
        searchNeedLogin: !!result.needLogin,
      });
      return;
    }
    const rawList = rawSearchList(result.json);
    const items = extractSearchItems(result.json, { filterAds: state.settings.filterAds });
    setState({
      searchLoading: false,
      searchItems: items,
      searchOffset: rawList.length,
      searchNextUrl: extractSearchNextUrl(result.json, query, 0, rawList.length),
      searchError: "",
      searchNeedLogin: false,
    });
  }

  async function loadSearchMore() {
    if (state.searchLoading || state.searchLoadingMore || !state.searchNextUrl) return;
    const seq = searchSeq;
    const requestedUrl = state.searchNextUrl;
    const offset = state.searchOffset;
    const query = state.searchQuery;
    setState({ searchLoadingMore: true, searchError: "", searchNeedLogin: false });
    const result = await fetchSearchPage(requestedUrl);
    if (seq !== searchSeq) return;
    if (!result.ok) {
      setState({
        searchLoadingMore: false,
        searchError: result.message,
        searchNeedLogin: !!result.needLogin,
      });
      return;
    }
    const rawList = rawSearchList(result.json);
    const more = extractSearchItems(result.json, { filterAds: state.settings.filterAds });
    const seen = new Set(state.searchItems.map((item) => item.id));
    const fresh = more.filter((item) => !seen.has(item.id));
    let nextUrl = extractSearchNextUrl(result.json, query, offset, rawList.length);
    if (rawList.length === 0 || nextUrl === requestedUrl) nextUrl = null;
    const pagingNext = result.json && result.json.paging ? result.json.paging.next : null;
    const hasServerNext = typeof pagingNext === "string" && isAllowedSearchUrl(pagingNext);
    if (!hasServerNext && fresh.length === 0) nextUrl = null;
    setState({
      searchLoadingMore: false,
      searchItems: fresh.length ? state.searchItems.concat(fresh) : state.searchItems,
      searchOffset: offset + rawList.length,
      searchNextUrl: nextUrl,
      searchError: "",
      searchNeedLogin: false,
    });
  }

  // 某条评论的回复（子评论）
  async function fetchChildComments(commentId, offset) {
    const url =
      CHILD_COMMENTS_URL_PREFIX +
      encodeURIComponent(commentId) +
      "/child_comments?limit=" +
      COMMENT_PAGE_SIZE +
      "&offset=" +
      offset +
      "&include=" +
      encodeURIComponent(COMMENT_INCLUDE);
    const cookie = state.auth && state.auth.cookie ? state.auth.cookie : "";
    const result = await requestJson(url, cookie);
    if (result.ok) return result;
    if (result.needLogin) {
      return {
        ok: false,
        needLogin: true,
        status: result.status,
        message: cookie
          ? "无法查看回复：登录 Cookie 可能已失效，请在设置里更新后重试"
          : "查看回复需要先登录知乎：请在设置里粘贴 Cookie",
      };
    }
    if (result.status === 404) return { ok: false, status: 404, message: "回复不存在或已删除" };
    return result;
  }

  // 评论列表接口不返回「是否有回复」的字段（实测只有 allow_reply，不代表存在回复），
  // 所以对回复数未知的评论按需探测一次子评论第一页（limit=1），结果按评论 id 缓存。
  // 探测失败时回退为通用「查看回复」按钮，点开仍可重试/报错。
  const replyProbeCache = new Map();
  const replyProbeInflight = new Map();
  function probeReplies(commentId) {
    const key = String(commentId);
    if (replyProbeCache.has(key)) return Promise.resolve(replyProbeCache.get(key));
    if (replyProbeInflight.has(key)) return replyProbeInflight.get(key);
    const cookie = state.auth && state.auth.cookie ? state.auth.cookie : "";
    const url =
      CHILD_COMMENTS_URL_PREFIX + encodeURIComponent(key) + "/child_comments?limit=1&offset=0";
    const promise = requestJson(url, cookie).then((result) => {
      let verdict;
      if (result.ok) {
        const list = rawCommentList(result.json);
        if (list.length > 0) {
          const totals =
            result.json && result.json.paging ? Number(result.json.paging.totals) : 0;
          verdict = { status: "has", count: Number.isFinite(totals) && totals > 0 ? totals : null };
        } else {
          verdict = { status: "none", count: 0 };
        }
      } else if (result.status === 404) {
        verdict = { status: "none", count: 0 };
      } else {
        verdict = { status: "error", count: null };
      }
      if (verdict.status !== "error") replyProbeCache.set(key, verdict);
      return verdict;
    });
    replyProbeInflight.set(key, promise);
    void promise.then(
      () => replyProbeInflight.delete(key),
      () => replyProbeInflight.delete(key)
    );
    return promise;
  }

  // 用户资料（www.zhihu.com 的 members 接口匿名可用，不携带 Cookie）
  async function fetchMemberProfile(urlToken) {
    const token = String(urlToken || "").trim();
    if (!token) return { ok: false, status: 0, message: "缺少用户标识" };
    const url = MEMBER_URL_PREFIX + encodeURIComponent(token) + "?" + MEMBER_INCLUDE;
    const result = await requestJson(url, "");
    if (result.ok) {
      const profile = parseMember(result.json);
      if (profile) return { ok: true, profile: profile };
      return { ok: false, status: result.status, message: "用户资料格式无法解析" };
    }
    if (result.status === 403) return { ok: false, status: 403, message: "该用户资料暂时不可见，稍后再试" };
    if (result.status === 404 || result.status === 500) {
      return { ok: false, status: result.status, message: "该用户资料暂时无法查看，稍后再试" };
    }
    return { ok: false, status: result.status, message: result.message };
  }

  async function testLogin(cookie) {
    const result = await requestJson(ME_URL, cookie);
    if (result.ok) {
      const json = result.json || {};
      const name = (
        json.name ||
        (json.data && json.data.name) ||
        (json.member && json.member.name) ||
        ""
      )
        .toString()
        .trim();
      return { ok: true, name: name || "已登录用户" };
    }
    if (result.status === 401) return { ok: false, message: "Cookie 无效或已过期，请重新登录知乎后再复制" };
    return { ok: false, message: result.message };
  }

  // ── 推荐流缓存与状态流转 ──────────────────────────────────────────────────

  let feedSeq = 0;
  let persistTimer = null;

  function trimItems(items) {
    if (items.length <= FEED_CACHE_LIMIT) return items;
    const overflow = items.length - FEED_CACHE_LIMIT;
    const kept = [];
    let dropped = 0;
    for (const item of items) {
      if (dropped < overflow && state.readIds.has(item.id)) {
        dropped += 1;
        continue;
      }
      kept.push(item);
    }
    while (kept.length > FEED_CACHE_LIMIT) kept.shift();
    return kept;
  }

  function persistFeed() {
    if (!state.hydrated) return;
    if (persistTimer !== null) {
      clearTimeout(persistTimer);
      persistTimer = null;
    }
    if (state.items.length === 0) {
      void storageDelete("feed");
      return;
    }
    void storageSet("feed", {
      v: FEED_CACHE_VERSION,
      items: trimItems(state.items),
      nextUrl: state.nextUrl,
      mode: state.mode,
      fetchedAt: Date.now(),
      scrollTop: Math.max(0, Math.round(state.scrollTop || 0)),
    });
  }

  function schedulePersist() {
    if (persistTimer !== null) clearTimeout(persistTimer);
    persistTimer = setTimeout(() => {
      persistTimer = null;
      persistFeed();
    }, 800);
  }

  async function loadFresh() {
    if (state.loading) return;
    const seq = ++feedSeq;
    // 新一轮刷新会作废进行中的「加载更多」和搜索（feedSeq / searchSeq 变化后结果被丢弃）
    searchSeq += 1;
    setState({
      loading: true,
      loadingMore: false,
      error: "",
      loadMoreError: "",
      authNotice: "",
      lightbox: null,
      searchOpen: false,
      searchLoading: false,
      searchLoadingMore: false,
      searchError: "",
      searchNeedLogin: false,
    });
    const { result, mode, authNotice } = await fetchFeedPage(RECOMMEND_FIRST_URL);
    if (seq !== feedSeq) return;
    if (!result.ok) {
      setState({ loading: false, error: result.message, authNotice: authNotice });
      return;
    }
    const items = extractItems(result.json, { filterAds: state.settings.filterAds });
    if (items.length === 0) {
      setState({ loading: false, error: "没有拉到推荐内容，稍后再试试", authNotice: authNotice });
      return;
    }
    setState({
      loading: false,
      error: "",
      items: items,
      nextUrl: extractNextUrl(result.json),
      mode: mode,
      authNotice: authNotice,
      view: "list",
      currentId: null,
      scrollTop: 0,
      feedVersion: state.feedVersion + 1,
    });
    persistFeed();
  }

  async function loadMore() {
    if (state.loading || state.loadingMore || !state.nextUrl) return;
    const seq = feedSeq;
    const requestedUrl = state.nextUrl;
    setState({ loadingMore: true, loadMoreError: "" });
    const { result, mode, authNotice } = await fetchFeedPage(requestedUrl);
    if (seq !== feedSeq) return;
    if (!result.ok) {
      setState({ loadingMore: false, loadMoreError: result.message, authNotice: authNotice || state.authNotice });
      return;
    }
    const more = extractItems(result.json, { filterAds: state.settings.filterAds });
    const existing = new Set(state.items.map((item) => item.id));
    const fresh = more.filter((item) => !existing.has(item.id));
    let nextUrl = extractNextUrl(result.json);
    if (nextUrl === requestedUrl && fresh.length === 0) nextUrl = null;
    const patch = {
      loadingMore: false,
      loadMoreError: "",
      items: state.items.concat(fresh),
      nextUrl: nextUrl,
      authNotice: authNotice || state.authNotice,
    };
    if (mode === "anon" && state.mode !== "anon") patch.mode = "anon";
    setState(patch);
    persistFeed();
  }

  function markRead(id) {
    if (!id || state.readIds.has(id)) return;
    const next = new Set(state.readIds);
    next.add(id);
    let arr = Array.from(next);
    if (arr.length > READ_LIMIT) arr = arr.slice(arr.length - READ_LIMIT);
    state.readIds = new Set(arr);
    void storageSet("read", arr);
  }

  function openReader(id, source) {
    const src = source === "search" ? "search" : "feed";
    const list = src === "search" ? state.searchItems : state.items;
    const item = list.find((x) => x.id === id);
    if (!item) return;
    markRead(id);
    setState({ view: "reader", currentId: id, readerSource: src });
    if (src === "feed") persistFeed();
  }

  function closeReader() {
    setState({ view: "list", currentId: null });
  }

  function openSearch() {
    setState({ searchOpen: true, view: "list", currentId: null, lightbox: null });
  }

  function closeSearch() {
    searchSeq += 1;
    const patch = {
      searchOpen: false,
      searchLoading: false,
      searchLoadingMore: false,
      searchError: "",
      searchNeedLogin: false,
    };
    if (state.searchLoading || state.searchLoadingMore) {
      Object.assign(patch, {
        searchQuery: "",
        searchItems: [],
        searchNextUrl: null,
        searchOffset: 0,
      });
    }
    setState(patch);
  }

  async function init() {
    // 安全：Cookie 只保存在本次运行内存中；旧版本曾把完整 Cookie 明文写入 storage("auth")，
    // 启动时一律清掉历史遗留数据，绝不从普通存储恢复登录凭据。
    const [rawSettings, rawFeed, rawRead] = await Promise.all([
      storageGet("settings"),
      storageGet("feed"),
      storageGet("read"),
      storageDelete("auth"),
    ]);
    const patch = { hydrated: true };
    if (rawSettings) patch.settings = normalizeSettings(rawSettings);
    if (Array.isArray(rawRead)) {
      patch.readIds = new Set(
        rawRead.filter((x) => typeof x === "string" && x).slice(-READ_LIMIT)
      );
    }
    if (rawFeed && typeof rawFeed === "object" && rawFeed.v === FEED_CACHE_VERSION && Array.isArray(rawFeed.items)) {
      const items = rawFeed.items.map(toCachedItem).filter(Boolean);
      if (items.length > 0) {
        patch.items = items;
        patch.nextUrl = isAllowedFeedUrl(rawFeed.nextUrl) ? rawFeed.nextUrl : null;
        patch.mode = rawFeed.mode === "auth" ? "auth" : "anon";
        patch.scrollTop = Math.max(0, Number(rawFeed.scrollTop) || 0);
      }
    }
    setState(patch);
  }

  let initPromise = null;
  function ensureInit() {
    if (!initPromise) initPromise = init();
    return initPromise;
  }

  function openPanel() {
    if (state.open) return;
    setState({ open: true });
    void ensureInit().then(() => {
      if (!state.open) return;
      if (state.items.length === 0 && !state.loading) void loadFresh();
    });
  }

  function closePanel() {
    if (!state.open) return;
    persistFeed();
    setState({ open: false, view: "list", currentId: null, lightbox: null });
  }

  function togglePanel() {
    if (state.open) closePanel();
    else openPanel();
  }

  function applySettings(patch) {
    const next = normalizeSettings(Object.assign({}, state.settings, patch));
    state.settings = next;
    notify();
    void storageSet("settings", next);
  }

  async function resetFeedForAuthChange() {
    feedSeq += 1;
    searchSeq += 1;
    setState({
      items: [],
      nextUrl: null,
      mode: "anon",
      view: "list",
      currentId: null,
      scrollTop: 0,
      error: "",
      loadMoreError: "",
      authNotice: "",
      loading: false,
      loadingMore: false,
      readIds: new Set(),
      lightbox: null,
      searchItems: [],
      searchNextUrl: null,
      searchOffset: 0,
      searchLoading: false,
      searchLoadingMore: false,
      searchError: "",
      searchNeedLogin: false,
      searchQuery: "",
      searchOpen: false,
    });
    await Promise.all([storageDelete("feed"), storageDelete("read")]);
    if (state.open) void loadFresh();
  }

  async function saveCookie(cookieRaw) {
    // Cookie 属于账号凭据：先验证，只有验证成功才保留在本次运行的内存中；不写入普通插件存储。
    const cookie = String(cookieRaw || "").replace(/[\r\n]+/g, "").trim();
    if (!cookie) return { ok: false, status: 0, message: "请先粘贴浏览器里的 Cookie" };
    const test = await testLogin(cookie);
    if (!test.ok) return test;
    state.auth = {
      cookie: cookie,
      userName: test.name || "",
      updatedAt: Date.now(),
    };
    notify();
    await resetFeedForAuthChange();
    return test;
  }

  async function logout() {
    state.auth = null;
    notify();
    // 清理内存会话及旧版本可能遗留的明文 auth 存储；重启后不会恢复旧凭据
    await storageDelete("auth");
    await resetFeedForAuthChange();
  }

  async function clearCache() {
    feedSeq += 1;
    searchSeq += 1;
    setState({
      items: [],
      nextUrl: null,
      mode: "anon",
      view: "list",
      currentId: null,
      scrollTop: 0,
      error: "",
      loadMoreError: "",
      authNotice: "",
      loading: false,
      loadingMore: false,
      readIds: new Set(),
      lightbox: null,
      searchOpen: false,
      searchQuery: "",
      searchItems: [],
      searchNextUrl: null,
      searchOffset: 0,
      searchLoading: false,
      searchLoadingMore: false,
      searchError: "",
      searchNeedLogin: false,
    });
    await Promise.all([storageDelete("feed"), storageDelete("read")]);
  }

  // 切换「过滤广告推文」后清空当前推荐缓存，并按新规则重新拉取（面板开着就立即刷新）
  async function resetFeedForFilterChange() {
    feedSeq += 1;
    searchSeq += 1;
    setState({
      items: [],
      nextUrl: null,
      view: "list",
      currentId: null,
      scrollTop: 0,
      error: "",
      loadMoreError: "",
      authNotice: "",
      loading: false,
      loadingMore: false,
      lightbox: null,
      searchOpen: false,
      searchLoading: false,
      searchLoadingMore: false,
      searchError: "",
      searchNeedLogin: false,
    });
    await storageDelete("feed");
    if (state.open) void loadFresh();
  }

  async function copyText(text) {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) {
      /* 剪贴板 API 不可用时走降级方案 */
    }
    let ta = null;
    try {
      ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      return !!document.execCommand("copy");
    } catch (e) {
      return false;
    } finally {
      if (ta && ta.parentNode) ta.parentNode.removeChild(ta);
    }
  }

  // ── 组件 ──────────────────────────────────────────────────────────────────

  function useViewport() {
    const [vp, setVp] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));
    useEffect(() => {
      const onResize = () => setVp({ w: window.innerWidth, h: window.innerHeight });
      window.addEventListener("resize", onResize);
      return () => window.removeEventListener("resize", onResize);
    }, []);
    return vp;
  }

  function HeaderIcon({ name }) {
    return h(
      "svg",
      {
        className: "zm-icon-svg",
        viewBox: "0 0 24 24",
        width: 15,
        height: 15,
        fill: "none",
        stroke: "currentColor",
        strokeWidth: 1.7,
        strokeLinecap: "round",
        strokeLinejoin: "round",
        "aria-hidden": true,
      },
      UI_ICON_PATHS[name].map((d, index) => h("path", { key: index, d: d }))
    );
  }

  function Ball({ vp }) {
    const s = useStore();
    const title = s.settings.stealthTitle || DEFAULT_SETTINGS.stealthTitle;
    const ballStyle = s.settings.ballStyle;
    const size = ballStyle.size;
    const dockMode = normalizeDockMode(s.settings.ball.dockMode);
    const rawDock =
      s.settings.ball.dock === "left" || s.settings.ball.dock === "right"
        ? s.settings.ball.dock
        : null;
    const dock = dockMode === "none" ? null : rawDock;
    const pos = ballPx(s.settings.ball, vp, size);
    const [dragPos, setDragPos] = useState(null);
    const [hovered, setHovered] = useState(false);
    const dragRef = useRef(null);
    const dragPosRef = useRef(null);
    const suppressClickRef = useRef(false);

    const clampToViewport = (x, y) => ({
      x: clamp(x, EDGE_GAP, Math.max(EDGE_GAP, vp.w - size - EDGE_GAP)),
      y: clamp(y, EDGE_GAP, Math.max(EDGE_GAP, vp.h - size - EDGE_GAP)),
    });

    const onPointerDown = (event) => {
      if (event.button != null && event.button !== 0) return; // 只响应左键 / 触摸
      if (dock) setHovered(true);
      const origin = dragPos || pos;
      dragRef.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        originX: origin.x,
        originY: origin.y,
        moved: false,
      };
      dragPosRef.current = null;
      suppressClickRef.current = false;
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch (e) {
        /* 合成事件没有活动指针时忽略 */
      }
    };

    const onPointerMove = (event) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      if (!drag.moved && Math.abs(dx) + Math.abs(dy) < DRAG_THRESHOLD_PX) return;
      drag.moved = true;
      const next = clampToViewport(drag.originX + dx, drag.originY + dy);
      dragPosRef.current = next;
      setDragPos(next);
    };

    const finishDrag = (event, save) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      dragRef.current = null;
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch (e) {
        /* 指针已释放时忽略 */
      }
      if (!drag.moved || !save) {
        dragPosRef.current = null;
        setDragPos(null);
        return;
      }
      suppressClickRef.current = true;
      const finalPos = dragPosRef.current;
      dragPosRef.current = null;
      setDragPos(null);
      if (!finalPos) return;
      const spanX = Math.max(0, vp.w - size - 2 * EDGE_GAP);
      const spanY = Math.max(0, vp.h - size - 2 * EDGE_GAP);
      const dockLeft = finalPos.x <= EDGE_GAP + DOCK_TRIGGER_PX;
      const dockRight = finalPos.x >= vp.w - size - EDGE_GAP - DOCK_TRIGGER_PX;
      const currentDockMode = normalizeDockMode(state.settings.ball.dockMode);
      const nextDock =
        currentDockMode === "none" ? null : dockLeft ? "left" : dockRight ? "right" : null;
      const rx = dockLeft
        ? 0
        : dockRight
          ? 1
          : spanX > 0
            ? Math.round(clamp((finalPos.x - EDGE_GAP) / spanX, 0, 1) * 1000) / 1000
            : 0;
      const ry = spanY > 0 ? Math.round(clamp((finalPos.y - EDGE_GAP) / spanY, 0, 1) * 1000) / 1000 : 0;
      if (nextDock) setHovered(false);
      applySettings({ ball: { rx: rx, ry: ry, dock: nextDock, dockMode: currentDockMode } });
    };

    const isBarRest = !!dock && dockMode === "bar" && !dragPos && !hovered;
    let renderPos = pos;
    let renderWidth = size;
    let renderHeight = size;
    if (!dragPos && dock && !hovered) {
      if (dockMode === "bar") {
        renderWidth = DOCK_BAR_WIDTH_PX;
        renderHeight = DOCK_BAR_HEIGHT_PX;
        renderPos = {
          x: dock === "left" ? 0 : Math.max(0, vp.w - DOCK_BAR_WIDTH_PX),
          y: pos.y + size / 2 - DOCK_BAR_HEIGHT_PX / 2,
        };
      } else {
        renderPos = {
          x: dock === "left" ? DOCK_PEEK_PX - size : vp.w - DOCK_PEEK_PX,
          y: pos.y,
        };
      }
    }
    const left = dragPos ? dragPos.x : renderPos.x;
    const top = dragPos ? dragPos.y : renderPos.y;

    return h(
      "button",
      {
        type: "button",
        className:
          "zm-ball zm-size-" +
          size +
          " zm-ring-" +
          ballStyle.ring +
          " zm-glow-" +
          ballStyle.glow +
          " zm-shadow-" +
          ballStyle.shadow +
          (dragPos ? " is-dragging" : "") +
          (dock ? " is-docked is-docked-" + dock : "") +
          (isBarRest ? " is-docked-bar" : ""),
        title: title,
        "aria-label": title + "（可拖动）",
        style: {
          left: left + "px",
          top: top + "px",
          width: renderWidth + "px",
          height: renderHeight + "px",
          "--zm-accent-rgb": hexToRgbTriplet(ballStyle.accent),
          "--zm-ball-opacity": String(ballStyle.opacity / 100),
        },
        onPointerDown: onPointerDown,
        onPointerMove: onPointerMove,
        onPointerEnter: () => {
          if (dock) setHovered(true);
        },
        onPointerLeave: () => {
          setHovered(false);
        },
        onFocus: () => {
          if (dock) setHovered(true);
        },
        onBlur: () => {
          setHovered(false);
        },
        onPointerUp: (event) => finishDrag(event, true),
        onPointerCancel: (event) => finishDrag(event, false),
        onLostPointerCapture: (event) => {
          const drag = dragRef.current;
          if (drag && drag.pointerId === event.pointerId) finishDrag(event, true);
        },
        onClick: () => {
          if (suppressClickRef.current) {
            suppressClickRef.current = false;
            return;
          }
          openPanel();
        },
      },
      dock ? h("span", { className: "zm-dock-bridge", "aria-hidden": true }) : null,
      h("span", { className: "zm-ball-core", "aria-hidden": true }),
      h(
        "svg",
        {
          className: "zm-ball-icon",
          viewBox: "0 0 16 16",
          width: 15,
          height: 15,
          "aria-hidden": true,
          fill: "none",
          stroke: "currentColor",
          strokeWidth: 1.5,
          strokeLinecap: "round",
          strokeLinejoin: "round",
        },
        h("path", { d: "M3 4.4h10" }),
        h("path", { d: "M3 8h10" }),
        h("path", { d: "M3 11.6h6.2" })
      )
    );
  }

  function openLightbox(src, alt) {
    const original = normalizeImageUrl(src);
    if (!original) return;
    const resolved = proxiedImageUrl(original);
    if (!resolved) return;
    setState({
      lightbox: {
        src: original,
        resolved: resolved,
        alt: typeof alt === "string" ? alt : "",
      },
    });
  }

  function closeLightbox() {
    if (!state.lightbox) return;
    setState({ lightbox: null });
  }

  function handleContentImageClick(event) {
    const target = event.target;
    if (!target || !target.tagName) return;
    if (String(target.tagName).toUpperCase() !== "IMG") return;
    const origin = target.getAttribute("data-zm-src") || "";
    if (!normalizeImageUrl(origin)) return;
    openLightbox(origin, target.getAttribute("alt") || "");
  }

  function MoyuWidget() {
    const s = useStore();
    const vp = useViewport();
    useEffect(() => {
      if (!s.open) return undefined;
      const onKeyDown = (event) => {
        if (event.key !== "Escape" || event.isComposing) return;
        if (state.lightbox) {
          closeLightbox();
          return;
        }
        closePanel();
      };
      window.addEventListener("keydown", onKeyDown);
      return () => window.removeEventListener("keydown", onKeyDown);
    }, [s.open]);
    return h("div", { className: "zm-root" }, s.open ? h(FeedPanel, { vp: vp }) : h(Ball, { vp: vp }));
  }

  function Lightbox({ image }) {
    const stageRef = useRef(null);
    const [view, setView] = useState({ scale: 1, tx: 0, ty: 0 });
    const viewRef = useRef(view);
    const gestureRef = useRef(null);
    const [dragging, setDragging] = useState(false);
    const [failed, setFailed] = useState(false);
    const resolved =
      image && typeof image.resolved === "string" && image.resolved
        ? image.resolved
        : proxiedImageUrl(image && image.src);

    const applyView = (next) => {
      viewRef.current = next;
      setView(next);
    };

    const stageCenter = () => {
      const stage = stageRef.current;
      const rect = stage ? stage.getBoundingClientRect() : null;
      return {
        x: rect ? rect.left + rect.width / 2 : window.innerWidth / 2,
        y: rect ? rect.top + rect.height / 2 : window.innerHeight / 2,
      };
    };

    const zoomAt = (factor, clientX, clientY) => {
      const cur = viewRef.current;
      const nextScale = clamp(cur.scale * factor, 0.4, 8);
      if (nextScale === cur.scale) return;
      const k = nextScale / cur.scale;
      const center = stageCenter();
      const dx = clientX - center.x - cur.tx;
      const dy = clientY - center.y - cur.ty;
      applyView({
        scale: nextScale,
        tx: cur.tx + dx * (1 - k),
        ty: cur.ty + dy * (1 - k),
      });
    };

    useEffect(() => {
      const el = stageRef.current;
      if (!el) return undefined;
      const onWheel = (event) => {
        event.preventDefault();
        zoomAt(Math.exp(-event.deltaY * 0.0015), event.clientX, event.clientY);
      };
      el.addEventListener("wheel", onWheel, { passive: false });
      return () => el.removeEventListener("wheel", onWheel);
    }, []);

    const zoomCenter = (factor) => {
      const center = stageCenter();
      zoomAt(factor, center.x, center.y);
    };

    const onPointerDown = (event) => {
      if (event.button != null && event.button !== 0) return;
      gestureRef.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        originTx: viewRef.current.tx,
        originTy: viewRef.current.ty,
        moved: false,
      };
      setDragging(true);
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch (e) {
        /* 合成事件没有活动指针时忽略 */
      }
    };
    const onPointerMove = (event) => {
      const g = gestureRef.current;
      if (!g || g.pointerId !== event.pointerId) return;
      const dx = event.clientX - g.startX;
      const dy = event.clientY - g.startY;
      if (!g.moved && Math.abs(dx) + Math.abs(dy) < 3) return;
      g.moved = true;
      const cur = viewRef.current;
      applyView({ scale: cur.scale, tx: g.originTx + dx, ty: g.originTy + dy });
    };
    const endDrag = (event) => {
      const g = gestureRef.current;
      if (!g || g.pointerId !== event.pointerId) return;
      gestureRef.current = null;
      setDragging(false);
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch (e) {
        /* 指针已释放时忽略 */
      }
    };
    const onDoubleClick = (event) => {
      if (viewRef.current.scale > 1.05) applyView({ scale: 1, tx: 0, ty: 0 });
      else zoomAt(2, event.clientX, event.clientY);
    };

    return h(
      "div",
      { className: "zm-lightbox", role: "dialog", "aria-modal": "true", "aria-label": "图片预览" },
      h(
        "div",
        {
          className: "zm-lightbox-stage" + (dragging ? " is-dragging" : ""),
          ref: stageRef,
          onPointerDown: onPointerDown,
          onPointerMove: onPointerMove,
          onPointerUp: endDrag,
          onPointerCancel: endDrag,
          onLostPointerCapture: (event) => {
            const g = gestureRef.current;
            if (g && g.pointerId === event.pointerId) endDrag(event);
          },
          onDoubleClick: onDoubleClick,
        },
        failed || !resolved
          ? h("div", { className: "zm-lightbox-error" }, "图片加载失败")
          : h("img", {
              className: "zm-lightbox-img",
              src: resolved,
              alt: image.alt || "",
              draggable: false,
              referrerPolicy: "no-referrer",
              style: {
                transform:
                  "translate3d(" + view.tx + "px, " + view.ty + "px, 0) scale(" + view.scale + ")",
              },
              onError: () => setFailed(true),
            })
      ),
      h(
        "div",
        { className: "zm-lightbox-bar" },
        h(
          "button",
          {
            type: "button",
            className: "zm-lightbox-btn",
            title: "缩小",
            "aria-label": "缩小",
            onClick: () => zoomCenter(0.8),
          },
          "−"
        ),
        h("span", { className: "zm-lightbox-scale" }, Math.round(view.scale * 100) + "%"),
        h(
          "button",
          {
            type: "button",
            className: "zm-lightbox-btn",
            title: "放大",
            "aria-label": "放大",
            onClick: () => zoomCenter(1.25),
          },
          "＋"
        ),
        h(
          "button",
          {
            type: "button",
            className: "zm-lightbox-btn",
            title: "还原",
            onClick: () => applyView({ scale: 1, tx: 0, ty: 0 }),
          },
          "还原"
        ),
        h(
          "button",
          {
            type: "button",
            className: "zm-lightbox-btn",
            title: "关闭（Esc）",
            "aria-label": "关闭预览",
            onClick: closeLightbox,
          },
          "✕"
        )
      ),
      h("div", { className: "zm-lightbox-hint" }, "滚轮缩放 · 拖动平移 · 双击放大/还原 · Esc 关闭")
    );
  }

  function FeedPanel({ vp }) {
    const s = useStore();
    const title = s.settings.stealthTitle || DEFAULT_SETTINGS.stealthTitle;
    const readerItem =
      s.view === "reader"
        ? (s.readerSource === "search" ? s.searchItems : s.items).find(
            (item) => item.id === s.currentId
          ) || null
        : null;
    const baseRect = resolvePanel(s.settings.panel, s.settings.ball, vp, s.settings.ballStyle.size);
    const [liveRect, setLiveRect] = useState(null);
    const [activeGesture, setActiveGesture] = useState(null);
    const gestureRef = useRef(null);
    const liveRectRef = useRef(null);
    const rect = liveRect || baseRect;

    const beginGesture = (event, type, corner) => {
      if (event.button != null && event.button !== 0) return;
      if (type === "move") {
        const target = event.target;
        if (target && typeof target.closest === "function" && target.closest("button")) return;
      }
      gestureRef.current = {
        type: type,
        corner: corner || "",
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        origin: baseRect,
        captureEl: event.currentTarget,
        moved: false,
      };
      liveRectRef.current = null;
      setActiveGesture(type);
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch (e) {
        /* 合成事件没有活动指针时忽略 */
      }
    };

    const onPanelPointerMove = (event) => {
      const g = gestureRef.current;
      if (!g || g.pointerId !== event.pointerId) return;
      const dx = event.clientX - g.startX;
      const dy = event.clientY - g.startY;
      if (!g.moved && Math.abs(dx) + Math.abs(dy) < DRAG_THRESHOLD_PX) return;
      g.moved = true;
      const origin = g.origin;
      const limits = panelLimits(vp);
      if (g.type === "move") {
        const left = clamp(
          origin.left + dx,
          EDGE_GAP,
          Math.max(EDGE_GAP, vp.w - origin.width - EDGE_GAP)
        );
        const top = clamp(
          origin.top + dy,
          EDGE_GAP,
          Math.max(EDGE_GAP, vp.h - origin.height - EDGE_GAP)
        );
        const next = {
          left: Math.round(left),
          top: Math.round(top),
          width: origin.width,
          height: origin.height,
        };
        liveRectRef.current = next;
        setLiveRect(next);
        return;
      }
      const rightEdge = origin.left + origin.width;
      const bottomEdge = origin.top + origin.height;
      const minLeft = Math.max(EDGE_GAP, rightEdge - limits.maxW);
      const maxLeft = rightEdge - limits.minW;
      const minTop = Math.max(EDGE_GAP, bottomEdge - limits.maxH);
      const maxTop = bottomEdge - limits.minH;
      const maxWidth = Math.max(limits.minW, Math.min(limits.maxW, vp.w - EDGE_GAP - origin.left));
      const maxHeight = Math.max(limits.minH, Math.min(limits.maxH, vp.h - EDGE_GAP - origin.top));
      let left = origin.left;
      let top = origin.top;
      let width = origin.width;
      let height = origin.height;
      if (g.corner === "br") {
        // 左上角固定，向右下缩放
        width = clamp(origin.width + dx, limits.minW, maxWidth);
        height = clamp(origin.height + dy, limits.minH, maxHeight);
      } else if (g.corner === "bl") {
        // 右上角固定，向左下缩放
        left = clamp(origin.left + dx, minLeft, maxLeft);
        width = rightEdge - left;
        height = clamp(origin.height + dy, limits.minH, maxHeight);
      } else if (g.corner === "tr") {
        // 左下角固定，向右上缩放
        width = clamp(origin.width + dx, limits.minW, maxWidth);
        top = clamp(origin.top + dy, minTop, maxTop);
        height = bottomEdge - top;
      } else {
        // tl：右下角固定，向左上缩放
        left = clamp(origin.left + dx, minLeft, maxLeft);
        width = rightEdge - left;
        top = clamp(origin.top + dy, minTop, maxTop);
        height = bottomEdge - top;
      }
      const next = {
        left: Math.round(left),
        top: Math.round(top),
        width: Math.round(width),
        height: Math.round(height),
      };
      liveRectRef.current = next;
      setLiveRect(next);
    };

    const finishPanelGesture = (event, save) => {
      const g = gestureRef.current;
      if (!g || g.pointerId !== event.pointerId) return;
      gestureRef.current = null;
      setActiveGesture(null);
      const finalRect = liveRectRef.current;
      liveRectRef.current = null;
      setLiveRect(null);
      try {
        g.captureEl.releasePointerCapture(g.pointerId);
      } catch (e) {
        /* 指针已释放时忽略 */
      }
      if (!g.moved || !save || !finalRect) return;
      applySettings({
        panel: { x: finalRect.left, y: finalRect.top, w: finalRect.width, h: finalRect.height },
      });
    };

    return h(
      "div",
      {
        className: "zm-panel" + (activeGesture === "resize" ? " is-resizing" : ""),
        role: "dialog",
        "aria-label": title,
        style: {
          left: rect.left + "px",
          top: rect.top + "px",
          width: rect.width + "px",
          height: rect.height + "px",
        },
        onPointerMove: onPanelPointerMove,
        onPointerUp: (event) => finishPanelGesture(event, true),
        onPointerCancel: (event) => finishPanelGesture(event, false),
        onLostPointerCapture: (event) => {
          const g = gestureRef.current;
          if (g && g.pointerId === event.pointerId) finishPanelGesture(event, true);
        },
      },
      h(
        "div",
        {
          className: "zm-header" + (activeGesture === "move" ? " is-dragging" : ""),
          onPointerDown: (event) => beginGesture(event, "move"),
        },
        h("div", { className: "zm-header-title" }, title),
        h(
          "div",
          { className: "zm-header-actions" },
          h(
            "button",
            {
              type: "button",
              className: "zm-icon-btn" + (s.searchOpen && s.view !== "reader" ? " is-active" : ""),
              title: "搜索",
              "aria-label": "搜索",
              onClick: openSearch,
            },
            h(HeaderIcon, { name: "search" })
          ),
          h(
            "button",
            {
              type: "button",
              className: "zm-icon-btn",
              title: "设置",
              "aria-label": "设置",
              onClick: () => ctx.ui.openSettings("settings"),
            },
            h(HeaderIcon, { name: "settings" })
          ),
          h(
            "button",
            {
              type: "button",
              className: "zm-icon-btn",
              title: "刷新推荐",
              "aria-label": "刷新推荐",
              disabled: s.loading,
              onClick: () => {
                void loadFresh();
              },
            },
            s.loading ? "…" : h(HeaderIcon, { name: "refresh" })
          ),
          h(
            "button",
            {
              type: "button",
              className: "zm-icon-btn",
              title: "收起（Esc）",
              "aria-label": "收起",
              onClick: closePanel,
            },
            h(HeaderIcon, { name: "collapse" })
          )
        )
      ),
      s.authNotice
        ? h(
            "div",
            { className: "zm-notice" },
            h("span", { className: "zm-notice-text" }, s.authNotice),
            h(
              "button",
              {
                type: "button",
                className: "zm-link-btn",
                onClick: () => ctx.ui.openSettings("settings"),
              },
              "去设置"
            ),
            h(
              "button",
              {
                type: "button",
                className: "zm-link-btn",
                onClick: () => setState({ authNotice: "" }),
              },
              "知道了"
            )
          )
        : null,
      s.view === "reader"
        ? h(ReaderView, {
            key: readerItem ? readerItem.id : "missing",
            item: readerItem,
            fontSize: s.settings.fontSize,
          })
        : s.searchOpen
          ? h(SearchView)
          : h(FeedList),
      h("div", {
        className: "zm-resize zm-resize-tl",
        title: "拖动调整大小",
        onPointerDown: (event) => beginGesture(event, "resize", "tl"),
      }),
      h("div", {
        className: "zm-resize zm-resize-tr",
        title: "拖动调整大小",
        onPointerDown: (event) => beginGesture(event, "resize", "tr"),
      }),
      h("div", {
        className: "zm-resize zm-resize-br",
        title: "拖动调整大小",
        onPointerDown: (event) => beginGesture(event, "resize", "br"),
      }),
      h("div", {
        className: "zm-resize zm-resize-bl",
        title: "拖动调整大小",
        onPointerDown: (event) => beginGesture(event, "resize", "bl"),
      }),
      s.lightbox ? h(Lightbox, { key: s.lightbox.src, image: s.lightbox }) : null
    );
  }

  function FeedCard({ item, read, source }) {
    const thumbnail = proxiedImageUrl(item.thumbnail);
    return h(
      "button",
      {
        type: "button",
        className: "zm-card" + (read ? " is-read" : ""),
        onClick: () => openReader(item.id, source || "feed"),
      },
      h(
        "div",
        { className: "zm-card-main" },
        h("div", { className: "zm-card-title" }, item.questionTitle),
        item.excerpt ? h("div", { className: "zm-card-excerpt" }, item.excerpt) : null,
        h(
          "div",
          { className: "zm-card-meta" },
          h("span", { className: "zm-card-author", title: item.headline || item.author }, item.author),
          h("span", null, "赞同 " + formatCount(item.voteup)),
          h("span", null, "评论 " + formatCount(item.comment))
        )
      ),
      thumbnail
        ? h("img", {
            className: "zm-card-thumb",
            src: thumbnail,
            alt: "",
            loading: "lazy",
            referrerPolicy: "no-referrer",
            onError: (event) => {
              event.currentTarget.style.display = "none";
            },
          })
        : null
    );
  }

  function FeedList() {
    const s = useStore();
    const listRef = useRef(null);
    const firstIdRef = useRef(null);
    const versionRef = useRef(s.feedVersion);

    useLayoutEffect(() => {
      const el = listRef.current;
      if (!el) return;
      const firstId = state.items[0] ? state.items[0].id : "";
      if (versionRef.current !== s.feedVersion) {
        // 新的一轮推荐（刷新）：回到顶部
        versionRef.current = s.feedVersion;
        firstIdRef.current = firstId;
        el.scrollTop = 0;
        state.scrollTop = 0;
        return;
      }
      if (firstIdRef.current === null) {
        // 刚挂载（首次打开 / 从阅读器返回）：恢复上次位置
        firstIdRef.current = firstId;
        if (state.scrollTop > 0) el.scrollTop = state.scrollTop;
      }
    }, [s.items, s.feedVersion]);

    const handleScroll = (event) => {
      const el = event.currentTarget;
      state.scrollTop = el.scrollTop;
      schedulePersist();
      if (!state.nextUrl || state.loading || state.loadingMore || state.loadMoreError) return;
      if (el.scrollHeight - el.scrollTop - el.clientHeight < LIST_LOAD_MORE_PX) void loadMore();
    };

    const empty = s.items.length === 0;
    let body;
    if (empty && s.loading) {
      body = h("div", { className: "zm-state" }, "加载推荐中…");
    } else if (empty && s.error) {
      body = h(
        "div",
        { className: "zm-state" },
        h("div", { className: "zm-state-text" }, s.error),
        h(
          "button",
          {
            type: "button",
            className: "zm-btn zm-btn-primary",
            onClick: () => {
              void loadFresh();
            },
          },
          "重试"
        )
      );
    } else if (empty) {
      body = h("div", { className: "zm-state" }, "还没有推荐内容");
    } else {
      body = h(
        "div",
        { className: "zm-list", ref: listRef, onScroll: handleScroll },
        s.error
          ? h(
              "div",
              { className: "zm-error-bar" },
              h("span", { className: "zm-error-text" }, "刷新失败：" + s.error),
              h(
                "button",
                {
                  type: "button",
                  className: "zm-link-btn",
                  onClick: () => {
                    void loadFresh();
                  },
                },
                "重试"
              )
            )
          : null,
        s.items.map((item) =>
          h(FeedCard, { key: item.id, item: item, read: s.readIds.has(item.id) })
        ),
        h(
          "div",
          { className: "zm-list-footer" },
          s.loadingMore
            ? h("span", { className: "zm-footer-text" }, "加载中…")
            : s.loadMoreError
              ? h(
                  "button",
                  {
                    type: "button",
                    className: "zm-link-btn",
                    onClick: () => {
                      void loadMore();
                    },
                  },
                  "加载失败，点击重试"
                )
              : s.nextUrl
                ? h(
                    "button",
                    {
                      type: "button",
                      className: "zm-link-btn",
                      onClick: () => {
                        void loadMore();
                      },
                    },
                    "加载更多"
                  )
                : h("span", { className: "zm-footer-text" }, "没有更多了")
        )
      );
    }
    return h("div", { className: "zm-content" }, body);
  }

  function SearchView() {
    const s = useStore();
    const [input, setInput] = useState(s.searchQuery || "");
    const inputRef = useRef(null);
    useEffect(() => {
      if (inputRef.current) {
        try {
          inputRef.current.focus();
        } catch (e) {
          /* 忽略聚焦失败 */
        }
      }
    }, []);
    const submit = () => {
      const q = input.trim();
      if (!q || s.searchLoading) return;
      void runSearch(q);
    };
    const items = s.searchItems;
    const empty = items.length === 0;
    let body;
    if (s.searchLoading) {
      body = h("div", { className: "zm-state" }, "搜索中…");
    } else if (!s.searchQuery) {
      body = h("div", { className: "zm-state" }, "输入关键词搜索知乎回答和文章");
    } else if (empty && s.searchError) {
      body = h(
        "div",
        { className: "zm-state" },
        h("div", { className: "zm-state-text" }, s.searchError),
        h(
          "div",
          { className: "zm-state-actions" },
          s.searchNeedLogin
            ? h(
                "button",
                {
                  type: "button",
                  className: "zm-btn zm-btn-primary",
                  onClick: () => ctx.ui.openSettings("settings"),
                },
                "去设置登录"
              )
            : null,
          h(
            "button",
            {
              type: "button",
              className: "zm-btn",
              onClick: submit,
            },
            "重试"
          )
        )
      );
    } else if (empty) {
      body = h("div", { className: "zm-state" }, "没有找到相关内容");
    } else {
      body = h(
        "div",
        {
          className: "zm-list",
          onScroll: (event) => {
            const el = event.currentTarget;
            if (!s.searchNextUrl || s.searchLoading || s.searchLoadingMore) return;
            if (el.scrollHeight - el.scrollTop - el.clientHeight < LIST_LOAD_MORE_PX) {
              void loadSearchMore();
            }
          },
        },
        items.map((item) =>
          h(FeedCard, {
            key: item.id,
            item: item,
            read: s.readIds.has(item.id),
            source: "search",
          })
        ),
        h(
          "div",
          { className: "zm-list-footer" },
          s.searchLoadingMore
            ? h("span", { className: "zm-footer-text" }, "加载中…")
            : s.searchError
              ? [
                  h("span", { key: "err", className: "zm-footer-text" }, s.searchError),
                  s.searchNeedLogin
                    ? h(
                        "button",
                        {
                          key: "settings",
                          type: "button",
                          className: "zm-link-btn",
                          onClick: () => ctx.ui.openSettings("settings"),
                        },
                        "去设置登录"
                      )
                    : h(
                        "button",
                        {
                          key: "retry",
                          type: "button",
                          className: "zm-link-btn",
                          onClick: () => {
                            void loadSearchMore();
                          },
                        },
                        "重试"
                      ),
                ]
              : s.searchNextUrl
                ? h(
                    "button",
                    {
                      type: "button",
                      className: "zm-link-btn",
                      onClick: () => {
                        void loadSearchMore();
                      },
                    },
                    "加载更多"
                  )
                : h("span", { className: "zm-footer-text" }, "没有更多了")
        )
      );
    }
    return h(
      "div",
      { className: "zm-search" },
      h(
        "div",
        { className: "zm-search-bar" },
        h("input", {
          ref: inputRef,
          type: "search",
          className: "zm-input zm-search-input",
          placeholder: "搜索知乎回答和文章",
          "aria-label": "搜索知乎",
          value: input,
          onChange: (event) => setInput(event.target.value),
          onKeyDown: (event) => {
            if (event.key === "Enter") {
              if (
                event.isComposing ||
                (event.nativeEvent && event.nativeEvent.isComposing) ||
                event.keyCode === 229
              ) {
                return;
              }
              event.preventDefault();
              submit();
            }
          },
        }),
        h(
          "button",
          {
            type: "button",
            className: "zm-btn zm-btn-primary zm-search-btn",
            disabled: s.searchLoading || !input.trim(),
            onClick: submit,
          },
          s.searchLoading ? "搜索中…" : "搜索"
        ),
        h(
          "button",
          {
            type: "button",
            className: "zm-btn zm-search-btn",
            onClick: closeSearch,
          },
          "返回"
        )
      ),
      body
    );
  }

  function Avatar({ src, name, size }) {
    const resolved = proxiedImageUrl(src);
    const [failed, setFailed] = useState(false);
    const className = "zm-avatar" + (size === "sm" ? " zm-avatar-sm" : size === "lg" ? " zm-avatar-lg" : "");
    const initial = (name || "?").trim().charAt(0) || "?";
    useEffect(() => {
      setFailed(false);
    }, [resolved]);
    return h(
      "span",
      { className: className, "aria-hidden": true },
      !resolved || failed ? h("span", { className: "zm-avatar-fallback" }, initial) : null,
      resolved && !failed
        ? h("img", {
            className: "zm-avatar-img",
            src: resolved,
            alt: "",
            loading: "lazy",
            referrerPolicy: "no-referrer",
            onError: () => setFailed(true),
          })
        : null
    );
  }

  function UserCard({ card, onClose, onRetry }) {
    const seed = card.seed || {};
    const profile = card.profile || null;
    const name = (profile && profile.name) || seed.name || "用户";
    const headline = (profile && profile.headline) || seed.headline || "";
    const avatar = (profile && profile.avatar) || seed.avatar || "";
    const description = profile && profile.description ? profile.description : "";
    const urlToken = (profile && profile.urlToken) || seed.urlToken || "";
    const [copyMessage, setCopyMessage] = useState("");
    const handleCopy = async () => {
      const link = "https://www.zhihu.com/people/" + encodeURIComponent(urlToken);
      const ok = await copyText(link);
      setCopyMessage(ok ? "已复制主页链接" : "复制失败，请手动复制：" + link);
    };
    return h(
      "div",
      {
        className: "zm-user-mask",
        onClick: (event) => {
          if (event.target === event.currentTarget) onClose();
        },
      },
      h(
        "div",
        { className: "zm-user-card", role: "dialog", "aria-label": "用户资料" },
        h(
          "button",
          { type: "button", className: "zm-user-close", title: "关闭资料卡", "aria-label": "关闭资料卡", onClick: onClose },
          "✕"
        ),
        h(
          "div",
          { className: "zm-user-head" },
          h(Avatar, { src: avatar, name: name, size: "lg" }),
          h(
            "div",
            { className: "zm-user-info" },
            h(
              "div",
              { className: "zm-user-name", title: name },
              name + (profile && profile.isOrg ? "（机构号）" : "")
            ),
            headline ? h("div", { className: "zm-user-headline" }, headline) : null
          )
        ),
        card.status === "loading" ? h("div", { className: "zm-user-hint" }, "正在加载用户资料…") : null,
        card.status === "error"
          ? h(
              "div",
              { className: "zm-user-error" },
              h("span", null, card.error || "用户资料加载失败"),
              h("button", { type: "button", className: "zm-link-btn", onClick: onRetry }, "重试")
            )
          : null,
        card.status === "unavailable"
          ? h("div", { className: "zm-user-hint" }, "评论里没有该用户的页面标识，仅显示已有资料")
          : null,
        description ? h("div", { className: "zm-user-desc" }, description) : null,
        profile
          ? h(
              "div",
              { className: "zm-user-stats" },
              h("span", null, "赞同 " + formatCount(profile.voteup)),
              h("span", null, "回答 " + formatCount(profile.answers)),
              h("span", null, "文章 " + formatCount(profile.articles)),
              h("span", null, "关注者 " + formatCount(profile.followers))
            )
          : null,
        urlToken
          ? h(
              "div",
              { className: "zm-user-actions" },
              h(
                "button",
                {
                  type: "button",
                  className: "zm-btn",
                  onClick: () => {
                    void handleCopy();
                  },
                },
                "复制主页链接"
              )
            )
          : null,
        copyMessage ? h("div", { className: "zm-user-copy" }, copyMessage) : null
      )
    );
  }

  function CommentItem({ comment, onOpenUser, depth }) {
    const aliveRef = useRef(true);
    const repliesBusyRef = useRef(false);
    const rootRef = useRef(null);
    const [probe, setProbe] = useState(null); // null | { status: "has" | "none" | "error", count }
    const [replies, setReplies] = useState({
      open: false,
      status: "idle", // idle | loading | ready | error | empty
      items: [],
      hasMore: false,
      nextOffset: 0,
      loadingMore: false,
      error: "",
      needLogin: false,
    });
    const html = useMemo(() => {
      let out = injectEmojiIntoHtml(
        sanitizeArticleHtml(comment.contentHtml, {
          imageLinks: true,
          imageAlt: t("评论图片"),
          resolveImage: proxiedImageUrl,
        }),
        { resolveImage: proxiedImageUrl }
      );
      if (out.indexOf("zm-comment-inline-image") !== -1) out = out.replace(/\[图片\]/g, "");
      return out;
    }, [comment.contentHtml]);

    useEffect(() => {
      aliveRef.current = true;
      return () => {
        aliveRef.current = false;
      };
    }, []);

    // 回复数未知时，等评论进入可视区再探测是否有回复（避免一次性轰炸接口）
    useEffect(() => {
      if (depth || comment.replyKnown) return undefined;
      const key = String(comment.id);
      const cached = replyProbeCache.get(key);
      if (cached) {
        setProbe(cached);
        return undefined;
      }
      let cancelled = false;
      const run = () => {
        void probeReplies(comment.id)
          .then((verdict) => {
            if (!cancelled && aliveRef.current) setProbe(verdict);
          })
          .catch(() => {
            if (!cancelled && aliveRef.current) setProbe({ status: "error", count: null });
          });
      };
      const el = rootRef.current;
      if (!el || typeof IntersectionObserver === "undefined") {
        run();
        return () => {
          cancelled = true;
        };
      }
      const io = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            io.disconnect();
            run();
          }
        },
        { root: null, rootMargin: "150px 0px" }
      );
      io.observe(el);
      return () => {
        cancelled = true;
        io.disconnect();
      };
    }, [comment.id, comment.replyKnown, depth]);

    const loadRepliesFirst = async () => {
      if (repliesBusyRef.current) return;
      repliesBusyRef.current = true;
      setReplies((prev) => Object.assign({}, prev, { open: true, status: "loading", error: "", needLogin: false }));
      try {
        const res = await fetchChildComments(comment.id, 0);
        if (!aliveRef.current) return;
        if (res.ok) {
          const rawCount = rawCommentList(res.json).length;
          const list = extractComments(res.json);
          if (list.length === 0) {
            // 没有回复：直接收起并隐藏「查看回复」按钮
            replyProbeCache.set(String(comment.id), { status: "none", count: 0 });
            setProbe({ status: "none", count: 0 });
            setReplies({
              open: false,
              status: "empty",
              items: [],
              hasMore: false,
              nextOffset: 0,
              loadingMore: false,
              error: "",
              needLogin: false,
            });
            return;
          }
          const existingProbe = replyProbeCache.get(String(comment.id));
          const hasCount =
            existingProbe && existingProbe.status === "has" ? existingProbe.count : probe && probe.status === "has" ? probe.count : null;
          const verdict = { status: "has", count: hasCount };
          replyProbeCache.set(String(comment.id), verdict);
          setProbe(verdict);
          setReplies({
            open: true,
            status: "ready",
            items: list,
            hasMore: !commentsEnded(res.json) && rawCount > 0,
            nextOffset: rawCount,
            loadingMore: false,
            error: "",
            needLogin: false,
          });
        } else {
          setReplies({
            open: true,
            status: "error",
            items: [],
            hasMore: false,
            nextOffset: 0,
            loadingMore: false,
            error: res.message,
            needLogin: !!res.needLogin,
          });
        }
      } finally {
        repliesBusyRef.current = false;
      }
    };

    const loadRepliesMore = async () => {
      if (repliesBusyRef.current || replies.loadingMore || !replies.hasMore) return;
      const offset = replies.nextOffset;
      repliesBusyRef.current = true;
      setReplies((prev) => Object.assign({}, prev, { loadingMore: true, error: "" }));
      try {
        const res = await fetchChildComments(comment.id, offset);
        if (!aliveRef.current) return;
        if (res.ok) {
          const rawCount = rawCommentList(res.json).length;
          const list = extractComments(res.json);
          const ended = commentsEnded(res.json) || rawCount === 0;
          setReplies((prev) => {
            const seen = new Set(prev.items.map((c) => c.id));
            const fresh = list.filter((c) => !seen.has(c.id));
            return Object.assign({}, prev, {
              items: prev.items.concat(fresh),
              hasMore: !ended && fresh.length > 0,
              nextOffset: offset + rawCount,
              loadingMore: false,
              error: "",
              needLogin: false,
            });
          });
        } else {
          setReplies((prev) =>
            Object.assign({}, prev, {
              loadingMore: false,
              error: res.message,
              needLogin: !!res.needLogin,
            })
          );
        }
      } finally {
        repliesBusyRef.current = false;
      }
    };

    const toggleReplies = () => {
      if (replies.status === "empty") return;
      if (replies.open) {
        setReplies((prev) => Object.assign({}, prev, { open: false }));
        return;
      }
      if (replies.status === "idle" || replies.status === "error") {
        void loadRepliesFirst();
        return;
      }
      setReplies((prev) => Object.assign({}, prev, { open: true }));
    };

    const openAuthor = () => {
      if (!onOpenUser) return;
      onOpenUser({
        name: comment.author,
        headline: comment.authorHeadline,
        avatar: comment.authorAvatarLarge || comment.authorAvatar,
        urlToken: comment.authorToken,
      });
    };

    let repliesNode = null;
    if (replies.open) {
      let content;
      if (replies.status === "loading") {
        content = [h("div", { key: "loading", className: "zm-comments-hint" }, "回复加载中…")];
      } else if (replies.status === "error") {
        content = [
          h("div", { key: "error", className: "zm-comments-error" }, replies.error),
          h(
            "div",
            { key: "actions", className: "zm-comments-actions" },
            h(
              "button",
              {
                type: "button",
                className: "zm-btn",
                onClick: () => {
                  void loadRepliesFirst();
                },
              },
              "重试"
            ),
            replies.needLogin
              ? h(
                  "button",
                  {
                    type: "button",
                    className: "zm-btn zm-btn-primary",
                    onClick: () => ctx.ui.openSettings("settings"),
                  },
                  "去设置登录"
                )
              : null
          ),
        ];
      } else {
        content = [];
        if (replies.items.length === 0) {
          content.push(h("div", { key: "empty", className: "zm-comments-empty" }, "还没有回复"));
        }
        for (const reply of replies.items) {
          content.push(
            h(CommentItem, { key: reply.id, comment: reply, onOpenUser: onOpenUser, depth: 1 })
          );
        }
        if (replies.error) {
          content.push(h("div", { key: "more-error", className: "zm-comments-error" }, replies.error));
        }
        if (replies.items.length > 0 || replies.hasMore) {
          content.push(
            h(
              "div",
              { key: "footer", className: "zm-replies-footer" },
              replies.loadingMore
                ? h("span", { className: "zm-footer-text" }, "加载中…")
                : replies.hasMore
                  ? h(
                      "button",
                      {
                        type: "button",
                        className: "zm-link-btn",
                        onClick: () => {
                          void loadRepliesMore();
                        },
                      },
                      replies.error ? "点击重试" : "加载更多回复"
                    )
                  : h("span", { className: "zm-footer-text" }, "没有更多回复了")
            )
          );
        }
      }
      repliesNode = h("div", { className: "zm-replies" }, content);
    }

    // 是否有回复：优先用接口自带的计数字段/预览数组；都没有时看探测结果；
    // 探测进行中不显示按钮（避免无回复评论闪现「查看回复」）；探测失败才回退为通用按钮。
    let hasReplies = false;
    let toggleCount = 0;
    let probeReady = true;
    if (comment.replyKnown) {
      hasReplies = comment.replyCount > 0;
      if (comment.replyExact && comment.replyCount > 0) toggleCount = comment.replyCount;
    } else if (probe) {
      if (probe.status === "has") {
        hasReplies = true;
        if (probe.count != null && probe.count > 0) toggleCount = probe.count;
      } else if (probe.status === "error") {
        hasReplies = true;
      } else {
        hasReplies = false;
      }
    } else {
      probeReady = false;
    }
    const showReplyToggle = !depth && replies.status !== "empty" && probeReady && hasReplies;
    const replyLabel = replies.open
      ? "收起回复"
      : toggleCount > 0
        ? "查看回复（" + formatCount(toggleCount) + "）"
        : "查看回复";
    const commentImages = (Array.isArray(comment.images) ? comment.images : [])
      .map((url) => ({ original: normalizeImageUrl(url), resolved: proxiedImageUrl(url) }))
      .filter((entry) => entry.original && entry.resolved);

    return h(
      "div",
      { className: "zm-comment" + (depth ? " is-reply" : ""), ref: rootRef },
      onOpenUser
        ? h(
            "button",
            {
              type: "button",
              className: "zm-comment-avatar-btn",
              title: "查看用户",
              "aria-label": "查看用户 " + comment.author,
              onClick: openAuthor,
            },
            h(Avatar, { src: comment.authorAvatar, name: comment.author, size: depth ? "sm" : "md" })
          )
        : h(Avatar, { src: comment.authorAvatar, name: comment.author, size: depth ? "sm" : "md" }),
      h(
        "div",
        { className: "zm-comment-main" },
        h(
          "div",
          { className: "zm-comment-meta" },
          h(
            "button",
            {
              type: "button",
              className: "zm-comment-author",
              title: "查看用户",
              onClick: openAuthor,
            },
            comment.author
          ),
          comment.replyTo
            ? h("span", { className: "zm-comment-replyto" }, "回复 @" + comment.replyTo)
            : null,
          comment.likes > 0
            ? h("span", { className: "zm-comment-likes" }, "赞 " + formatCount(comment.likes))
            : null
        ),
        html
          ? h("div", {
              className: "zm-comment-body",
              onClick: handleContentImageClick,
              dangerouslySetInnerHTML: { __html: html },
            })
          : null,
        commentImages.length > 0
          ? h(
              "div",
              { className: "zm-comment-images", onClick: handleContentImageClick },
              commentImages.map((entry) =>
                h("img", {
                  key: entry.original,
                  src: entry.resolved,
                  "data-zm-src": entry.original,
                  alt: "评论图片",
                  loading: "lazy",
                  referrerPolicy: "no-referrer",
                  onError: (event) => {
                    event.currentTarget.style.display = "none";
                  },
                })
              )
            )
          : null,
        showReplyToggle
          ? h(
              "button",
              {
                type: "button",
                className: "zm-reply-toggle",
                onClick: toggleReplies,
              },
              replyLabel
            )
          : null,
        repliesNode
      )
    );
  }

  function ReaderView({ item, fontSize }) {
    const aliveRef = useRef(true);
    const commentsBusyRef = useRef(false);
    const [comments, setComments] = useState({
      status: "idle", // idle | loading | ready | error
      items: [],
      hasMore: false,
      nextOffset: 0,
      loadingMore: false,
      error: "",
      needLogin: false,
    });
    const userReqRef = useRef(0);
    const [userCard, setUserCard] = useState(null);
    const html = useMemo(
      () =>
        sanitizeArticleHtml(item && typeof item.contentHtml === "string" ? item.contentHtml : "", {
          resolveImage: proxiedImageUrl,
        }),
      [item && typeof item.contentHtml === "string" ? item.contentHtml : ""]
    );

    useEffect(() => {
      aliveRef.current = true;
      return () => {
        aliveRef.current = false;
      };
    }, []);

    const loadCommentsFirst = async () => {
      if (!item || commentsBusyRef.current) return;
      commentsBusyRef.current = true;
      setComments((prev) => Object.assign({}, prev, { status: "loading", error: "", needLogin: false }));
      try {
        const res = await fetchComments(item.id, 0, item.kind);
        if (!aliveRef.current) return;
        if (res.ok) {
          const rawCount = rawCommentList(res.json).length;
          const list = extractComments(res.json);
          setComments({
            status: "ready",
            items: list,
            hasMore: !commentsEnded(res.json) && rawCount > 0,
            nextOffset: rawCount,
            loadingMore: false,
            error: "",
            needLogin: false,
          });
        } else {
          setComments({
            status: "error",
            items: [],
            hasMore: false,
            nextOffset: 0,
            loadingMore: false,
            error: res.message,
            needLogin: !!res.needLogin,
          });
        }
      } finally {
        commentsBusyRef.current = false;
      }
    };

    const loadCommentsMore = async () => {
      if (!item || commentsBusyRef.current || comments.loadingMore || !comments.hasMore) return;
      const offset = comments.nextOffset;
      commentsBusyRef.current = true;
      setComments((prev) => Object.assign({}, prev, { loadingMore: true, error: "" }));
      try {
        const res = await fetchComments(item.id, offset, item.kind);
        if (!aliveRef.current) return;
        if (res.ok) {
          const rawCount = rawCommentList(res.json).length;
          const list = extractComments(res.json);
          const ended = commentsEnded(res.json) || rawCount === 0;
          setComments((prev) => {
            const seen = new Set(prev.items.map((c) => c.id));
            const fresh = list.filter((c) => !seen.has(c.id));
            return Object.assign({}, prev, {
              items: prev.items.concat(fresh),
              hasMore: !ended && fresh.length > 0,
              nextOffset: offset + rawCount,
              loadingMore: false,
              error: "",
              needLogin: false,
            });
          });
        } else {
          setComments((prev) =>
            Object.assign({}, prev, {
              loadingMore: false,
              error: res.message,
              needLogin: !!res.needLogin,
            })
          );
        }
      } finally {
        commentsBusyRef.current = false;
      }
    };

    const openUserCard = (author) => {
      const seed = {
        name: (author && author.name) || "用户",
        headline: (author && author.headline) || "",
        avatar: (author && author.avatar) || "",
        urlToken: (author && author.urlToken) || "",
      };
      const reqId = ++userReqRef.current;
      if (!seed.urlToken) {
        setUserCard({ seed: seed, status: "unavailable", profile: null, error: "" });
        return;
      }
      setUserCard({ seed: seed, status: "loading", profile: null, error: "" });
      void fetchMemberProfile(seed.urlToken).then((res) => {
        if (!aliveRef.current || reqId !== userReqRef.current) return;
        if (res.ok) setUserCard({ seed: seed, status: "ready", profile: res.profile, error: "" });
        else setUserCard({ seed: seed, status: "error", profile: null, error: res.message });
      });
    };

    const closeUserCard = () => {
      userReqRef.current += 1;
      setUserCard(null);
    };

    const retryUserCard = () => {
      if (userCard && userCard.seed) openUserCard(userCard.seed);
    };

    if (!item) {
      return h(
        "div",
        { className: "zm-reader" },
        h(
          "div",
          { className: "zm-reader-bar" },
          h(
            "button",
            { type: "button", className: "zm-back-btn", onClick: closeReader },
            "← 返回"
          )
        ),
        h("div", { className: "zm-state" }, "这篇文章已不在当前列表中")
      );
    }

    let commentsNode;
    if (comments.status === "idle") {
      commentsNode = h(
        "section",
        { className: "zm-comments" },
        item.comment > 0
          ? h(
              "button",
              {
                type: "button",
                className: "zm-btn",
                onClick: () => {
                  void loadCommentsFirst();
                },
              },
              "查看评论（" + formatCount(item.comment) + "）"
            )
          : h("div", { className: "zm-comments-empty" }, "还没有评论")
      );
    } else if (comments.status === "loading") {
      commentsNode = h(
        "section",
        { className: "zm-comments" },
        h("div", { className: "zm-comments-hint" }, "评论加载中…")
      );
    } else if (comments.status === "error") {
      commentsNode = h(
        "section",
        { className: "zm-comments" },
        h("div", { className: "zm-comments-error" }, comments.error),
        h(
          "div",
          { className: "zm-comments-actions" },
          h(
            "button",
            {
              type: "button",
              className: "zm-btn",
              onClick: () => {
                void loadCommentsFirst();
              },
            },
            "重试"
          ),
          comments.needLogin
            ? h(
                "button",
                {
                  type: "button",
                  className: "zm-btn zm-btn-primary",
                  onClick: () => ctx.ui.openSettings("settings"),
                },
                "去设置登录"
              )
            : null
        )
      );
    } else {
      commentsNode = h(
        "section",
        { className: "zm-comments" },
        h(
          "div",
          { className: "zm-comments-head" },
          "评论（已加载 " +
            comments.items.length +
            (item.comment > 0 ? " / " + formatCount(item.comment) : "") +
            "）"
        ),
        comments.items.length === 0
          ? h("div", { className: "zm-comments-empty" }, "还没有评论")
          : comments.items.map((comment) =>
              h(CommentItem, { key: comment.id, comment: comment, onOpenUser: openUserCard })
            ),
        comments.error ? h("div", { className: "zm-comments-error" }, comments.error) : null,
        comments.items.length > 0 || comments.hasMore
          ? h(
              "div",
              { className: "zm-comments-footer" },
              comments.loadingMore
                ? h("span", { className: "zm-footer-text" }, "加载中…")
                : comments.hasMore
                  ? h(
                      "button",
                      {
                        type: "button",
                        className: "zm-link-btn",
                        onClick: () => {
                          void loadCommentsMore();
                        },
                      },
                      comments.error ? "点击重试" : "加载更多评论"
                    )
                  : h("span", { className: "zm-footer-text" }, "没有更多评论了")
            )
          : null
      );
    }

    return h(
      "div",
      { className: "zm-reader" },
      h(
        "div",
        { className: "zm-reader-bar" },
        h(
          "button",
          { type: "button", className: "zm-back-btn", onClick: closeReader },
          "← 返回"
        ),
        h("span", { className: "zm-reader-bar-title" }, item.questionTitle)
      ),
      h(
        "div",
        { className: "zm-reader-scroll" },
        h("h1", { className: "zm-reader-title" }, item.questionTitle),
        h(
          "div",
          { className: "zm-reader-meta" },
          h(
            "span",
            { className: "zm-reader-author", title: item.headline || item.author },
            item.author
          ),
          h("span", null, "赞同 " + formatCount(item.voteup)),
          h("span", null, "评论 " + formatCount(item.comment)),
          item.createdAt
            ? h(
                "span",
                { className: "zm-reader-time", title: formatDateTime(item.createdAt) },
                "发布于 " + formatDate(item.createdAt)
              )
            : null,
          item.updatedAt && (!item.createdAt || item.updatedAt - item.createdAt > 60)
            ? h(
                "span",
                { className: "zm-reader-time", title: formatDateTime(item.updatedAt) },
                "编辑于 " + formatDate(item.updatedAt)
              )
            : null
        ),
        html
          ? h("div", {
              className: "zm-article-body",
              style: { fontSize: String(fontSize || DEFAULT_SETTINGS.fontSize) + "px" },
              onClick: handleContentImageClick,
              dangerouslySetInnerHTML: { __html: html },
            })
          : h("div", { className: "zm-state" }, "正文暂时无法解析，请返回列表重试"),
        h("div", { className: "zm-reader-end" }, "— 完 —"),
        commentsNode
      ),
      userCard
        ? h(UserCard, { card: userCard, onClose: closeUserCard, onRetry: retryUserCard })
        : null
    );
  }

  function SettingsPanel() {
    const s = useStore();
    const [cookieInput, setCookieInput] = useState("");
    const [authBusy, setAuthBusy] = useState(false);
    const [authMessage, setAuthMessage] = useState(null); // { kind: "ok" | "error" | "info", text }
    const [titleDraft, setTitleDraft] = useState(DEFAULT_SETTINGS.stealthTitle);
    const [titleMessage, setTitleMessage] = useState("");
    const [cacheMessage, setCacheMessage] = useState("");
    const [ballStyleMessage, setBallStyleMessage] = useState("");
    const syncedRef = useRef(false);

    useEffect(() => {
      if (!s.hydrated || syncedRef.current) return;
      syncedRef.current = true;
      setTitleDraft(state.settings.stealthTitle || DEFAULT_SETTINGS.stealthTitle);
    }, [s.hydrated]);

    const loggedIn = !!(state.auth && state.auth.cookie);
    let statusText;
    if (!loggedIn) statusText = "未登录 · 当前为匿名推荐";
    else if (state.auth.userName) statusText = "已登录：" + state.auth.userName;
    else statusText = "已登录";

    const handleSaveCookie = async () => {
      const cookie = cookieInput.trim();
      if (!cookie) {
        setAuthMessage({ kind: "error", text: "请先粘贴浏览器里的 Cookie" });
        return;
      }
      if (authBusy) return;
      setAuthBusy(true);
      setAuthMessage(null);
      try {
        const test = await saveCookie(cookie);
        if (test.ok) {
          setCookieInput("");
          setAuthMessage({ kind: "ok", text: "登录有效：" + test.name + "，已切换为账号推荐" });
        } else {
          setAuthMessage({ kind: "error", text: test.message });
        }
      } catch (e) {
        setAuthMessage({ kind: "error", text: (e && e.message) || "测试登录失败" });
      } finally {
        setAuthBusy(false);
      }
    };

    const handleLogout = async () => {
      if (authBusy) return;
      setAuthBusy(true);
      setAuthMessage(null);
      try {
        await logout();
        setCookieInput("");
        setAuthMessage({ kind: "info", text: "已退出登录，当前为匿名推荐" });
      } catch (e) {
        setAuthMessage({ kind: "error", text: (e && e.message) || "退出登录失败" });
      } finally {
        setAuthBusy(false);
      }
    };

    const handleSaveTitle = () => {
      applySettings({ stealthTitle: titleDraft });
      setTitleDraft(state.settings.stealthTitle);
      setTitleMessage("已保存");
    };

    const handleClearCache = async () => {
      await clearCache();
      setCacheMessage("已清空推荐缓存和已读记录");
    };

    const handleToggleFilterAds = (enabled) => {
      applySettings({ filterAds: enabled });
      void resetFeedForFilterChange();
    };

    const updateDockMode = (mode) => {
      applySettings({
        ball: {
          rx: state.settings.ball.rx,
          ry: state.settings.ball.ry,
          dock: state.settings.ball.dock,
          dockMode: normalizeDockMode(mode),
        },
      });
    };

    const updateBallStyle = (patch) => {
      setBallStyleMessage("");
      applySettings({ ballStyle: Object.assign({}, state.settings.ballStyle, patch) });
    };

    const resetBallStyle = () => {
      applySettings({ ballStyle: Object.assign({}, BALL_STYLE_DEFAULTS) });
      setBallStyleMessage("已恢复默认外观");
    };

    return h(
      "div",
      { className: "zm-settings" },
      h(
        "section",
        { className: "zm-set-section" },
        h("h3", { className: "zm-set-title" }, "知乎登录（账号推荐）"),
        h(
          "p",
          { className: "zm-set-desc" },
          "插件没有内置浏览器，登录需要在浏览器里完成：先在浏览器登录 zhihu.com，按 F12 打开开发者工具 → Network（网络）→ 点任意一条 zhihu.com 请求 → 复制请求头里 Cookie 的整串内容，粘到下面。登录后推荐会按你的账号兴趣生成；不填或失效时自动使用匿名推荐。"
        ),
        h(
          "p",
          { className: "zm-set-warn" },
          "Cookie 等同账号凭据，仅保存在本次运行的内存中（不写入插件存储，退出插件或重启后自动失效），且只发送给 api.zhihu.com；公用电脑请用完点「退出登录」清除。"
        ),
        h(
          "div",
          { className: "zm-set-row" },
          h("input", {
            type: "password",
            className: "zm-input",
            value: cookieInput,
            placeholder: "粘贴 Cookie（至少包含 z_c0）",
            autoComplete: "off",
            spellCheck: false,
            onChange: (event) => setCookieInput(event.target.value),
          })
        ),
        h(
          "div",
          { className: "zm-set-row zm-set-actions" },
          h(
            "button",
            {
              type: "button",
              className: "zm-btn zm-btn-primary",
              disabled: authBusy,
              onClick: () => {
                void handleSaveCookie();
              },
            },
            authBusy ? "测试中…" : "保存并测试"
          ),
          h(
            "button",
            {
              type: "button",
              className: "zm-btn",
              disabled: authBusy || !loggedIn,
              onClick: () => {
                void handleLogout();
              },
            },
            "退出登录"
          )
        ),
        h(
          "div",
          { className: "zm-set-status" },
          h("span", { className: "zm-set-status-dot" + (loggedIn ? " is-on" : "") }),
          h("span", null, statusText)
        ),
        authMessage
          ? h(
              "div",
              {
                className:
                  "zm-set-msg" +
                  (authMessage.kind === "error" ? " is-error" : authMessage.kind === "ok" ? " is-ok" : ""),
              },
              authMessage.text
            )
          : null
      ),
      h(
        "section",
        { className: "zm-set-section" },
        h("h3", { className: "zm-set-title" }, "阅读"),
        h(
          "div",
          { className: "zm-set-row zm-set-inline" },
          h("label", { className: "zm-set-label", htmlFor: "zm-font-size" }, "正文字号"),
          h(
            "select",
            {
              id: "zm-font-size",
              className: "zm-select",
              value: String(state.settings.fontSize),
              onChange: (event) => applySettings({ fontSize: Number(event.target.value) }),
            },
            FONT_SIZES.map((size) => h("option", { key: size, value: String(size) }, size + " px"))
          )
        )
      ),
      h(
        "section",
        { className: "zm-set-section" },
        h("h3", { className: "zm-set-title" }, "悬浮球外观"),
        h(
          "p",
          { className: "zm-set-desc" },
          "改完立即生效并自动保存；强调色用于边缘流光、外发光和球体淡光。"
        ),
        h(
          "div",
          { className: "zm-set-row zm-set-inline" },
          h("span", { className: "zm-set-label" }, "强调色"),
          h("input", {
            type: "color",
            className: "zm-color-input",
            value: state.settings.ballStyle.accent,
            title: "自定义强调色",
            "aria-label": "自定义强调色",
            onChange: (event) => updateBallStyle({ accent: event.target.value }),
          }),
          h(
            "div",
            { className: "zm-swatches" },
            BALL_ACCENT_PRESETS.map((preset) =>
              h(
                "button",
                {
                  key: preset.hex,
                  type: "button",
                  className:
                    "zm-swatch" + (state.settings.ballStyle.accent === preset.hex ? " is-active" : ""),
                  style: { background: preset.hex },
                  title: t(preset.label) + " " + preset.hex,
                  "aria-label": t(preset.label),
                  "aria-pressed": state.settings.ballStyle.accent === preset.hex ? "true" : "false",
                  onClick: () => updateBallStyle({ accent: preset.hex }),
                }
              )
            )
          )
        ),
        h(
          "div",
          { className: "zm-set-row zm-set-inline" },
          h("label", { className: "zm-set-label", htmlFor: "zm-ball-ring" }, "边缘流光"),
          h(
            "select",
            {
              id: "zm-ball-ring",
              className: "zm-select",
              value: state.settings.ballStyle.ring,
              onChange: (event) => updateBallStyle({ ring: event.target.value }),
            },
            [
              ["off", "关闭"],
              ["slow", "慢速"],
              ["normal", "中速"],
              ["fast", "快速"],
            ].map((opt) => h("option", { key: opt[0], value: opt[0] }, opt[1]))
          ),
          h("label", { className: "zm-set-label", htmlFor: "zm-ball-glow" }, "外发光"),
          h(
            "select",
            {
              id: "zm-ball-glow",
              className: "zm-select",
              value: state.settings.ballStyle.glow,
              onChange: (event) => updateBallStyle({ glow: event.target.value }),
            },
            [
              ["off", "关闭"],
              ["low", "弱"],
              ["medium", "中"],
              ["high", "强"],
            ].map((opt) => h("option", { key: opt[0], value: opt[0] }, opt[1]))
          )
        ),
        h(
          "div",
          { className: "zm-set-row zm-set-inline" },
          h("label", { className: "zm-set-label", htmlFor: "zm-ball-shadow" }, "阴影"),
          h(
            "select",
            {
              id: "zm-ball-shadow",
              className: "zm-select",
              value: state.settings.ballStyle.shadow,
              onChange: (event) => updateBallStyle({ shadow: event.target.value }),
            },
            [
              ["off", "无"],
              ["low", "轻"],
              ["medium", "中"],
              ["high", "重"],
            ].map((opt) => h("option", { key: opt[0], value: opt[0] }, opt[1]))
          ),
          h("label", { className: "zm-set-label", htmlFor: "zm-ball-size" }, "尺寸"),
          h(
            "select",
            {
              id: "zm-ball-size",
              className: "zm-select",
              value: String(state.settings.ballStyle.size),
              onChange: (event) => updateBallStyle({ size: Number(event.target.value) }),
            },
            [
              [30, "小 30px"],
              [34, "标准 34px"],
              [38, "大 38px"],
              [44, "特大 44px"],
            ].map((opt) => h("option", { key: opt[0], value: String(opt[0]) }, opt[1]))
          )
        ),
        h(
          "div",
          { className: "zm-set-row zm-set-inline" },
          h("label", { className: "zm-set-label", htmlFor: "zm-ball-opacity" }, "不透明度"),
          h("input", {
            id: "zm-ball-opacity",
            type: "range",
            className: "zm-range",
            min: 40,
            max: 100,
            step: 1,
            value: state.settings.ballStyle.opacity,
            "aria-valuetext": state.settings.ballStyle.opacity + "%",
            onChange: (event) => updateBallStyle({ opacity: Number(event.target.value) }),
          }),
          h("span", { className: "zm-set-inline-msg" }, state.settings.ballStyle.opacity + "%"),
          h("button", { type: "button", className: "zm-btn", onClick: resetBallStyle }, "恢复默认外观"),
          ballStyleMessage ? h("span", { className: "zm-set-inline-msg" }, ballStyleMessage) : null
        ),
        h(
          "div",
          { className: "zm-set-row zm-set-inline" },
          h("label", { className: "zm-set-label", htmlFor: "zm-ball-dock" }, "靠边收缩"),
          h(
            "select",
            {
              id: "zm-ball-dock",
              className: "zm-select",
              value: normalizeDockMode(state.settings.ball.dockMode),
              onChange: (event) => updateDockMode(event.target.value),
            },
            [
              ["none", "不收起"],
              ["half", "半隐"],
              ["bar", "全收（边缘竖条）"],
            ].map((opt) => h("option", { key: opt[0], value: opt[0] }, opt[1]))
          ),
          h("span", { className: "zm-set-inline-msg" }, "拖到屏幕左/右边缘松手时生效")
        )
      ),
      h(
        "section",
        { className: "zm-set-section" },
        h("h3", { className: "zm-set-title" }, "通用"),
        h(
          "div",
          { className: "zm-set-row zm-set-inline" },
          h(
            "label",
            { className: "zm-set-check", htmlFor: "zm-filter-ads" },
            h("input", {
              id: "zm-filter-ads",
              type: "checkbox",
              checked: state.settings.filterAds !== false,
              onChange: (event) => handleToggleFilterAds(event.target.checked),
            }),
            h("span", null, "过滤广告推文")
          ),
          h("span", { className: "zm-set-inline-msg" }, "关闭后刷新推荐可看到推广卡片")
        ),
        h(
          "div",
          { className: "zm-set-row zm-set-inline" },
          h("label", { className: "zm-set-label", htmlFor: "zm-stealth-title" }, "悬浮窗标题"),
          h("input", {
            id: "zm-stealth-title",
            type: "text",
            className: "zm-input zm-input-sm",
            value: titleDraft,
            maxLength: 20,
            placeholder: DEFAULT_SETTINGS.stealthTitle,
            onChange: (event) => {
              setTitleDraft(event.target.value);
              setTitleMessage("");
            },
          }),
          h(
            "button",
            {
              type: "button",
              className: "zm-btn",
              onClick: handleSaveTitle,
            },
            "保存"
          ),
          titleMessage ? h("span", { className: "zm-set-inline-msg" }, titleMessage) : null
        ),
        h(
          "div",
          { className: "zm-set-row zm-set-actions" },
          h(
            "button",
            {
              type: "button",
              className: "zm-btn",
              onClick: () => {
                void handleClearCache();
              },
            },
            "清空缓存"
          ),
          cacheMessage ? h("span", { className: "zm-set-inline-msg" }, cacheMessage) : null
        )
      )
    );
  }

  // ── 注册与生命周期 ────────────────────────────────────────────────────────

    ctx.ui.registerOverlay({ key: "widget", component: MoyuWidget });
  ctx.ui.registerSettingsSection({
    key: "settings",
    label: () => t("带薪知乎"),
    component: SettingsPanel,
  });
  ctx.ui.registerCommand({
    key: "toggle",
    title: () => t("工作笔记：显示/隐藏"),
    keywords: () => ["工作笔记", "摸鱼", "知乎", "推荐", "zhihu", "moyu"],
    run: togglePanel,
  });
  ctx.ui.registerCommand({
    key: "refresh",
    title: () => t("工作笔记：刷新推荐"),
    keywords: () => ["工作笔记", "摸鱼", "知乎", "推荐", "刷新", "zhihu", "moyu"],
    run: () => {
      if (!state.open) openPanel();
      void ensureInit().then(() => {
        void loadFresh();
      });
    },
  });

  void ensureInit();

  return () => {
    feedSeq += 1;
    searchSeq += 1;
    state.auth = null;
    if (persistTimer !== null) {
      clearTimeout(persistTimer);
      persistTimer = null;
    }
    if (state.hydrated && state.items.length > 0) persistFeed();
    listeners.clear();
  };
}
