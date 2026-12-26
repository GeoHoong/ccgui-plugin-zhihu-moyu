// 安全回归测试（模拟数据，不需要真实 Cookie / 网络）：
// 1) 登录验证失败不写入凭据；2) 登录只在内存、退出/重启不恢复；3) 旧明文 auth 清理；
// 4) 缩略图 / 正文图片 / 缓存恢复 / 放大预览只允许 https://*.zhimg.com/。
// 运行：pnpm build && pnpm test
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><html><body></body></html>", {
  url: "https://ccgui.local/",
  pretendToBeVisual: true,
});
const win = dom.window;
Object.defineProperty(win, "innerWidth", { value: 1200, configurable: true });
Object.defineProperty(win, "innerHeight", { value: 800, configurable: true });
for (const key of ["window", "document", "HTMLElement", "HTMLInputElement", "Node", "Event", "MouseEvent", "KeyboardEvent", "DOMParser", "getComputedStyle"]) {
  Object.defineProperty(globalThis, key, {
    value: key === "window" ? win : key === "getComputedStyle" ? win.getComputedStyle.bind(win) : win[key],
    configurable: true,
  });
}
Object.defineProperty(globalThis, "navigator", { value: win.navigator, configurable: true });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
if (typeof win.IntersectionObserver === "undefined") {
  win.IntersectionObserver = class {
    observe() {}
    disconnect() {}
    unobserve() {}
  };
}

const React = (await import("react")).default;
const { createRoot } = await import("react-dom/client");
const act = React.act;
const { default: activate } = await import("../main.js");

const GOOD_COOKIE = "z_c0=good; d_c0=test";
const BAD_COOKIE = "z_c0=bad; d_c0=test";
const SEARCH_RESPONSE = {
  data: [
    {
      type: "search_result",
      highlight: { title: "搜索<em>结果</em>", description: "搜索摘要" },
      object: {
        id: "s1",
        type: "answer",
        content: "<p>搜索正文</p>",
        voteup_count: 2,
        comment_count: 0,
        author: { name: "作者" },
        question: { title: "搜索结果" },
      },
    },
  ],
  paging: { is_end: true },
};

function clone(v) {
  return v === undefined ? undefined : JSON.parse(JSON.stringify(v));
}

function makeStorage(initial = {}) {
  const map = new Map();
  for (const [k, v] of Object.entries(initial)) {
    if (v !== undefined) map.set(k, clone(v));
  }
  const log = { set: [], delete: [], get: [] };
  return {
    map,
    log,
    api: {
      get: async (key) => {
        log.get.push(key);
        return map.has(key) ? clone(map.get(key)) : null;
      },
      set: async (key, value) => {
        log.set.push(key);
        map.set(key, clone(value));
      },
      delete: async (key) => {
        log.delete.push(key);
        map.delete(key);
      },
    },
  };
}

function makeTarget(id, title, extra = {}) {
  return {
    id,
    type: "answer",
    content: "<p>" + title + " 正文</p>",
    voteup_count: 3,
    comment_count: 0,
    excerpt: title + " 摘要",
    author: { name: "作者" },
    question: { title },
    created_time: 1700000000,
    updated_time: 1700003600,
    ...extra,
  };
}

function makeFeed(...targets) {
  return { dataV1: targets.map((target) => ({ type: "feed", target })), paging: { is_end: true } };
}

async function tick(ms = 20) {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
}

async function waitFor(fn, timeout = 3000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    try {
      const value = fn();
      if (value) return value;
    } catch (e) {
      /* keep waiting */
    }
    await tick(20);
  }
  return null;
}

async function click(el) {
  await act(async () => {
    el.dispatchEvent(new win.MouseEvent("click", { bubbles: true, cancelable: true }));
  });
  await tick(10);
}

async function setInputValue(input, value) {
  const setter = Object.getOwnPropertyDescriptor(win.HTMLInputElement.prototype, "value").set;
  await act(async () => {
    setter.call(input, value);
    input.dispatchEvent(new win.Event("input", { bubbles: true }));
  });
  await tick(10);
}

