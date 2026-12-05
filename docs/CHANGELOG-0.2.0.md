## 0.2.0 变更（2026-12-05，用户反馈六条）

产物 `8001795325325330.0_2_0.amr`，136688 B，SHA256 `F75D8FD3B8569E0AE3F4460C8C2EBB45365A4B578E6A5F99602B75A09FEF302D`。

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
