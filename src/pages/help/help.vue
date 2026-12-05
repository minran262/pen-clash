<template>
  <div class="page">
    <scroller class="scroll">
      <div class="wrap">
        <text class="h1">PenClash 是什么</text>
        <text class="p">把 mihomo（Clash.Meta）核心跑在词典笔上，用这个应用管订阅、切节点、看流量。核心是一个独立的原生进程，退出小程序它也继续跑。</text>

        <text class="h1">它能做什么</text>
        <text class="p">· 起停/重启核心，读版本、模式、实时流量与连接数</text>
        <text class="p">· 导入 Clash 订阅链接，一键启用、随时更新</text>
        <text class="p">· 列出代理组与节点，点一下切换，支持批量测延迟</text>
        <text class="p">· 规则 / 全局 / 直连 三种模式切换，查看核心日志</text>

        <text class="h1">它不能做什么（重要）</text>
        <text class="p">这台笔没有 /dev/net/tun、也没有 iptables，所以核心**没法接管整机流量**（不能做透明代理）。它提供的是本地代理端点：</text>
        <text class="p">HTTP  http://127.0.0.1:7890　SOCKS5  127.0.0.1:7890 / 7891</text>
        <text class="p">需要走代理的程序，得自己指定这个端点（例如 curl -x）。</text>

        <text class="h1">订阅格式</text>
        <text class="p">支持标准 Clash 订阅（含 proxies / proxy-groups / rules）。导入时会自动接管端口、API 地址这些顶层项，不会跟订阅里写的冲突。</text>
        <text class="p">GeoIP/GeoSite 走镜像自动下载，不用手动放文件。</text>

        <text class="h1">注意</text>
        <text class="p">· 首次启动会下载 geo 数据，慢一点是正常的</text>
        <text class="p">· 核心日志在 /userdisk/penclash/core.log，设置页可以直接看</text>
        <text class="p">· 系统盘只读，核心和配置都放在 /userdisk/penclash 下</text>
      </div>
    </scroller>
  </div>
</template>

<script>
export default {
  data() {
    return {};
  }
};
</script>

<style lang="less" scoped>
@import '../../styles/base.less';

.page {
  width: 100vw;
  height: 100vh;
  background-color: #0b0c0e;
}
.scroll {
  flex: 1;
}
.wrap {
  padding: 1.6vw 2vw 2vh 2vw;
}
.h1 {
  font-size: 1.8vw;
  color: #7c5cff;
  margin-top: 1.2vh;
  margin-bottom: 0.4vh;
}
.p {
  font-size: 1.45vw;
  line-height: 3.4vh;
  color: #c7ccd4;
}
</style>