function defaultBridge(state = {}) {
  return async (args) => {
    const url = args.url;
    const cookie = (args.headers && args.headers.Cookie) || "";
    if (url.startsWith("https://api.zhihu.com/me")) {
      if (cookie === GOOD_COOKIE) return { status: 200, body: JSON.stringify({ name: "测试用户" }) };
      return { status: 401, body: JSON.stringify({ error: { need_login: true } }) };
    }
    if (url.startsWith("https://api.zhihu.com/topstory/recommend")) {
      return { status: 200, body: JSON.stringify(state.feed || makeFeed(makeTarget("feed-1", "普通推荐"))) };
    }
    if (url.startsWith("https://api.zhihu.com/search_v3?")) {
      return { status: 200, body: JSON.stringify(SEARCH_RESPONSE) };
    }
    if (/\/comments(\?|$)/.test(url)) {
      return { status: 200, body: JSON.stringify({ data: [], paging: { is_end: true, totals: 0 } }) };
    }
    return { status: 404, body: "" };
  };
}

async function createEnv(storage, bridge) {
  const calls = [];
  const defs = { overlay: null, settings: null };
  const ctx = {
    pluginId: "zhihu-moyu",
    version: "test",
    react: React,
    host: { appVersion: "1.3.0", sdkVersion: "0.3.28", locale: "zh-CN", isWeb: false },
    i18n: { addBundle() { return () => {}; } },
    storage: storage.api,
    bridge: {
      invoke: async (cmd, args) => {
        const headers = args.headers || {};
        calls.push({ cmd, url: args.url, cookie: headers.Cookie || "" });
        return (await bridge(args)) || { status: 404, body: "" };
      },
    },
    ui: {
      registerOverlay(d) { defs.overlay = d; return () => {}; },
      registerSettingsSection(d) { defs.settings = d; return () => {}; },
      registerCommand() { return () => {}; },
      openSettings() {},
    },
  };
  activate(ctx);
  document.body.innerHTML = '<div id="app"></div><div id="settings"></div>';
  const appRoot = createRoot(document.getElementById("app"));
  const settingsRoot = createRoot(document.getElementById("settings"));
  await act(async () => {
    appRoot.render(React.createElement(defs.overlay.component));
    settingsRoot.render(React.createElement(defs.settings.component));
  });
  await waitFor(() => document.querySelector(".zm-ball") && document.querySelector("#settings .zm-set-status"), 2000);
  const openPanel = async () => {
    const ball = document.querySelector(".zm-ball");
    if (!ball) throw new Error("ball not rendered");
    await click(ball);
    await waitFor(() => document.querySelector(".zm-panel"), 2500);
    await tick(30);
  };
  const close = async () => {
    await act(async () => {
      appRoot.unmount();
      settingsRoot.unmount();
    });
    document.body.innerHTML = "";
  };
  return { calls, defs, openPanel, close };
}

function settingsText() {
  return document.querySelector("#settings").textContent || "";
}

function findButton(container, text) {
  return Array.from(container.querySelectorAll("button")).find(
    (b) => (b.textContent || "").trim() === text
  );
}

async function loginWith(cookie) {
  const input = document.querySelector('#settings input[type="password"]');
  if (!input) throw new Error("cookie input not found");
  await setInputValue(input, cookie);
  const btn = findButton(document.querySelector("#settings"), "保存并测试");
  if (!btn) throw new Error("save button not found");
  await click(btn);
  await tick(40);
}

const results = [];
async function test(name, fn) {
  try {
    await fn();
    results.push({ name, ok: true });
    console.log("PASS " + name);
  } catch (e) {
    results.push({ name, ok: false, error: e });
    console.log("FAIL " + name + " => " + ((e && e.message) || e));
  }
}
function assert(cond, message) {
  if (!cond) throw new Error(message || "assertion failed");
}

