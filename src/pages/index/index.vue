<template>
  <div class="page">
    <div class="head">
      <image class="logo" :src="ic.logo" :width="N.logo" :height="N.logo"></image>
      <text class="title">PenClash</text>
      <text class="sub">{{ running ? '运行中 · ' + version : '未运行' }}</text>
      <div class="grow"></div>
      <div class="pillBtn" :class="running ? 'pillOn' : 'pillOff'" @click="onToggleRun">
        <text class="pillTxt">{{ running ? '停止' : '启动' }}</text>
      </div>
    </div>

    <div class="tabs">
      <div class="tab" :class="view === 'home' ? 'tabOn' : 'tabOff'" @click="setView('home')"><text class="tabTxt">概览</text></div>
      <div class="tab" :class="view === 'nodes' ? 'tabOn' : 'tabOff'" @click="setView('nodes')"><text class="tabTxt">节点</text></div>
      <div class="tab" :class="view === 'subs' ? 'tabOn' : 'tabOff'" @click="setView('subs')"><text class="tabTxt">订阅</text></div>
      <div class="tab" :class="view === 'settings' ? 'tabOn' : 'tabOff'" @click="setView('settings')"><text class="tabTxt">设置</text></div>
      <div class="grow"></div>
      <text class="noteTxt">{{ note }}</text>
      <text v-if="view === 'nodes'" class="abtn abtnNarrow" @click="testAll">{{ testing ? '测速中' : '全部测速' }}</text>
    </div>

    <scroller class="body">
      <div class="bodyIn">
        <!-- 概览 -->
        <div v-if="view === 'home'">
          <div v-if="!coreOk" class="dlBar">
            <text class="dlTxt">还没下载核心（mihomo，约 20MB 压缩包）</text>
            <div class="grow"></div>
            <text class="abtn" @click="onDownloadCore">下载核心</text>
          </div>
          <div class="cards">
            <div class="card">
              <text class="k">状态</text>
              <text class="v">{{ running ? '核心运行中' : '核心未运行' }}</text>
              <text class="hint">{{ running ? 'PID ' + pid : '点右上角「启动」' }}</text>
            </div>
            <div class="card">
              <text class="k">模式</text>
              <text class="v">{{ modeText }}</text>
              <text class="hint">规则 / 全局 / 直连</text>
            </div>
            <div class="card">
              <text class="k">流量</text>
              <text class="v">↓ {{ downSpeed }}  ↑ {{ upSpeed }}</text>
              <text class="hint">连接 {{ connCount }} 条</text>
            </div>
          </div>
          <div class="row">
            <text class="rowK">当前节点</text>
            <text class="rowV">{{ current }}</text>
          </div>
          <div class="row">
            <text class="rowK">本地代理</text>
            <text class="rowV">127.0.0.1:7890（HTTP/SOCKS）· 7891 SOCKS</text>
          </div>
        </div>

        <!-- 节点 -->
        <div v-if="view === 'nodes'">
          <scroller class="gscroll" scroll-direction="horizontal">
            <div class="grow-row">
              <div v-for="(g, gi) in groups" :key="gi" class="chip" :class="gi === groupIdx ? 'chipOn' : 'chipOff'" @click="pickGroup(gi)">
                <text class="chipTxt">{{ g.name }}</text>
              </div>
            </div>
          </scroller>
          <div v-for="(n, ni) in nodes" :key="ni" class="nodeRow" @click="pickNode(n.raw)">
            <text class="nodeName" :class="n.raw === currentRaw ? 'nodeOn' : 'nodeOff'">{{ n.name }}</text>
            <div class="grow"></div>
            <text class="nodeDelay" :class="delayClass(n.delay)">{{ delayText(n.delay) }}</text>
          </div>
          <text v-if="!nodes.length" class="empty">还没有节点：先去「订阅」加一条订阅链接</text>
        </div>

        <!-- 订阅 -->
        <div v-if="view === 'subs'">
          <div class="chips">
            <text class="abtn" @click="onAddSub">添加订阅</text>
            <text class="abtn" @click="onUpdateSub">更新当前</text>
            <text class="abtn2" @click="onShowProfiles">刷新列表</text>
            <text class="abtn2" @click="onScanLocal">{{ localBusy ? '扫描中' : '导入文件' }}</text>
          </div>
          <div v-for="(p, pi) in profiles" :key="pi" class="nodeRow">
            <text class="nodeName nodeOff">{{ p }}</text>
            <div class="grow"></div>
            <div class="miniBtn" @click="onUseProfile(p)"><text class="miniTxt">启用</text></div>
          </div>
          <text v-if="!profiles.length" class="empty">还没有订阅。可以「添加订阅」粘贴链接，或把 yaml 放到 /userdisk/Favorite 后点「导入文件」。</text>
          <div v-for="(f, fi) in localFiles" :key="'f' + fi" class="nodeRow">
            <text class="nodeName nodeOff">{{ f }}</text>
            <div class="grow"></div>
            <div class="miniBtn" @click="onImportLocal(f)"><text class="miniTxt">导入</text></div>
          </div>
          <text v-if="localFiles.length" class="empty">上面来自 {{ localDir }}（点右侧「导入」即复制到订阅目录并启用）</text>
        </div>

        <!-- 设置 -->
        <div v-if="view === 'settings'">
          <div class="row">
            <text class="rowK">运行模式</text>
            <div class="grow"></div>
            <div class="miniBtn" :class="mode === 'rule' ? 'miniOn' : 'miniOff'" @click="setMode2('rule')"><text class="miniTxt">规则</text></div>
            <div class="miniBtn" :class="mode === 'global' ? 'miniOn' : 'miniOff'" @click="setMode2('global')"><text class="miniTxt">全局</text></div>
            <div class="miniBtn" :class="mode === 'direct' ? 'miniOn' : 'miniOff'" @click="setMode2('direct')"><text class="miniTxt">直连</text></div>
          </div>
          <div class="row">
            <text class="rowK">核心</text>
            <text class="rowV">{{ version || '未运行' }}</text>
          </div>
          <div class="row">
            <text class="rowK">其他小程序走代理</text>
            <div class="grow"></div>
            <text class="rowV">{{ envOn ? (envHits ? (envPatched ? '已注入 · 浏览器' + envPatched + '个' : '已注入') : '等重启') : '关闭' }}</text>
            <text class="abtn" @click="onToggleEnvProxy">{{ envOn ? '关闭' : '开启' }}</text>
          </div>
          <text class="hint2">把宿主的 http(s)_proxy 指向本地 {{ proxyAddr }}，走 libcurl 的小程序会随之走代理（实测：元素周期表用的 Chromium 内核不读代理设置，无法接管）。切换时本应用会重启一次 UI（约 8 秒）。系统级流量仍不接管。</text>
          <div class="chips">
            <text class="abtn" @click="onOpenLog">查看日志</text>
            <div class="chip chipOff" @click="onRestart"><text class="chipTxt">重启核心</text></div>
            <div class="chip chipOff" @click="onClearConn"><text class="chipTxt">清空连接</text></div>
          </div>
        </div>
      </div>
    </scroller>

    <!-- 日志浮层 -->
    <div v-if="logOpen" class="logWrap">
      <div class="logHead">
        <text class="logTitle">核心日志</text>
        <div class="grow"></div>
        <div class="miniBtn miniOff" @click="loadLog"><text class="miniTxt">刷新</text></div>
        <div class="miniBtn miniOff" @click="closeLog"><text class="miniTxt">关闭</text></div>
      </div>
      <scroller class="logScroll">
        <text class="logTxt">{{ logText }}</text>
      </scroller>
    </div>
  </div>
