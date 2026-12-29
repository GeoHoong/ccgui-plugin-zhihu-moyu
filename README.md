# 带薪知乎

> CC GUI 插件：在右下角放一个可自定义的「工作笔记」悬浮球，摸鱼时刷知乎推荐。**非官方插件，与知乎官方无关。**

![推荐流](docs/screenshot-1.png)

## 功能

- **右下角悬浮球**：可拖动到任意位置，尺寸 / 不透明度 / 强调色 / 边缘流光（关闭 / 慢 / 中 / 快）/ 外发光（关 / 弱 / 中 / 强）/ 阴影（无 / 轻 / 中 / 重）均可调；拖到屏幕左 / 右边缘松手会**靠边收缩**（设置 → 悬浮球外观 → 靠边收缩：不收起 / 半隐 / 全收为边缘竖条），悬停或点击时滑出、移开再缩回，拖离边缘恢复正常；默认伪装成「工作笔记」，`Esc` 一键收起
- **知乎推荐流**：匿名即可浏览；在设置页粘贴浏览器 Cookie 后切换为账号个性化推荐，Cookie 失效自动回落匿名并提示；默认过滤带 `promotion_extra` 标记的推广 / 广告卡片，可在设置 → 通用里开关（切换后自动按新规则重新拉取推荐）
- **搜索**：面板顶栏放大镜进入搜索，输入关键词搜索知乎回答与文章（需要登录 Cookie，仅本次会话有效）；结果支持滚动加载更多，点开后可读全文、看评论与用户资料
- **全文阅读**：内置阅读器，支持 14–18px 正文字号、图片懒加载，标题下方显示「发布于 / 编辑于」日期（悬停看具体时间）；面板位置与宽高可拖拽 / 缩放并记住
- **评论区**：查看评论、加载更多；每条评论按需探测是否有回复（没回复不显示「查看回复」）；回复可展开 / 收起 / 加载更多
- **表情与图片**：`[捂脸]` `[吃瓜]` 等 84 个知乎表情渲染为表情图；评论里的「查看图片」链接与 `[图片]` 附件显示为缩略图；正文 / 评论 / 表情图片点击后在悬浮窗面板内全屏预览（滚轮缩放 40%–800%、拖动平移、双击放大/还原、`Esc` 关闭）
- **用户资料卡**：点头像 / 昵称弹出资料卡（昵称、简介、赞同 / 回答 / 文章 / 关注者数、复制主页链接），匿名接口，不带 Cookie
- **命令面板**：「工作笔记：显示/隐藏」「工作笔记：刷新推荐」
- **中英双语**：界面文案走 `ctx.i18n`，提供 `zh-CN` 与 `en`

![阅读器与评论](docs/screenshot-2.png)

## 安装

- **插件市场**：在 CC GUI「插件」中搜索「带薪知乎」安装（上架后）
- **本地目录**：克隆本仓库后 `pnpm install && pnpm build`，在 CC GUI「插件」→「从本地目录安装」选择仓库根目录（含 `manifest.json`）

## 使用说明

1. 安装后右下角出现半透明小圆球（标题默认「工作笔记」），点击展开面板，再点或按 `Esc` 收起；把球拖到屏幕左 / 右边缘松手会靠边半隐，悬停/点击时滑出，拖离边缘恢复完整显示
2. 展开面板后：顶部 **搜索** 图标搜索知乎、**设置** 图标打开设置、**刷新** 图标刷新推荐、**收起** 图标收起；拖标题栏移动面板，拖四角缩放面板
3. 点击卡片进入阅读器；正文末尾点「查看评论」加载评论；点评论 / 回复的头像或昵称查看用户资料

### 登录（账号推荐，可选）

插件没有内置浏览器，无法在插件内完成知乎登录。需要账号推荐时：

1. 在浏览器里登录 `zhihu.com`
2. 按 `F12` 打开开发者工具 → **Network（网络）** → 点任意一条 `zhihu.com` 请求
3. 复制请求头里 `Cookie` 的整串内容（至少包含 `z_c0`），粘贴到 **设置 → 带薪知乎 → 知乎登录**，点「保存并测试」
4. 显示「已登录：昵称」即生效；评论 / 回复 / 搜索同样依赖这份 Cookie 才能查看
5. Cookie 只在验证通过后保存在本次运行的内存中，不写入插件存储；退出插件或重启 CC GUI 后自动失效，需要重新粘贴；不用时点「退出登录」清除

> **隐私提示**：Cookie 等同账号凭据，只在本机内存中用于本次会话，不会以明文写入插件存储；插件只把它发送给 `api.zhihu.com`。旧版本可能遗留的明文登录数据会在插件启动时自动清除。不要在公用电脑保留登录状态；如怀疑泄露，请到知乎网页端退出登录使 Cookie 失效。

## 权限说明

| 权限 | 用途 |
|---|---|
| `ui:overlay` | 右下角悬浮球 / 悬浮面板 |
| `ui:settings-section` | 「带薪知乎」设置页（登录、字号、悬浮球外观、伪装标题）及 `openSettings` 跳转 |
| `ui:command` | 命令面板「工作笔记：显示/隐藏」「工作笔记：刷新推荐」 |
| `storage` | 本机保存设置、推荐流缓存与已读记录（`settings` / `feed` / `read`）；Cookie 不写入存储 |
| `i18n` | 注册 `zh-CN` / `en` 界面文案 |
| `network:api.zhihu.com` | 推荐流、翻页、`/me` 测试登录、搜索与翻页、评论与回复、回复探测 |
| `network:www.zhihu.com` | 用户资料卡（`api/v4/members/{url_token}`，匿名请求，不带 Cookie） |
| `network:pic1.zhimg.com` `network:pic2.zhimg.com` `network:pic3.zhimg.com` `network:pic4.zhimg.com` `network:picx.zhimg.com` `network:pica.zhimg.com` | 仅通过宿主 `ctx.assets.remoteUrl` 代理加载正文 / 评论 / 表情 / 头像 / 缩略图 / 放大预览中的知乎图片；未授权主机跳过不加载 |