// 1) 旧版本明文 auth：启动时清理、不自动登录、不发送 Cookie
await test("legacy plaintext auth is purged on startup and never restores login", async () => {
  const storage = makeStorage({
    auth: { cookie: GOOD_COOKIE, userName: "旧账号", updatedAt: 1 },
  });
  const env = await createEnv(storage, defaultBridge());
  try {
    await env.openPanel();
    await waitFor(() => settingsText().includes("未登录"), 2500);
    assert(storage.map.get("auth") === undefined, "legacy auth key should be removed");
    assert(env.calls.some((c) => c.url.includes("/topstory/recommend")), "feed should load anonymously");
    assert(env.calls.every((c) => !c.cookie), "no request may carry cookie after startup without login");
    assert(settingsText().includes("未登录 · 当前为匿名推荐"), "settings status should be anonymous");
    const input = document.querySelector('#settings input[type="password"]');
    assert(input && input.value === "", "settings input must not be prefilled with cookie");
  } finally {
    await env.close();
  }
});

// 2) 登录验证失败：不写入存储、不进入登录态、不发送 Cookie
await test("failed login verification stores nothing and keeps anonymous", async () => {
  const storage = makeStorage();
  const env = await createEnv(storage, defaultBridge());
  try {
    await env.openPanel();
    await waitFor(() => settingsText().includes("未登录"), 2500);
    await loginWith(BAD_COOKIE);
    await waitFor(() => settingsText().includes("Cookie 无效或已过期"), 2500);
    assert(settingsText().includes("Cookie 无效或已过期"), "should show login failure");
    assert(storage.map.get("auth") === undefined, "failed login must not write auth storage");
    assert(!storage.log.set.includes("auth"), "storage.set('auth') must never be called");
    assert(settingsText().includes("未登录 · 当前为匿名推荐"), "status should remain anonymous");
    env.calls.length = 0;
    await click(document.querySelector('.zm-header-actions button[title="刷新推荐"]'));
    await waitFor(() => env.calls.some((c) => c.url.includes("/topstory/recommend")), 2500);
    assert(env.calls.every((c) => !c.cookie), "no cookie may be sent after failed verification");
  } finally {
    await env.close();
  }
});

// 3) 登录成功仅内存保留：不落盘；重启后不恢复；请求只把 Cookie 发给 api.zhihu.com
await test("successful login stays in memory only and is lost after restart", async () => {
  const storage = makeStorage();
  const env = await createEnv(storage, defaultBridge());
  try {
    await env.openPanel();
    await waitFor(() => settingsText().includes("未登录"), 2500);
    await loginWith(GOOD_COOKIE);
    await waitFor(() => settingsText().includes("已登录：测试用户"), 2500);
    assert(settingsText().includes("已登录：测试用户"), "should show signed in user");
    assert(storage.map.get("auth") === undefined, "auth must not be written to storage");
    assert(!storage.log.set.includes("auth"), "storage.set('auth') must never be called");
    const input = document.querySelector('#settings input[type="password"]');
    assert(input && input.value === "", "cookie input should be cleared after successful login");
    const withCookie = env.calls.filter((c) => c.cookie);
    assert(withCookie.length > 0, "requests should carry cookie while in memory session");
    assert(withCookie.every((c) => c.url.startsWith("https://api.zhihu.com/")), "cookie must only go to api.zhihu.com");
    assert(withCookie.some((c) => c.cookie === GOOD_COOKIE), "feed/test requests should use session cookie");

    // 模拟重启：仅保留持久化存储（settings/feed/read），新建插件实例
    const persisted = {};
    for (const [k, v] of storage.map.entries()) persisted[k] = clone(v);
    const restartedStorage = makeStorage(persisted);
    const env2 = await createEnv(restartedStorage, defaultBridge());
    try {
      await env2.openPanel();
      await waitFor(() => settingsText().includes("未登录"), 2500);
      assert(settingsText().includes("未登录 · 当前为匿名推荐"), "restart must not restore login");
      env2.calls.length = 0;
      await click(document.querySelector('.zm-header-actions button[title="刷新推荐"]'));
      await waitFor(() => env2.calls.some((c) => c.url.includes("/topstory/recommend")), 2500);
      assert(env2.calls.every((c) => !c.cookie), "restart must not send any cookie");
    } finally {
      await env2.close();
    }
  } finally {
    await env.close();
  }
});

