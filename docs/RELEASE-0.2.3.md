## 0.2.3 — 数据目录改为 app 专属 data（修正上架驳回项）

上架审核意见：**「在 /userdisk 下拉屎了，请放在 app 自己专属的 data 下，每个 appid 都有自己的 data」**。

### 改动

1. 运行数据从 `/userdisk/penclash/` 迁到本应用专属目录
   `/userdisk/secondary/miniapp/data/mini_app/pkg/8001795325325330/data/`。
2. `core.js` 新增 `ensureRoot()`：启动时 `mkdir -p data/{core,profiles,geo}`；若发现旧的
   `/userdisk/penclash/`，一次性 `mv` 过来再 `rm -rf`（老用户升级零操作）。
3. `envproxy.js` / `proxyenv.js` 里 marker、wrapper、日志、脚本路径全部改到新 data 目录。
4. 顺带清掉早期测试留在 `/userdisk` 根下的 `bd_fps.sh`、`bd_restart.sh`、`cfg30.bak`、`cfg60.json`。

### 真机验证

- `PC dataroot /userdisk/secondary/miniapp/data/mini_app/pkg/8001795325325330/data`
- 目录内：`GeoIP.dat`、`GeoSite.dat`、`country.mmdb`、`config.yaml`、`core/mihomo`、`profiles/{demo,real-local,real_sub}.yaml`、`proxy_env.on`、`runDictPen.proxy`
- `PC profiles n=3 [demo.yaml, real-local.yaml, real_sub.yaml]`
- `/userdisk/penclash` 已不存在
- 内核从新目录启动正常：`PID 4024`、`已启动（代理端口 7890）`

### 包

- `8001795325325330.0_2_3.amr`，137879 B
- SHA256 `6D29B9FF66BE10F0E5B1FFA4125FBE363C52F991C1E390B74526D770554AE941`