样式由 `styles.css` 静态资源加载，不注入远程 CSS，不使用 `eval` / `new Function` / `localStorage` / Tauri 内部 API。

## 网络与数据

| 请求 | 地址 | 是否带 Cookie |
|---|---|---|
| 推荐流 / 翻页 | `api.zhihu.com/topstory/recommend`（翻页用返回的 `paging.next`） | 有则带 |
| 测试登录 | `api.zhihu.com/me` | 带 |
| 搜索 / 更多结果 | `api.zhihu.com/search_v3`（翻页用返回的 `paging.next`） | 带（搜索需登录） |
| 评论 / 更多评论 | `api.zhihu.com/answers/{id}/comments` | 带 |
| 回复 / 回复探测 | `api.zhihu.com/comments/{id}/child_comments`（`limit=20` 加载，`limit=1` 探测） | 带 |
| 用户资料卡 | `www.zhihu.com/api/v4/members/{url_token}` | **不带** |
| 图片（正文 / 评论 / 表情 / 头像 / 缩略图 / 预览） | 经宿主 `ctx.assets.remoteUrl` 代理，仅 `pic1/pic2/pic3/pic4/picx/pica.zhimg.com`（不直接把外部 URL 赋给 `img.src`，也不直连图片主机） | 不放 Cookie |

- 设置、推荐流缓存与已读记录只存在本机插件存储（`ctx.storage`）；登录 Cookie 仅保存在本次运行内存，不落盘；不收集、不上传、无遥测
- 内容图片（正文 / 评论 / 表情 / 头像 / 缩略图 / 缓存恢复 / 放大预览）统一先校验为已授权主机 `pic1/pic2/pic3/pic4/picx/pica.zhimg.com`，再经 `ctx.assets.remoteUrl` 生成宿主受控地址加载；未授权主机（含其它 zhimg 子域、外域）直接跳过，不产生直连请求
- 正文与评论 HTML 经 `DOMParser` 白名单清洗：去脚本 / 样式 / 表单 / 内嵌框架与全部事件属性，外链一律降级为纯文本，防止导航宿主 webview

## 已知限制

- 知乎推荐、评论、回复、用户资料均为**非官方接口**，可能随时调整字段或增加风控；接口失效时会显示中文错误提示并保留已有缓存
- 评论、回复与搜索必须登录（Cookie）后才能使用；登录状态只在本次运行有效，重启 CC GUI 后需重新粘贴 Cookie；登录失效时推荐自动回落匿名
- 推荐流接口不返回评论的回复数量，插件会在评论进入可视区时对每条顶层评论发一次 `child_comments?limit=1` 探测（结果按评论 id 缓存于本次会话，失败不缓存）；长评论列表会产生若干小请求
- 评论里的图片依赖内容中的已授权 `zhimg.com` 图片链接或附件字段；其它主机图片不会加载
- 匿名推荐为通用推荐，与账号兴趣无关；个性化推荐需要登录 Cookie
- 本项目代码含 AI 生成内容，已按相同标准人工审查与测试

## 开发

```bash
pnpm install        # 安装依赖（Vite；测试另需 react / react-dom / jsdom）
pnpm build          # 产出仓库根 main.js + styles.css（均不入库）
pnpm validate       # 校验 manifest / 权限 / 素材 / 黑名单 / 体积 / i18n / CSS
pnpm test           # 自动构建并运行安全回归测试（模拟数据：凭据不落盘、清理旧数据、图片代理/授权主机、旧缓存、输入法 Enter、搜索刷新状态）
```

目录结构：

```
manifest.json                  # 插件清单（仓库根）
src/main.js                    # 插件入口（export default activate(ctx)）
src/i18n.js                    # en / zh-CN 文案资源
src/styles.css                 # 样式（构建输出为 styles.css）
scripts/validate-manifest.mjs  # 本地校验脚本
scripts/test-security.mjs      # 安全回归测试（jsdom，模拟登录、缓存、搜索与图片）
docs/                          # icon + 截图（市场展示素材）
.github/workflows/ci.yml       # push / PR 自动校验、构建并运行测试
.github/workflows/release.yml  # tag 触发校验/测试/构建并发布 Release
```

### 发版

1. 修改 `manifest.json` 的 `version`（严格递增的 semver）
2. `git tag <version> && git push origin <version>`（tag 与 `version` 完全一致，不带 `v` 前缀）
3. GitHub Action 自动校验、测试、构建并把 `main.js` / `manifest.json` / `styles.css` / `checksums.txt` 附加到该 tag 的 Release
4. 市场索引登记见 [ccgui-plugins](https://github.com/zhukunpenglinyutong/ccgui-plugins)

## 许可

[MIT](LICENSE) © GeoHoong

本插件与知乎（北京智者天下科技有限公司）无任何关联；「知乎」仅用于描述所浏览的内容来源。