// 4) 退出登录清理内存（及旧存储），重启后不恢复
await test("logout clears session and restart does not restore credential", async () => {
  const storage = makeStorage({ auth: { cookie: GOOD_COOKIE, userName: "遗留", updatedAt: 1 } });
  const env = await createEnv(storage, defaultBridge());
  try {
    // 启动时旧 key 已清除；重新登录后再退出
    await env.openPanel();
    await waitFor(() => settingsText().includes("未登录"), 2500);
    await loginWith(GOOD_COOKIE);
    await waitFor(() => settingsText().includes("已登录：测试用户"), 2500);
    const logoutBtn = findButton(document.querySelector("#settings"), "退出登录");
    assert(logoutBtn, "logout button not found");
    await click(logoutBtn);
    await waitFor(() => settingsText().includes("已退出登录"), 2500);
    assert(settingsText().includes("未登录 · 当前为匿名推荐"), "status should be anonymous after logout");
    assert(storage.map.get("auth") === undefined, "logout must leave no auth storage");
    env.calls.length = 0;
    await click(document.querySelector('.zm-header-actions button[title="刷新推荐"]'));
    await waitFor(() => env.calls.some((c) => c.url.includes("/topstory/recommend")), 2500);
    assert(env.calls.every((c) => !c.cookie), "logout must stop sending cookie");

    const persisted = {};
    for (const [k, v] of storage.map.entries()) persisted[k] = clone(v);
    const restartedStorage = makeStorage(persisted);
    const env2 = await createEnv(restartedStorage, defaultBridge());
    try {
      await env2.openPanel();
      await waitFor(() => settingsText().includes("未登录"), 2500);
      assert(settingsText().includes("未登录 · 当前为匿名推荐"), "restart after logout must stay anonymous");
      env2.calls.length = 0;
      await click(document.querySelector('.zm-header-actions button[title="刷新推荐"]'));
      await waitFor(() => env2.calls.some((c) => c.url.includes("/topstory/recommend")), 2500);
      assert(env2.calls.every((c) => !c.cookie), "restart after logout must send no cookie");
    } finally {
      await env2.close();
    }
  } finally {
    await env.close();
  }
});