</template>

<script>
import { status, start, stop, restart, tailLog, ensureConfig, coreExists, startDownloadCore, downloadState, coreVersion, ROOT, PROFILES, startGeoDownload, geoDownloadDone, ensureRoot } from '../../services/core.js';
// 笔上没有 emoji 字体：显示名去掉 emoji / 不可见选择符，请求仍用原始名
function stripIcon(str) {
  var out = '';
  var s2 = String(str || '');
  for (var i = 0; i < s2.length; i++) {
    var c = s2.charCodeAt(i);
    if (c === 0xfe0f || c === 0x200d || c === 0x20e3) continue;
    if (c >= 0xd800 && c <= 0xdfff) continue;
    if (c >= 0x2190 && c <= 0x2bff) continue;
    if (c >= 0xfe00 && c <= 0xfe0f) continue;
    out += s2.charAt(i);
  }
  return out.replace(/^\s+/, '').replace(/\s+$/, '');
}

import { proxies, selectProxy, delay, configs, setMode, connections, closeAllConnections, loadConfig } from '../../services/api.js';
import { fetchProfile, listProfiles, activateFile, scanLocal, importLocal } from '../../services/sub.js';
import { state as envState, enable as envEnable, disable as envDisable } from '../../services/envproxy.js';
import { readText, writeTextAtomic } from '../../services/shell.js';
import { InputSession } from '../../services/input.js';
import icLogo from '../../assets/logo.png';

