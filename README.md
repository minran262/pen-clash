# PenClash（词典笔 miniapp）

把 [FlClash](https://github.com/concord-net/FlClash) 的核心能力搬到有道词典笔上：**用 mihomo 内核 + 一个 960×266 的小程序界面**管理订阅、节点、模式和日志。

> UI 不还原 FlClash（笔上只有 960×266 触摸屏，且没有 Flutter），**只还原核心功能**：
> 内核启停、订阅导入/启用、节点列表与切换、延迟测速、模式切换（规则/全局/直连）、流量与连接数、运行日志。

- appid：`8001795325325330`　版本：`0.2.0`
- 产物：`8001795325325330.0_2_0.amr`
- 设备实测：`YoudaoDictionaryPen-070`（RK3562 / aarch64 / 960×266）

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

## 0.2.0 变更（2026-12-05，用户反馈六条）

产物 `8001795325325330.0_2_0.amr`，136701 B，SHA256 `D8DA58F61F1F353448C6F31210EC4847D2DAD2D4BCD04CDFCCC25E69C566AB29`。

1. **测速结果不显示** —— `testAll()` 把结果写进 `dm[组显示名 + '/' + 节点显示名]`，而渲染时读 `dl[组原始名 + '/' + 节点原始名]`；`stripIcon` 去掉 emoji 后两个 key 永远对不上。改成两边统一用原始名，现在超时显示红色「超时」、正常显示绿色「137ms」。
2. **按键过小** —— 顶栏 pill 6.6vw、tab 6vw、分组 chip 5.2vw、动作按钮 `.abtn 16vw×6.4vw`、节点行 padding 1.25vw；tab 行高度改用 vw 计算，避免 vh/vw 混算导致 tab 压住内容。
3. **背景改纯黑** —— `.page` / `.logWrap` 背景 `#0b0c0e → #000000`。
4. **添加订阅时输入法不可用** —— 原来读 `$falcon.jsapi.input`（这台笔上不能这样用）⇒ 直接报「输入法不可用」。改为 `global.Global()` + `startTextEdit` + `textEditFinished.on`，复用 bili-downloader 已验证的 `InputSession`（`src/services/input.js`，含 90s 看门狗与 dispose）。日志可见 `[input] startTextEdit uuid=… textLen=0`。
5. **新增「从文件夹导入配置」** —— 把 `.yaml/.yml/.conf` 放进 `/userdisk/Favorite`（或其下两层目录），订阅页点「导入文件」扫描 → 列表里点「导入」即复制到 `profiles/` 并启用。实现用 `/usr/bin/find … -maxdepth 2 -type f -name '*.yaml'` 逐条追加到临时文件，再在 JS 侧过滤，**不把订阅正文读进 JS**。
6. **重启 UI 从 20s 改 8s** —— `restartUiThenApp(appid, 8)`。

### 顺带修掉的两个隐性 bug

- **订阅列表永远为空**：`listProfiles()` 用 `/bin/sh -c 'ls -1 … | grep -v "^\." > .ls.txt'`，在宿主 `execShell` 里这条管道写出的文件读回是空的（同类问题此前在 `echo -n 0/1` 上也出现过）。改成 `ls -1 > 文件` + JS 侧过滤（非点开头、非 `.txt`、`.ya?ml`/`.conf`），实测 `PC profiles n=3 [demo.yaml,real-local.yaml,real_sub.yaml]`。
- **「当前分组」行多余**：放大后把节点列表挤出屏幕，删掉整行，「全部测速」挪到 tab 行右侧；分组 chips 改成单行横向 `scroller`（`scroll-direction="horizontal"`），不再换行。

## 可选功能：让其他小程序走代理

笔上没有 TUN/iptables，不能接管系统流量；但**宿主进程的环境变量**可以被注入，而 Chromium（「元素周期表」里的浏览器内核）与 libcurl 都读 `http_proxy/https_proxy`。

- 实现：`tools/runDictPen.proxy`（原 `/usr/bin/runDictPen` + 按 `/userdisk/penclash/proxy_env.on` 是否存在注入 `http_proxy/https_proxy/all_proxy/no_proxy`）→ `mount --bind` 到 `/usr/bin/runDictPen` → 重启 UI 树（`killall runDictPen` + kill miniapp，由 guardian_run 拉起）。
- 开关位置：设置页「其他小程序走代理」。开启/关闭都会重启一次 UI（8 秒），因为环境变量只在宿主启动时读一次。
- 真机验证：开启后 `/proc/<miniapp>/environ` 里有 `HTTPS_PROXY=http://127.0.0.1:7890`（`hits=8`）；关闭后挂载消失、marker 删除。
- 边界：只影响**读这些环境变量**的程序；不读 env 的进程仍直连。目标小程序是「元素周期表」（appid `8001237796221269`，Chromium 内核）。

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

系统层面没有 TUN、也没有 iptables，没法接管整机流量；但**可以给 miniapp 宿主注入代理环境变量**，这样它派生的子进程（尤其是那些内嵌 Chromium 的「伪装浏览器」小程序）会跟着走本地端口。

做法（`src/services/envproxy.js`）：

1. 把 `/usr/bin/runDictPen`（宿主 `/usr/bin/miniapp` 的启动脚本，由 `guardian_run` 守着）替换成「代理版」——用 `mount --bind` 把 `/userdisk/penclash/runDictPen.proxy` 盖上去（根文件系统是 erofs 只读，只能这么干）；
2. 代理版在开头读 `/userdisk/penclash/proxy_env.on`（内容就是代理地址），存在则 `export http_proxy/https_proxy/all_proxy/no_proxy`（大小写都导）后再 exec 原来的内容；
3. 环境变量只在宿主启动时读一次，所以开关必须**重启一次 UI 树**：`killall runDictPen` → `kill -9 $(pidof miniapp)` → 等 18 秒 → `miniapp_cli start <本应用>`。因为 kill 会把自己也杀掉，这段逻辑写进 `setsid nohup` 的独立脚本里执行；
4. 关闭时顺序相反：先 `killall runDictPen`（**脚本正在执行时文件是 busy 的，必须先杀再用 umount**），再 `umount`，再删标记文件。

真机验证（2026-12-05，同一台笔）：

- 开启后 `/proc/mounts` 出现 `/dev/mmcblk0p12 /usr/bin/runDictPen ext4 rw`；
- 重启后 `/proc/$(pidof miniapp)/environ` 里有 8 条 `*_proxy=`（`HTTPS_PROXY=http://127.0.0.1:7890`、`no_proxy=127.0.0.1,localhost,::1` 等），界面显示「已注入」；
- 关闭后 `mounts` 为空、标记文件删除、`environ` 里 proxy 条数归 0，界面回「关闭」。

边界：
- 只对**继承环境变量**的程序有效（libcurl、Chromium 等默认读 `http_proxy`）；不读环境变量的程序不受影响。
- 仍然不是系统级代理：系统服务、框架自身的 HTTP（笔记/商店/上传日志）不会走它。
- 打开「元素周期表」（appid `8001237796221269`，内嵌 Chromium）时它的浏览器子进程会继承这些变量；但 Chromium 只在真正打开网页时才启动，本机没有可脚本化的触摸注入，所以**「浏览器网页经代理出网」这一步我只验证到环境变量注入，未做端到端网页取证**。