// 5) 缩略图、正文图片、放大预览统一复用 zhimg 白名单
await test("thumbnails, inline images and lightbox only load zhimg.com URLs", async () => {
  const storage = makeStorage();
  const evil = "https://evil.example";
  const feed = makeFeed(
    makeTarget("t1", "外链缩略图", {
      thumbnail: evil + "/track.jpg",
      content:
        "<p>正文</p>" +
        '<div class="highlight"><pre><code class="language-js">const a = 1;\n  const b = 2;</code></pre></div>' +
        '<img src="' + evil + '/inline.png">' +
        '<img src="https://picx.zhimg.com/50/body-ok.jpg">' +
        '<img data-original="https://picx.zhimg.com/50/lazy-ok.jpg" src="data:image/svg+xml,%3Csvg%3E">' +
        '<img data-original="' + evil + '/lazy-evil.jpg" src="data:image/svg+xml,%3Csvg%3E">',
    }),
    makeTarget("t2", "合法缩略图", { thumbnail: "https://picx.zhimg.com/50/ok.jpg" }),
    makeTarget("t3", "回退缩略图", {
      thumbnails: [evil + "/bad.jpg", "https://pic1.zhimg.com/50/fallback.jpg"],
    })
  );
  const env = await createEnv(storage, defaultBridge({ feed }));
  try {
    await env.openPanel();
    await waitFor(() => document.querySelectorAll(".zm-card").length === 3, 2500);
    const cards = Array.from(document.querySelectorAll(".zm-card"));
    assert(cards.length === 3, "expected 3 cards");
    assert(!cards[0].querySelector(".zm-card-thumb"), "external thumbnail must not render");
    const okThumb = cards[1].querySelector(".zm-card-thumb");
    assert(okThumb && okThumb.getAttribute("src") === "https://picx.zhimg.com/50/ok.jpg", "zhimg thumbnail should render");
    const fallbackThumb = cards[2].querySelector(".zm-card-thumb");
    assert(
      fallbackThumb && fallbackThumb.getAttribute("src") === "https://pic1.zhimg.com/50/fallback.jpg",
      "should fall back to allowed zhimg thumbnail"
    );
    assert(!document.body.innerHTML.includes("evil.example"), "external thumbnail URL must not appear in DOM");

    await click(cards[0]);
    await waitFor(() => document.querySelector(".zm-article-body"), 2500);
    const body = document.querySelector(".zm-article-body");
    const preCode = body.querySelector("pre code");
    assert(preCode && preCode.textContent.includes("const a = 1;") && preCode.textContent.includes("\n  const b = 2;"), "pre/code block must be preserved with formatting");
    const imgs = Array.from(body.querySelectorAll("img"));
    const srcs = imgs.map((img) => img.getAttribute("src"));
    assert(srcs.length === 2 && srcs.includes("https://picx.zhimg.com/50/body-ok.jpg") && srcs.includes("https://picx.zhimg.com/50/lazy-ok.jpg"), "external inline/lazy images must be stripped, lazy zhimg image should load");
    assert(!document.body.innerHTML.includes("evil.example"), "external inline URL must not appear in reader DOM");

    // 直接插入外部图片并点击：handleContentImageClick / openLightbox 本身也必须拒绝
    const injected = document.createElement("img");
    injected.setAttribute("src", evil + "/direct.png");
    body.appendChild(injected);
    await click(injected);
    assert(!document.querySelector(".zm-lightbox"), "external image click must not open lightbox");
    injected.remove();

    await click(imgs[0]);
    const lightboxImg = await waitFor(() => document.querySelector(".zm-lightbox-img"), 2000);
    assert(lightboxImg && lightboxImg.getAttribute("src") === "https://picx.zhimg.com/50/body-ok.jpg", "lightbox should show allowed image");
    assert(!document.body.innerHTML.includes("evil.example"), "lightbox must not render external image");
  } finally {
    await env.close();
  }
});

// 7) 搜索：中文输入法组合中的 Enter 不触发搜索；刷新按钮退出搜索回推荐
await test("search Enter respects IME composition and refresh exits search to feed", async () => {
  const storage = makeStorage();
  const env = await createEnv(storage, defaultBridge());
  try {
    await env.openPanel();
    await waitFor(() => settingsText().includes("未登录"), 2500);
    await loginWith(GOOD_COOKIE);
    await waitFor(() => settingsText().includes("已登录：测试用户"), 2500);
    const searchBtn = document.querySelector('.zm-header-actions button[title="搜索"]');
    await click(searchBtn);
    await waitFor(() => document.querySelector(".zm-search-input"), 2500);
    const input = document.querySelector(".zm-search-input");
    await setInputValue(input, "搜索");
    const callsBefore = env.calls.length;
    await act(async () => {
      input.dispatchEvent(new win.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true, isComposing: true }));
    });
    await tick(60);
    assert(
      !env.calls.slice(callsBefore).some((c) => c.url.startsWith("https://api.zhihu.com/search_v3?")),
      "composing Enter must not trigger search"
    );
    await act(async () => {
      input.dispatchEvent(new win.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    });
    await waitFor(() => document.querySelectorAll(".zm-search .zm-card").length === 1, 2500);
    const searchCall = env.calls.find((c) => c.url.startsWith("https://api.zhihu.com/search_v3?"));
    assert(searchCall && searchCall.cookie === GOOD_COOKIE, "search should use session cookie");
    assert(document.querySelector(".zm-search .zm-card-title").textContent === "搜索结果", "search result should render");

    // 在搜索页点刷新：退出搜索，显示推荐列表
    env.calls.length = 0;
    await click(document.querySelector('.zm-header-actions button[title="刷新推荐"]'));
    await waitFor(() => !document.querySelector(".zm-search") && document.querySelector(".zm-card-title"), 2500);
    assert(!document.querySelector(".zm-search"), "refresh should leave search view");
    assert(document.querySelector(".zm-card-title").textContent === "普通推荐", "feed should refresh after leaving search");
  } finally {
    await env.close();
  }
});