const SUB_FILE = ROOT + '/subs.json';

function screenW() {
  try {
    if (typeof WXEnvironment !== 'undefined' && WXEnvironment && WXEnvironment.deviceWidth > 0) {
      return Number(WXEnvironment.deviceWidth);
    }
  } catch (e) {}
  return 960;
}

export default {
  data() {
    return {
      ic: { logo: icLogo },
      view: 'home',
      running: false,
      pid: '',
      version: '',
      mode: '',
      downSpeed: '0 B/s',
      upSpeed: '0 B/s',
      connCount: 0,
      groups: [],
      groupIdx: 0,
      nodes: [],
      current: '',
      envOn: false,
      envHits: 0,
      envPatched: 0,
      envBusy: false,
      proxyAddr: '127.0.0.1:7890',
      currentRaw: '',
      testing: false,
      profiles: [],
      localFiles: [],
      localBusy: false,
      localDir: '/userdisk/Favorite',
      logOpen: false,
      logText: '',
      note: '',
      lastDown: 0,
      lastUp: 0,
      lastTs: 0,
      busy: false,
      coreOk: true,
      coreMsg: 0
    };
  },
  computed: {
    N() {
      const sw = screenW();
      return { logo: Math.round(sw * 0.042) };
    },
    modeText() {
      var m = this.mode || '';
      if (m === 'rule') return '规则';
      if (m === 'global') return '全局';
      if (m === 'direct') return '直连';
      return m || '—';
    }
  },
  mounted() {
    console.warn('PC page mount');

    var _self0 = this;
    ensureRoot()
      .then(function (r) {
        console.warn('PC dataroot ' + r);
        _self0.boot();
      })
      .catch(function (e) {
        console.warn('PC dataroot err ' + e);
        _self0.boot();
      });

  },
  onHide() {
    this.stopTimer();
  },
  onShow() {
    if (this.timer) return;
    this.startTimer();
  },
  onUnload() {
    this.stopTimer();
  },
  methods: {
    disposeInput() {
      try {
        if (this._input) this._input.dispose();
      } catch (e) {}
    },
    boot() {
      var self = this;
      coreExists()
        .then(function (has) {
          self.coreOk = has;
          if (!has) self.note = '未检测到核心，点「下载核心」';
          return ensureConfig();
        })
        .then(function () {
          return self.refreshAll();
        })
        .then(function () {
          self.loadProfiles();
        })
        .catch(function (e) {
          console.warn('PC boot err ' + ((e && e.message) || e));
        });
      this.startTimer();
    },
    startTimer() {
      var self = this;
      this.stopTimer();
      this.timer = setInterval(function () {
        if (self.running) self.pollTraffic();
      }, 3000);
    },
    stopTimer() {
      if (this.timer) {
        clearInterval(this.timer);
        this.timer = null;
      }
    },
    refreshAll() {
      var self = this;
      return status()
        .then(function (st) {
          self.running = st.running;
          self.pid = st.pid;
          self.version = st.version;
          if (st.mode) self.mode = st.mode;
          console.warn('PC status running=' + st.running + ' pid=' + st.pid + ' v=' + st.version);
          if (!st.running) return null;
          return self.loadProxies();
        })
        .then(function () {
          if (self.running) return self.pollTraffic();
        })
        .catch(function (e) {
          console.warn('PC refresh err ' + ((e && e.message) || e));
        });
    },
    loadProxies() {
      var self = this;
      return proxies().then(function (r) {
        if (!r.ok || !r.data || !r.data.proxies) return;
        var all = r.data.proxies;
        var gs = [];
        var glob = null;
        Object.keys(all).forEach(function (k) {
          var p = all[k];
          if (p && p.all && p.all.length) {
            var item = {
              name: stripIcon(k),
              raw: k,
              now: stripIcon(p.now || ''),
              type: p.type || '',
              nodes: p.all.slice(0)
            };
            // GLOBAL 是框架内置的全量组，放最后，避免默认选中它导致「当前节点 = DIRECT」
            if (k === 'GLOBAL') glob = item;
            else gs.push(item);
          }
        });
        if (glob) gs.push(glob);
        self.groups = gs;
        if (self.groupIdx >= gs.length) self.groupIdx = 0;
        self.applyGroup();
        console.warn('PC proxies groups=' + gs.length + ' first=' + (gs[0] ? gs[0].name : ''));
      });
    },
    applyGroup() {
      var g = this.groups[this.groupIdx];
      if (!g) {
        this.nodes = [];
        this.current = '';
        return;
      }
      var dl = this.delayMap || {};
      this.nodes = (g.nodes || []).map(function (n) {
        return { name: stripIcon(n), raw: n, delay: dl[g.raw + '/' + n] };
      });
      this.current = stripIcon(g.now || '');
      this.currentRaw = g.now || '';
    },
    pickGroup(i) {
      this.groupIdx = i;
      this.applyGroup();
    },
    delayText(d) {
      if (d === undefined || d === null) return '';
      if (d < 0) return '超时';
      return d + 'ms';
    },
    delayClass(d) {
      if (d === undefined || d === null) return 'dlNone';
      if (d < 0) return 'dlBad';
      if (d < 200) return 'dlGood';
      if (d < 600) return 'dlMid';
      return 'dlBad';
    },
    pickNode(name) {
      var g = this.groups[this.groupIdx];
      if (!g || !this.running) {
        this.note = '先启动核心再切节点';
        return;
      }
      var self = this;
      selectProxy(g.raw, name).then(function (r) {
        if (r.ok) {
          self.current = stripIcon(name);
          self.currentRaw = name;
          g.now = name;
          self.note = '已切到 ' + stripIcon(name);
          self.pickGroup(self.groupIdx);
        } else {
          self.note = '切换失败（' + r.status + '）';
        }
      });
    },
    testAll() {
      if (!this.running) {
        this.note = '先启动核心';
        return;
      }
      var g = this.groups[this.groupIdx];
      if (!g) return;
      var self = this;
      var list = (g.nodes || []).slice(0, 16);
      this.testing = true;
      this.note = '测速中…';
      var dm = this.delayMap || {};
      var i = 0;
      function step() {
        if (i >= list.length) {
          self.testing = false;
          self.delayMap = dm;
          self.applyGroup();
          self.note = '测速完成';
          return;
        }
        var name = list[i++];
        delay(name, null, 4000)
          .then(function (r) {
            dm[g.raw + '/' + name] = r.ok && r.data && typeof r.data.delay === 'number' ? r.data.delay : -1;
          })
          .catch(function () {
            dm[g.raw + '/' + name] = -1;
          })
          .then(step);
      }
      step();
    },
    pollTraffic() {
      var self = this;
      return connections()
        .then(function (r) {
          if (!r.ok || !r.data) return;
          var d = r.data;
          var down = d.downloadTotal || 0;
          var up = d.uploadTotal || 0;
          var now = Date.now();
          if (self.lastTs) {
            var dt = (now - self.lastTs) / 1000;
            if (dt > 0) {
              self.downSpeed = self.fmt((down - self.lastDown) / dt) + '/s';
              self.upSpeed = self.fmt((up - self.lastUp) / dt) + '/s';
            }
          }
          self.lastDown = down;
          self.lastUp = up;
          self.lastTs = now;
          self.connCount = (d.connections || []).length;
        })
        .catch(function () {});
    },
    fmt(n) {
      if (!n || n < 0) n = 0;
      if (n < 1024) return Math.round(n) + ' B';
      if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' K';
      return (n / 1024 / 1024).toFixed(1) + ' M';
    },
    onDownloadCore() {
      if (this.busy) return;
      var self = this;
      this.busy = true;
      this.note = '正在后台下载核心…';
      console.warn('PC core download start');
      startDownloadCore();
      var tick = 0;
      var poll = function () {
        downloadState().then(function (st) {
          if (st.ok) {
            self.busy = false;
            self.coreOk = true;
            self.note = '核心已就绪';
            console.warn('PC core ready size=' + st.size);
            return coreVersion().then(function (v) {
              if (v) self.note = '核心已就绪 ' + v;
            });
          }
          if (st.done) {
            self.busy = false;
            self.note = '核心下载失败（rc=' + st.rc + '）';
            console.warn('PC core download fail rc=' + st.rc + ' size=' + st.size);
            return;
          }
          tick++;
          var mb = st.size > 0 ? (st.size / 1048576).toFixed(1) + 'MB' : '0MB';
          self.note = '下载中… ' + mb + (tick > 3 && st.size === 0 ? '（等待响应）' : '');
          setTimeout(poll, 1500);
        });
      };
      setTimeout(poll, 1200);
    },
    onToggleRun() {
      if (this.busy) return;
      var self = this;
      this.busy = true;
      this.note = this.running ? '正在停止…' : '正在启动…';
      var p = this.running ? Promise.resolve(stop()) : Promise.resolve(start());
      p.then(function () {
        return new Promise(function (res) {
          setTimeout(res, 1800);
        });
      })
        .then(function () {
          self.busy = false;
          self.note = '';
          return self.refreshAll();
        })
        .then(function () {
          self.note = self.running ? '已启动（代理端口 7890）' : '已停止';
        });
    },
    onRestart() {
      var self = this;
      this.note = '重启中…';
      Promise.resolve(restart())
        .then(function () {
          return new Promise(function (res) {
            setTimeout(res, 1800);
          });
        })
        .then(function () {
          return self.refreshAll();
        })
        .then(function () {
          self.note = '已重启';
        });
    },
    setMode2(m) {
      if (!this.running) {
        this.note = '先启动核心';
        return;
      }
      var self = this;
      setMode(m).then(function (r) {
        if (r.ok) {
          self.mode = m;
          self.note = '模式：' + self.modeText;
        } else {
          self.note = '切换模式失败';
        }
      });
    },
    onClearConn() {
      var self = this;
      closeAllConnections().then(function () {
        self.connCount = 0;
        self.note = '已清空连接';
      });
    },
    onShowProfiles() {
      this.loadProfiles();
    },
    loadProfiles() {
      var self = this;
      return listProfiles().then(function (list) {
        self.profiles = list;
        console.warn('PC profiles n=' + list.length + ' [' + list.join(',') + ']');
      });
    },
    onUseProfile(name) {
      this.activateProfile(name);
    },
    activateProfile(name, retried) {
      var self = this;
      var path = PROFILES + '/' + name;
      this.note = '正在启用 ' + name + '…';
      activateFile(path, name).then(function (r) {
        console.warn('PC activate ' + name + ' ok=' + r.ok + ' status=' + r.status + ' needGeo=' + r.needGeo + ' geoHint=' + r.geoHint + ' msg=' + (r.message || ''));
        if (r.ok) {
          self.note = '已启用 ' + name;
          self.current = name;
          self.saveCurrent(name);
          self.refreshAll();
          return;
        }
        if ((r.needGeo || r.geoHint) && !retried) {
          self.note = '下载 GeoIP 数据…';
          startGeoDownload();
          self.pollGeo(name, 0);
          return;
        }
        self.note = '启用失败：' + (r.message || '');
      });
    },
    pollGeo(name, n) {
      var self = this;
      if (n > 90) {
        self.note = 'GeoIP 数据下载超时';
        return;
      }
      geoDownloadDone().then(function (g) {
        if (g.ok) {
          self.note = 'GeoIP 数据已就绪，正在启用…';
          self.activateProfile(name, true);
          return;
        }
        if (g.done) {
          self.note = 'GeoIP 数据下载失败（' + (g.missing || []).join('/') + '）';
          return;
        }
        self.note = '下载 GeoIP 数据…' + (n % 2 === 0 ? '' : '·');
        setTimeout(function () {
          self.pollGeo(name, n + 1);
        }, 2000);
      });
    },
    saveCurrent(name) {
      writeTextAtomic(SUB_FILE, JSON.stringify({ current: name }));
    },
    onAddSub() {
      var self = this;
      this.askText('粘贴订阅链接', 'https://...', function (text) {
        if (!text) return;
        var name = self.subNameFrom(text);
        self.note = '下载订阅…';
        console.warn('PC sub add ' + name + ' len=' + String(text).length);
        fetchProfile(text, name).then(function (r) {
          console.warn('PC sub add done ok=' + r.ok + ' msg=' + (r.message || ''));
          if (!r.ok) {
            self.note = '导入失败：' + (r.message || '');
            return;
          }
          self.profileUrl = String(text);
          self.pendingUrl = { name: name, url: String(text) };
          writeTextAtomic(PROFILES + '/' + name + '.url', String(text));
          self.loadProfiles();
          self.activateProfile(name);
        });
      });
    },
    subNameFrom(url) {
      var s2 = String(url || '');
      var host = '';
      var m = s2.match(/^https?:\/\/([^\/]+)/);
      if (m) host = m[1].replace(/[^0-9A-Za-z.-]/g, '');
      var d = new Date();
      var stamp = String(d.getMonth() + 1) + String(d.getDate()) + '-' + String(d.getHours()) + String(d.getMinutes());
      return (host || 'sub') + '-' + stamp;
    },
    onUpdateSub() {
      var self = this;
      var name = this.pickProfileName();
      if (!name) {
        self.note = '还没有订阅';
        return;
      }
      this.note = '更新订阅…';
      var urlFile = PROFILES + '/' + name + '.url';
      readText(urlFile, 800).then(function (t) {
        var u = String(t || '').trim();
        if (!u) {
          self.note = '这条订阅没有保存链接，请重新添加';
          return;
        }
        return fetchProfile(u, name).then(function (r) {
          if (!r.ok) {
            self.note = '更新失败：' + (r.message || '');
            return;
          }
          self.note = '已下载，正在启用…';
          self.activateProfile(name);
        });
      });
    },
    pickProfileName() {
      return this.profiles[0] || '';
    },
    onOpenLog() {
      this.logOpen = true;
      this.loadLog();
    },
    closeLog() {
      this.logOpen = false;
    },
    loadLog() {
      var self = this;
      tailLog(120)
        .then(function (t) {
          self.logText = String(t || '（空）').slice(-6000);
        })
        .catch(function () {
          self.logText = '读取日志失败';
        });
    },
    askText(title, placeholder, cb) {
      var self = this;
      try {
        if (!this._input) this._input = new InputSession();
        this.note = title;
        this._input
          .open({ placeholder: placeholder || '请输入', maxlength: 512 })
          .then(function (r) {
            console.warn('PC input confirmed=' + (r && r.confirmed) + ' len=' + (r && r.text ? r.text.length : 0) + ' err=' + ((r && r.error) || ''));
            if (r && r.confirmed && r.text) cb(String(r.text).trim());
          });
      } catch (e) {
        console.warn('PC input fail ' + (e && e.message));
        this.note = '输入法不可用';
      }
    },
    onScanLocal() {
      var self = this;
      if (this.localBusy) return;
      this.localBusy = true;
      this.note = '扫描文件夹…';
      scanLocal()
        .then(function (list) {
          self.localFiles = list;
          self.note = list.length ? '找到 ' + list.length + ' 个配置文件' : '没找到 yaml/conf 文件';
          console.warn('PC local scan n=' + list.length);
        })
        .catch(function () {
          self.note = '扫描失败';
        })
        .then(function () {
          self.localBusy = false;
        });
    },
    onImportLocal(file) {
      var self = this;
      this.note = '导入中…';
      console.warn('PC local import ' + file);
      importLocal(file).then(function (r) {
        console.warn('PC local import done ok=' + r.ok + ' msg=' + (r.message || ''));
        if (!r.ok) {
          self.note = '导入失败：' + (r.message || '');
          return;
        }
        self.note = '已导入并启用';
        self.onShowProfiles();
      });
    },
    setView(v) {
      this.view = v;
      if (v === 'subs') {
        this.loadProfiles();
        if (!this.localFiles.length) this.onScanLocal();
      }
      if (v === 'nodes' && this.running) this.loadProxies();
      if (v === 'settings') this.loadEnvProxy();
    },
    loadEnvProxy() {
      var self = this;
      return envState().then(function (st) {
        self.envOn = st.on;
        self.envHits = st.envHits;
      self.envPatched = st.patched || 0;
        console.warn('PC envproxy on=' + st.on + ' mounted=' + st.mounted + ' hits=' + st.envHits + ' browsers=' + (st.patched || 0));
      });
    },
    onToggleEnvProxy() {
      var self = this;
      if (this.envBusy) return;
      this.envBusy = true;
      var turningOn = !this.envOn;
      this.note = turningOn ? '正在开启（8 秒后重启 UI）…' : '正在关闭（8 秒后重启 UI）…';
      var APPID = '8001795325325330';
      var p = turningOn ? envEnable(this.proxyAddr, APPID, 8) : envDisable(APPID, 8);
      p.then(function (r) {
        console.warn('PC envproxy toggle on=' + turningOn + ' ok=' + r.ok + ' msg=' + (r.message || ''));
        if (!r.ok) {
          self.note = '操作失败：' + (r.message || '');
          self.envBusy = false;
          return;
        }
        self.note = 'UI 即将重启…';
      });
    }
  }
};
</script>

