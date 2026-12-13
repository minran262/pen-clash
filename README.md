# PenClash · 有道词典笔上的 mihomo 管理器

把 [FlClash](https://github.com/concord-net/FlClash) 的核心能力搬到有道词典笔上：**用 mihomo 内核 + 一个 960×266 的小程序界面**管理订阅、节点、模式和日志。

> UI 不还原 FlClash（笔上只有 960×266 触摸屏，且没有 Flutter），**只还原核心功能**：
> 内核启停、订阅导入/启用、节点列表与切换、延迟测速、模式切换（规则/全局/直连）、流量与连接数、运行日志。

- appid：`8001795325325330`　版本：`0.2.4`
- 产物：`8001795325325330.0_2_4.amr`（135946 B，SHA256 `E45DF91EC5CCDF914196A191F70474B2410423E0E535EBD596E2DBC9240B2234`）
- 设备实测：`YoudaoDictionaryPen-070`（RK3562 / aarch64 / 960×266）

## PenClash 0.2.4 变更（2026-12-13）

这一版是「当正式版」的重做：界面整体重写、导入流程重做、按新版元素周期表补教程。

## 界面

- 四个页签改成等宽大按钮（概览 / 节点 / 订阅 / 设置），字号 1.7vw（960 宽下约 16px）。
- 概览：状态卡显示「状态 · PID / 模式 / 连接数 + 上下行速度」，下面接教程卡与两行摘要。
- 切页有淡入 + 上移的过渡动画（190ms，缓出曲线）；提示条 2.6 秒自动消失。
- 按钮尺寸统一：主按钮 12vw×5.4vw、次按钮 10.5vw×4.5vw、幽灵按钮高 4.4vw，不再出现「一个大一个小」。
- 日志浮层改为逐行渲染（`font-size 1.4vw`、`line-height 2.5vw`、行间 0.35vw），文字不再挤成一团。

## 导入配置（重做）

- 订阅页顶部是输入行：点输入框调系统输入法填链接，填完直接点右侧「导入」。
  - 之前 URL 导入失败的真因：`activateProfile()` 传的是不含扩展名的名字，拼出的路径不存在，
    `grep` 复制出 0 字节正文 → 误报「配置里没有 proxies」。现在会按需补 `.yaml` 再启用。
- 本地文件导入：列出 `/userdisk/Favorite`（含子目录）下的 `.yaml/.yml/.conf`，每行一个「导入」。
  - 同名不再覆盖：自动落成 `<名字>-2.yaml`，提示条会显示实际导入的文件名。
- 导入成功会立刻启用并把名字写进「已导入配置」列表，可单独「删除 / 启用」。

## 元素周期表（Chromium）走代理

- 概览新增教程卡：元素周期表 → 设置 → 网络与代理 → 手动代理，地址 `127.0.0.1`、端口 `7890`；
  另注明「若提示出口 IP 查不到，通常也能正常上网」，前提是核心处于运行中。
- 同时**删除**了设置页里旧的「其他小程序走代理」开关（那套 `mount --bind` 注入环境变量的做法
  对 Chromium 无效：实测 netlog 里 proxy 配置解析为 DIRECT，二进制也没有代理网络栈）。

## 其它

- 版本号 0.2.4；包 `8001795325325330.0_2_4.amr`（135440 B）。
- 仍不接管系统流量：没有 TUN / iptables，只提供 `127.0.0.1:7890`(HTTP+SOCKS) 与 `7891`(SOCKS)。


## 重要边界：它不能「接管整机流量」

这台笔上：

| 能力 | 状态 |
|---|---|
| `/dev/net/tun` | **不存在**（内核没编 tun，`/proc/misc` 里也没有） |
| `iptables` | **没有**（`ip` 有，`iptables` 没有） |
| 透明代理 / TUN 模式 | 不可用 |

所以 PenClash 提供的是**本地代理端点**（`127.0.0.1:7890` HTTP+SOCKS、`127.0.0.1:7891` SOCKS）加一个管理界面：

- 你自己写的、或别人写的程序**显式指定**这个代理就能走它；
- 小程序框架自身的 HTTP（笔记、商店、上传日志）**不会**自动走它，因为接管不了系统流量。

这一点和 FlClash 在 Android 上的「VPN 模式」有本质差别，属于设备能力限制，不是实现取舍。

## 0.2.3 变更（2026-12-06）：数据目录改为 app 专属 data

0.2.2 送审被驳回，理由是「在 /userdisk 下拉屎了，请放在 app 自己专属的 data 下」。

改动：

1. 全部运行数据从 `/userdisk/penclash/` 迁到**本应用自己的数据目录**
   `/userdisk/secondary/miniapp/data/mini_app/pkg/8001795325325330/data/`（每个 appid 都有这样一份 `data`）。
2. `core.js` 新增 `ensureRoot()`：启动时 `mkdir -p data/{core,profiles,geo}`，若发现旧的
   `/userdisk/penclash/` 就一次性 `mv` 过来并 `rm -rf` 掉旧目录（老用户升级无需手动迁移）。
3. `envproxy.js` / `proxyenv.js` 里所有 marker、wrapper、日志、脚本路径都改到新 data 目录。
4. 顺手清掉早期测试留在 `/userdisk` 根下的 `bd_fps.sh`、`bd_restart.sh`、`cfg30.bak`、`cfg60.json`。

真机验证：安装后 data 目录里有 `GeoIP.dat` / `GeoSite.dat` / `country.mmdb` / `config.yaml` /
`core/mihomo` / `profiles/*.yaml` / `proxy_env.on` / `runDictPen.proxy`；`/userdisk/penclash` 已不存在；
从新目录启动内核正常（`PID 4024`、`已启动（代理端口 7890）`）。

产物：`8001795325325330.0_2_3.amr`，137879 B，SHA256 `6D29B9FF66BE10F0E5B1FFA4125FBE363C52F991C1E390B74526D770554AE941`。

## 0.2.2 变更（2026-12-06）：撤回「浏览器走代理」

结论：**这台笔上的 Chromium 内核无法走代理**，已把 0.2.1 的浏览器补丁整套撤掉，`pen_browser` 恢复为原始 ELF。

证据（都是真机取到的）：

1. 启动参数确实生效——浏览器主进程完整 argv 里只有一处代理相关：`--proxy-server=http://127.0.0.1:7890`。
2. 但浏览器的 netlog 里决策结果是直连：
   `"proxy_info":"DIRECT"` / `"proxy_chain":"[direct://]"` / `"PROXY_CONFIG_CHANGED":{"new_config":{}}`。
3. 对该 Chromium 二进制扫描：**没有 `--proxy-server` 字面量**，`ProxyServer` / `ProxyConfig` / `ProxyConfigService` 全部 0 命中（只剩 404 个无关的小写 `proxy`）⇒ 代理网络栈在编译时就被裁掉了。
4. 也没有后备方案：`/proc/misc` 里没有 `tun`、`/sys/module` 无 tun、没有内核模块目录（TUN 不可用）；`which iptables` 失败（透明代理不可用）。

补充：浏览器解析 `www.google.com` 得到 `127.0.0.1` / `::1` / `185.45.5.35`（DNS 污染），随后直连被重置，netlog 里的错误码是 `-101 CONNECTION_RESET` / `-102 REFUSED` / `-109 ADDRESS_UNREACHABLE`——这正是「google 打不开」的直接原因。

因此「其他小程序走代理」现在只做一件事：把 `http_proxy/https_proxy/all_proxy` 注入宿主环境，**对读环境变量的程序（libcurl 类）有效**，对 Chromium 无效。0.2.2 里同步做了：

- `enable()` 不再打浏览器补丁，只做一次幂等还原（清掉历史残留的 `pen_browser.real`）；
- 设置页文案改为如实描述（元素周期表不可用）；
- 版本 `0.2.2`，产物 `8001795325325330.0_2_2.amr`。

## 0.2.1 变更（2026-12-06）：把「其他小程序走代理」做成真能用

用户反馈「元素周期表无法使用 penclash，端到端失败」。查下来是两层问题：

1. **环境继承本身是好的**：`pen_browser` 的 `/proc/<pid>/environ` 里确实有我们注入的 8 条 `*_proxy`（之前误判为「只有 PATH」，真实原因是当时笔上同时跑着两个 miniapp 宿主，浏览器由不带代理的旧宿主拉起，且它被 kill 后子进程 re-parent 到 init）。
2. **但 Chromium 不读这些环境变量**：只注入 env 时打开网页，`core.log` 里一条网页域名都没有。于是加了第二层——浏览器启动参数补丁（`--proxy-server`），见下文「可选功能」。

真机证据：补丁后 `/connections` 出现 `host=cdn.ls-jl.cn:443 inbound=DEFAULT-MIXED(7890)`，流量确认进了 mihomo。

顺带修掉：

- `browserPatchedCount()` / 补丁脚本的 `find -maxdepth` 从 9 调到 12（`…/pkg/<appid>/a/assets/browser-runtime/pen_browser.real` 深度是 10，原来永远统计到 0）。
- 关闭路径不再 `umount`（guardian 秒级重启 runDictPen 导致必然 busy），改为「删 marker + 重启 UI」——wrapper 本来就是运行时读 marker 的。

## 0.2.0 变更（2026-12-05，用户反馈六条）

产物 `8001795325325330.0_2_0.amr`，136704 B，SHA256 `F93F497D2FD27E0D6F6671730E4A115718DF65FF0330B7EC7B57500B6FE84E99`。

1. **测速结果不显示** —— `testAll()` 把结果写进 `dm[组显示名 + '/' + 节点显示名]`，而渲染时读 `dl[组原始名 + '/' + 节点原始名]`；`stripIcon` 去掉 emoji 后两个 key 永远对不上。改成两边统一用原始名，现在超时显示红色「超时」、正常显示绿色「137ms」。
2. **按键过小** —— 顶栏 pill 6.6vw、tab 6vw、分组 chip 5.2vw、动作按钮 `.abtn 16vw×6.4vw`、节点行 padding 1.25vw；tab 行高度改用 vw 计算，避免 vh/vw 混算导致 tab 压住内容。
3. **背景改纯黑** —— `.page` / `.logWrap` 背景 `#0b0c0e → #000000`。
4. **添加订阅时输入法不可用** —— 原来读 `$falcon.jsapi.input`（这台笔上不能这样用）⇒ 直接报「输入法不可用」。改为 `global.Global()` + `startTextEdit` + `textEditFinished.on`，复用 bili-downloader 已验证的 `InputSession`（`src/services/input.js`，含 90s 看门狗与 dispose）。日志可见 `[input] startTextEdit uuid=… textLen=0`。
5. **新增「从文件夹导入配置」** —— 把 `.yaml/.yml/.conf` 放进 `/userdisk/Favorite`（或其下两层目录），订阅页点「导入文件」扫描 → 列表里点「导入」即复制到 `profiles/` 并启用。实现用 `/usr/bin/find … -maxdepth 2 -type f -name '*.yaml'` 逐条追加到临时文件，再在 JS 侧过滤，**不把订阅正文读进 JS**。
6. **重启 UI 从 20s 改 8s** —— `restartUiThenApp(appid, 8)`。

### 顺带修掉的两个隐性 bug

- **订阅列表永远为空**：`listProfiles()` 用 `/bin/sh -c 'ls -1 … | grep -v "^\." > .ls.txt'`，在宿主 `execShell` 里这条管道写出的文件读回是空的（同类问题此前在 `echo -n 0/1` 上也出现过）。改成 `ls -1 > 文件` + JS 侧过滤（非点开头、非 `.txt`、`.ya?ml`/`.conf`），实测 `PC profiles n=3 [demo.yaml,real-local.yaml,real_sub.yaml]`。
- **「当前分组」行多余**：放大后把节点列表挤出屏幕，删掉整行，「全部测速」挪到 tab 行右侧；分组 chips 改成单行横向 `scroller`（`scroll-direction="horizontal"`），不再换行。

## 功能

1. **内核管理**：首次点「下载核心」从镜像拉取 `mihomo v1.19.34`（aarch64，21MB 压缩包 / 57MB 解压）并解压到 `/userdisk/penclash/core/mihomo`；启动/停止/重启，`setsid` 脱离小程序生命周期（关掉小程序内核仍在跑）。
2. **订阅**：粘贴 Clash 订阅链接 → 下载（UA `clash.meta/1.19.34`）→ 清洗掉顶层冲突字段（`mixed-port`/`socks-port`/`port`/`allow-lan`/`external-controller`/`secret`/`bind-address`）→ 写入 `profiles/<名字>.yaml` → `PUT /configs` 热加载。
3. **节点**：按代理组分 tab（chips），列出节点与当前选中；点节点即 `PUT /proxies/<组>` 切换；「全部测速」逐个打 `/proxies/<name>/delay`，超时红色、正常绿色。
4. **模式**：规则 / 全局 / 直连，`PATCH /configs`。
5. **概览**：状态、PID、模式、上下行速率（按 `downloadTotal/uploadTotal` 差分）、连接数、当前节点、本地代理地址。
6. **日志**：`tail` 内核日志在浮层里滚动查看；另有「重启核心」「清空连接」。

## 实现要点

- 内核通过 **RESTful API**（`external-controller: 127.0.0.1:9090`）控制，不用 FFI；请求由设备自带 `/bin/curl` 发出（支持 `PUT/PATCH/DELETE`，jsapi `http` 只能 GET/POST 且拿不到状态码）。
- `src/services/core.js`：`ensureDirs/ensureConfig/coreExists/coreVersion/status/start/stop/restart/tailLog` + 后台下载（`startDownloadCore`/`downloadState`）。
- `src/services/sub.js`：`downloadTo/looksLikeClash/activateFile/fetchProfile/refresh/listProfiles`（全部在文件层面完成，不把订阅正文读进 JS）。
- `src/services/api.js`：`version/proxies/selectProxy/delay/configs/setMode/loadConfig/connections/closeAllConnections`。
- **后台下载是必须的**：`execShell` 是同步的，20MB 下载若串在 UI 线程里会把宿主卡到被看门狗重启（实测发生过一次）；现在改成 `setsid nohup sh -c '...' &` + 轮询 `.dl_rc` 与文件大小。
- 网络镜像：笔上直连 `github.com:443` 被拒，`gh-proxy.com` 可用（`tools/probe-mirrors.sh` 里记录了其它镜像全 000）。

## 目录

```
src/
  app.js / app.json        两页（index / help，框架要求 ≥2 页）
  base-page.js            页面基类（含资源回收）
  services/shell.js       execShell / readText / writeText 原语
  services/api.js         mihomo REST 客户端
  services/core.js        内核路径、启停、下载、日志
  services/sub.js         订阅下载与启用
  pages/index/            主界面（概览 / 节点 / 订阅 / 设置 + 日志浮层）
  pages/help/             说明页
tools/
  make_icon.py            从 logo 源图生成圆角图标（512/256/192）
  fetch-core.sh           手动拉取内核（SSH 场景）
  probe-mirrors.sh        探测可用 GitHub 镜像
  demo.yaml               带 3 个假节点的测试配置
```

## 真机验证记录（2026-12-05）

- 内核：`./mihomo -v` → `Mihomo Meta v1.19.34 linux arm64 with go1.26.11 … with_gvisor`；`/version` 200；`curl -x http://127.0.0.1:7890 https://api.bilibili.com/x/web-interface/nav` → 200。
- 页面：`PC launch` / `PC page mount` / `PC status running=true pid=… v=v1.19.34` / `PC proxies groups=2`。
- 界面（截图在 `shots/`）：概览（状态/模式/流量/当前节点/代理地址）、节点（PROXY / 自动选择 / GLOBAL 三组、4 个节点、测速「超时/137ms」）、订阅（demo.yaml + 启用）、设置（规则/全局/直连 + 核心版本 + 三个按钮）。
- 下载核心：删掉内核后点「下载核心」→ 后台拉取 20684679 B → `gzip -d` 解出 57344126 B → `chmod +x` → 界面提示「核心已就绪 v1.19.34」，全程宿主未重启。
- 启用订阅：`onUseProfile('demo.yaml')` → 内核日志 `Initial configuration complete` + `Start initial compatible provider PROXY`，界面「已启用 demo.yaml」。

### 真实订阅验证（同一台笔）

- 订阅链接下载：`curl -sSL -A clash.meta/1.19.34` → **HTTP 200 / 483603 B**，标准 Clash 配置（`port: 7890`、`mode: Rule`、18 个 `type:`）。
- 启用：`PUT /configs` 成功，内核日志出现该订阅的分组名（`🎮 Steam 商店/社区`、`🌏 爱奇艺&哔哩哔哩`、`📺 动画疯`、`🌩️ Cloudflare` 等）。
- **出网实测**：`curl -x http://127.0.0.1:7890 https://www.gstatic.com/generate_204` → **HTTP 204**（走订阅节点）。
- 切节点：`pickNode(raw)` → `PUT /proxies/<组>` 成功，界面「已切到 免费-日本1-Ver.7」，再测出网仍 204。

### 两个真实订阅才会遇到的坑（已修）

1. **几百 KB 的订阅不能读进 JS**：`readText(file, 4000)` 会截断/失败，`activate(text)` 拿不到正文。改成全程文件层面处理（`curl -o` → `grep -v` 过滤顶层键 → `cat header body > config.yaml` → `PUT /configs`）。
2. **GeoIP 数据必须提前备好**：订阅里的 `GEOIP,CN` 规则要求 `GeoIP.dat`；内核自己去下载时会**走当前代理组**（可能是死节点或未启用）而失败，`PUT /configs` 直接回 `HTTP 400 can't download GeoIP.dat`。现在应用在启用前检查 `GeoIP.dat / GeoSite.dat / country.mmdb`，缺就**直连**从 gh-proxy 拉（13.9MB/4.2MB/4.1MB）再重试。

## 已知限制

- 不能接管整机流量（见上）。
- 订阅里的假节点（`127.0.0.1:1838x`）用于验证列表/切换/测速逻辑，真实使用需要你自己的订阅。
- `restartHost` 之类整机操作未做；内核崩溃后需要手动点「启动」。
- 首次下载核心需要笔能访问 `gh-proxy.com`（约 21MB，实测 3MB/s 上下）；首次启用带 `GEOIP` 规则的订阅需要额外约 22MB 的 geo 数据。
- 笔上没有 emoji 字体，分组/节点名里的 emoji 会被显示层过滤掉（请求仍用原始名）。

## 可选功能：让其他小程序也走代理（设置页开关）

系统层面没有 TUN、也没有 iptables，没法接管整机流量；但可以分两层把「其他小程序」送进代理：

1. **宿主环境变量**：把 `/usr/bin/runDictPen`（`/usr/bin/miniapp` 的启动脚本，由 `guardian_run` 守着）用 `mount --bind` 换成代理版；代理版在开头读 `/userdisk/penclash/proxy_env.on`，存在就 `export http_proxy/https_proxy/all_proxy/no_proxy`（大小写都导）再 exec 原文。miniapp 及其子进程都会继承。
2. **浏览器补丁**：内嵌 Chromium 的「伪装浏览器」小程序（如「元素周期表」，appid `8001237796221269`）**不读** `http_proxy`，必须显式传 `--proxy-server`。所以开启时会把每个 `*/a/assets/browser-runtime/pen_browser` 改名成 `pen_browser.real`，原位放 3 行包装脚本：
   ```sh
   #!/bin/sh
   DIR=$(cd "$(dirname "$0")" && pwd)
   exec "$DIR/pen_browser.real" --proxy-server=http://127.0.0.1:7890 --proxy-bypass-list="127.0.0.1;localhost;::1" "$@"
   ```

实测证据（2026-12-06，同一台笔）：

- 注入后 `pen_browser` 的 `/proc/<pid>/environ` 里有 **8 条** `*_proxy`（`proxy_env_count: 8`），说明环境继承没问题；
- 但**只**注入 env 时，在浏览器里打开网页，`core.log` 里没有任何网页域名 ⇒ Chromium 忽略了 env；
- 换成包装脚本后，`/connections` 里立刻出现 `host=cdn.ls-jl.cn:443 inbound=DEFAULT-MIXED(7890)` ⇒ **浏览器流量确实进了 mihomo**，端到端成立。

开关行为（`src/services/envproxy.js`）：

- `enable()`：写 marker → 未挂载则 `mount --bind` → `patchBrowsers(true)` → `setsid` 重启 UI（8s）→ `miniapp_cli start <本应用>`；
- `disable()`：`patchBrowsers(false)` 还原 ELF → 删 marker → 重启 UI。**刻意不做 umount**：wrapper 是运行时读 marker 的，没 marker 就等于原版脚本；而 `umount` 在 guardian 秒级重启 runDictPen 的情况下必然 `target is busy`（踩过，脚本循环 8 次都失败）。
- 状态显示：`on`（marker 存在）/`envHits`（miniapp environ 里 proxy 条数）/`patched`（存在几个 `pen_browser.real`），设置页显示成「已注入 · 浏览器1个」。

边界与风险：

- 只对**读环境变量**的程序（libcurl 等）和**打了补丁的浏览器**生效；系统服务、框架自身 HTTP（笔记/商店/上传日志）仍不走代理。
- 补丁改的是**另一个小程序的文件**（改名 + 3 行脚本）。对方更新/自校验可能覆盖或拒绝；本机实测 `pen-launch-diag`（带两个 hash 参数）改名后仍能启动。关掉开关即原样还原，过程记录在 `/userdisk/penclash/browser_patch.log` 与 `restart_ui.log`。
- 浏览器只有在真正打开网页时才启动，笔上没有可脚本化的触摸注入，验证靠 `core.log` + `/connections` 取证。