// 6) 旧缓存恢复：非白名单缩略图丢弃，合法缩略图保留；过旧版本缓存不加载
await test("cached feed restores only zhimg thumbnails and ignores legacy cache versions", async () => {
  const storage = makeStorage({
    feed: {
      v: 2,
      items: [
        {
          id: "old-1",
          questionTitle: "旧缓存外链",
          author: "a",
          headline: "",
          voteup: 1,
          comment: 0,
          excerpt: "e",
          thumbnail: "https://evil.example/old.jpg",
          contentHtml: "<p>old 1</p>",
          createdAt: 1,
          updatedAt: 2,
        },
        {
          id: "old-2",
          questionTitle: "旧缓存合法",
          author: "b",
          headline: "",
          voteup: 1,
          comment: 0,
          excerpt: "e",
          thumbnail: "https://picx.zhimg.com/50/old-ok.jpg",
          contentHtml: "<p>old 2</p>",
          createdAt: 1,
          updatedAt: 2,
        },
      ],
      nextUrl: null,
      mode: "anon",
      fetchedAt: 1,
      scrollTop: 0,
    },
  });
  const env = await createEnv(storage, defaultBridge());
  try {
    await env.openPanel();
    await waitFor(() => document.querySelectorAll(".zm-card").length === 2, 2500);
    assert(!env.calls.some((c) => c.url.includes("/topstory/recommend")), "valid cached feed should not refetch");
    const cards = Array.from(document.querySelectorAll(".zm-card"));
    assert(!cards[0].querySelector(".zm-card-thumb"), "cached external thumbnail must be dropped");
    const ok = cards[1].querySelector(".zm-card-thumb");
    assert(ok && ok.getAttribute("src") === "https://picx.zhimg.com/50/old-ok.jpg", "cached zhimg thumbnail should stay");
    assert(!document.body.innerHTML.includes("evil.example"), "cached external URL must not appear in DOM");
  } finally {
    await env.close();
  }

  // 更旧的缓存（无 v / 旧版本）不恢复，重新匿名拉取
  const legacyStorage = makeStorage({
    feed: {
      items: [
        {
          id: "legacy-1",
          questionTitle: "过旧缓存",
          author: "x",
          headline: "",
          voteup: 1,
          comment: 0,
          excerpt: "",
          thumbnail: "https://evil.example/legacy.jpg",
          contentHtml: "<p>legacy</p>",
        },
      ],
      nextUrl: null,
      mode: "anon",
    },
  });
  const env2 = await createEnv(legacyStorage, defaultBridge({ feed: makeFeed(makeTarget("fresh-1", "新拉取内容")) }));
  try {
    await env2.openPanel();
    await waitFor(() => document.querySelectorAll(".zm-card").length === 1 && document.querySelector(".zm-card-title").textContent === "新拉取内容", 2500);
    assert(env2.calls.some((c) => c.url.includes("/topstory/recommend")), "legacy cache should be discarded and refetched");
    assert(!document.body.innerHTML.includes("过旧缓存") && !document.body.innerHTML.includes("evil.example"), "legacy cached item must not render");
  } finally {
    await env2.close();
  }
});

const failed = results.filter((r) => !r.ok);
if (failed.length > 0) {
  console.error("security tests failed: " + failed.length + "/" + results.length);
  process.exit(1);
}
console.log("security tests passed: " + results.length + "/" + results.length);
process.exit(0);