<style lang="less" scoped>
@import '../../styles/base.less';

.page {
  width: 100vw;
  height: 100vh;
  background-color: #000000;
}
.head {
  flex-direction: row;
  align-items: center;
  padding-left: 1.6vw;
  padding-right: 1.6vw;
  padding-top: 0.8vh;
  padding-bottom: 0.6vh;
}
.logo {
  width: 3.6vw;
  height: 3.6vw;
  border-radius: 0.9vw;
  margin-right: 1vw;
}
.title {
  font-size: 1.85vw;
  line-height: 2.3vw;
  color: #e9ecf0;
  margin-right: 1.2vw;
}
.sub {
  font-size: 1.4vw;
  color: #8a929e;
}
.grow {
  flex: 1;
}
.pillBtn {
  height: 5vw;
  padding-left: 2.6vw;
  padding-right: 2.6vw;
  border-radius: 2.5vw;
  justify-content: center;
  align-items: center;
}
.pillOn {
  background-color: #3a2b5c;
}
.pillOff {
  background-color: #7c5cff;
}
.pillTxt {
  font-size: 1.6vw;
  color: #ffffff;
}
.tabs {
  flex-direction: row;
  align-items: center;
  padding-left: 1.6vw;
  padding-right: 1.6vw;
  height: 4.8vw;
}
.tab {
  height: 4.3vw;
  padding-left: 2.4vw;
  padding-right: 2.4vw;
  border-radius: 3.3vw;
  justify-content: center;
  align-items: center;
  margin-right: 0.8vw;
}
.tabOn {
  background-color: #262a32;
}
.tabOff {
  background-color: #12141a;
}
.tabTxt {
  font-size: 1.7vw;
  color: #e9ecf0;
}
.noteTxt {
  font-size: 1.3vw;
  color: #7c5cff;
}
.body {
  flex: 1;
}
.bodyIn {
  padding-left: 1.6vw;
  padding-right: 1.6vw;
  padding-bottom: 1.2vh;
}
.cards {
  flex-direction: row;
}
.card {
  flex: 1;
  background-color: #17191e;
  border-radius: 1.2vw;
  padding: 1vw 1.4vw;
  margin-right: 1vw;
  margin-bottom: 1vh;
}
.k {
  font-size: 1.3vw;
  color: #8a929e;
}
.v {
  font-size: 1.9vw;
  color: #e9ecf0;
  margin-top: 0.4vh;
}
.hint {
  font-size: 1.2vw;
  color: #6b7280;
  margin-top: 0.3vh;
}
.row {
  flex-direction: row;
  align-items: center;
  background-color: #17191e;
  border-radius: 1vw;
  padding: 0.5vw 1.5vw;
  margin-bottom: 0.8vh;
}
.rowK {
  font-size: 1.6vw;
  color: #8a929e;
  width: 16vw;
}
.rowV {
  font-size: 1.6vw;
  color: #e9ecf0;
}
.chips {
  flex-direction: row;
  flex-wrap: wrap;
  margin-bottom: 0.6vh;
}
.chip {
  height: 5.2vw;
  padding-left: 2.2vw;
  padding-right: 2.2vw;
  border-radius: 2.9vw;
  justify-content: center;
  align-items: center;
  margin-right: 0.8vw;
  margin-bottom: 0.6vh;
}
.chipOn {
  background-color: #7c5cff;
}
.chipOff {
  background-color: #1c1f26;
}
.chipAct {
  background-color: #22d3ee;
}
.chipTxt {
  font-size: 1.6vw;
  color: #ffffff;
}
.nodeRow {
  flex-direction: row;
  align-items: center;
  background-color: #17191e;
  border-radius: 1vw;
  padding: 1.25vw 1.5vw;
  margin-bottom: 0.6vh;
}
.nodeName {
  font-size: 1.7vw;
}
.nodeOn {
  color: #7c5cff;
}
.nodeOff {
  color: #e9ecf0;
}
.nodeDelay {
  font-size: 1.55vw;
}
.dlNone {
  color: #4b5563;
}
.dlGood {
  color: #34d399;
}
.dlMid {
  color: #fbbf24;
}
.dlBad {
  color: #ff6b6b;
}
.empty {
  font-size: 1.4vw;
  color: #6b7280;
  margin-top: 1vh;
}
.miniBtn {
  height: 5.8vw;
  padding-left: 2.2vw;
  padding-right: 2.2vw;
  border-radius: 2.9vw;
  justify-content: center;
  align-items: center;
  margin-left: 0.6vw;
}
.miniOn {
  background-color: #7c5cff;
}
.miniOff {
  background-color: #262a32;
}
.miniTxt {
  font-size: 1.55vw;
  color: #ffffff;
}
.logWrap {
  position: absolute;
  left: 0;
  top: 0;
  width: 100vw;
  height: 100vh;
  background-color: #000000;
}
.logHead {
  flex-direction: row;
  align-items: center;
  height: 8vh;
  padding-left: 1.6vw;
  padding-right: 1.6vw;
}
.logTitle {
  font-size: 1.7vw;
  color: #e9ecf0;
}
.logScroll {
  flex: 1;
  padding-left: 1.6vw;
  padding-right: 1.6vw;
  padding-bottom: 1vh;
}
.logTxt {
  font-size: 1.15vw;
  line-height: 2.2vh;
  color: #9aa3af;
}
.chip{flex-grow:0;flex-shrink:0;}
.chipAct{width:12vw;}
.actTxt{width:9.6vw;text-align:center;line-height:4.6vw;}
.abtn{width:14vw;height:6.4vw;line-height:6.4vw;text-align:center;font-size:1.65vw;color:#04121a;background-color:#22d3ee;border-radius:3.2vw;margin-left:0.8vw;margin-bottom:0.6vh;}
.abtn2{width:14vw;height:6.4vw;line-height:6.4vw;text-align:center;font-size:1.65vw;color:#e9ecf0;background-color:#1c1f26;border-radius:3.2vw;margin-left:0.8vw;margin-bottom:0.6vh;}
.dlBar{flex-direction:row;align-items:center;background-color:#2a1f12;border-radius:1vw;padding:0.7vw 1.2vw;margin-bottom:0.8vh;}
.dlTxt{font-size:1.35vw;color:#f6d365;}
.hint2{font-size:1.35vw;line-height:1.9vw;color:#8b9199;margin-top:0.4vh;margin-bottom:1vh;padding-left:0.4vw;padding-right:0.4vw;}
.gscroll{height:6.6vw;}
.grow-row{flex-direction:row;align-items:center;padding-bottom:0.4vh;}
.abtnNarrow{width:11vw;margin-left:1vw;}
</style>
