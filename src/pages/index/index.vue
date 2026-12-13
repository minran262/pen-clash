<template>
  <div class="page">
    <!-- 顶栏 -->
    <div class="head">
      <image class="logo" :src="ic.logo"></image>
      <text class="title">PenClash</text>
      <text class="sub">{{ running ? '运行中 · ' + (version || '—') : '未运行' }}</text>
      <div class="grow"></div>
      <text class="pill" :class="running ? 'pillOn' : 'pillOff'" @click="onToggleRun">{{ busy ? '…' : (running ? '停止' : '启动') }}</text>
    </div>

    <!-- 分段导航 -->
    <div class="tabs">
      <text class="tab" :class="view === 'home' ? 'tabOn' : 'tabOff'" @click="setView('home')">概览</text>
      <text class="tab" :class="view === 'nodes' ? 'tabOn' : 'tabOff'" @click="setView('nodes')">节点</text>
      <text class="tab" :class="view === 'subs' ? 'tabOn' : 'tabOff'" @click="setView('subs')">订阅</text>
      <text class="tab" :class="view === 'settings' ? 'tabOn' : 'tabOff'" @click="setView('settings')">设置</text>
    </div>

    <!-- 内容 -->
    <scroller class="body" scroll-direction="vertical">
      <!-- 概览 -->
      <div v-if="view === 'home'" class="pane" :style="{ opacity: an.home, transform: 'translateY(' + ty.home + 'vw)' }">
        <div v-if="!coreOk" class="warnBar">
          <text class="warnTxt">还没有 mihomo 内核（约 20MB 压缩包），先下载才能启动</text>
          <text class="btnWarn" @click="onDownloadCore">{{ busy ? '下载中…' : '下载核心' }}</text>
        </div>

        <div class="stats">
          <div class="stat">
            <text class="statK">状态{{ running ? ' · PID ' + pid : '' }}</text>
            <text class="statV">{{ running ? '运行中' : '未运行' }}</text>
          </div>
          <div class="stat">
            <text class="statK">模式</text>
            <text class="statV">{{ modeText }}</text>
          </div>
          <div class="stat">
            <text class="statK">连接 {{ connCount }} 条</text>
            <text class="statV">↓{{ downSpeed }} ↑{{ upSpeed }}</text>
          </div>
        </div>

        <!-- 元素周期表 / Chromium 手动代理教程 -->
        <div class="tip">
          <text class="tipTitle">元素周期表浏览器怎么走这里</text>
          <text class="tipLine">填 http://127.0.0.1:7890 ，回网页刷新</text>
          <text class="tipLine">位置：设置 → 网络与代理 → 手动代理</text>
          <text class="tipNote">提示「出口 IP 查不到」通常也能用；前提是核心运行中，只代理该浏览器。</text>
        </div>

        <div class="kv">
          <text class="kvK">当前节点</text>
          <text class="kvV">{{ current || '—' }}</text>
        </div>
        <div class="kv">
          <text class="kvK">本地代理</text>
          <text class="kvV">127.0.0.1:7890 · 7891(SOCKS)</text>
        </div>
      </div>

      <!-- 节点 -->
      <div v-if="view === 'nodes'" class="pane" :style="{ opacity: an.nodes, transform: 'translateY(' + ty.nodes + 'vw)' }">
        <div class="chipsWrap">
          <scroller class="chips" scroll-direction="horizontal">
            <div class="chipsRow">
              <text v-for="(g, gi) in groups" :key="'g' + gi" class="chip" :class="gi === groupIdx ? 'chipOn' : 'chipOff'" @click="pickGroup(gi)">{{ g.name }}</text>
            </div>
          </scroller>
          <text class="btnNarrow" @click="testAll">{{ testing ? '测速中' : '全部测速' }}</text>
        </div>

        <div v-for="(n, ni) in nodes" :key="'n' + ni" class="node" :class="n.raw === currentRaw ? 'nodeOn' : 'nodeOff'" @click="pickNode(n.raw)">
          <text class="nodeName">{{ n.name }}</text>
          <div class="grow"></div>
          <text class="nodeDelay" :class="delayClass(n.delay)">{{ delayText(n.delay) }}</text>
        </div>
        <text v-if="!nodes.length" class="empty">{{ running ? '还没有节点，先在订阅里启用一个配置' : '先启动核心' }}</text>
      </div>

      <!-- 订阅 -->
      <div v-if="view === 'subs'" class="pane" :style="{ opacity: an.subs, transform: 'translateY(' + ty.subs + 'vw)' }">
        <div class="urlRow">
          <div class="urlBox" @click="onEditUrl">
            <text class="urlTxt" :class="urlInput ? 'urlHave' : 'urlEmpty'">{{ urlInput || '点这里输入订阅链接（https://…）' }}</text>
          </div>
          <text class="btn" @click="onImportUrl">{{ importing ? '导入中' : '导入' }}</text>
        </div>

        <div class="subHead">
          <text class="subTitle">已导入配置（{{ profiles.length }}）</text>
          <div class="grow"></div>
          <text class="btnGhost" @click="onShowProfiles">刷新</text>
        </div>
        <div v-for="(p, pi) in profiles" :key="'p' + pi" class="subRow">
          <text class="subName">{{ p }}</text>
          <div class="grow"></div>
          <text class="btnGhost" @click="onDelProfile(p)">删除</text>
          <text class="btnSmall" @click="onUseProfile(p)">启用</text>
        </div>
        <text v-if="!profiles.length" class="empty">还没有配置：上面粘贴链接导入，或从下面本地文件导入</text>

        <div class="subHead">
          <text class="subTitle">本地文件（{{ localFiles.length }}）</text>
          <div class="grow"></div>
          <text class="btnGhost" @click="onScanLocal">{{ localBusy ? '扫描中…' : '重新扫描' }}</text>
        </div>
        <div v-for="(f, fi) in localFiles" :key="'f' + fi" class="subRow">
          <div class="fileCol">
            <text class="fileName">{{ f.name }}</text>
            <text class="fileDir">{{ f.dir }}</text>
          </div>
          <div class="grow"></div>
          <text class="btnSmall" @click="onImportLocal(f.path)">导入</text>
        </div>
        <text v-if="!localFiles.length" class="empty">把 .yaml / .yml / .conf 放到 /userdisk/Favorite 下，再点「重新扫描」</text>
      </div>

      <!-- 设置 -->
      <div v-if="view === 'settings'" class="pane" :style="{ opacity: an.settings, transform: 'translateY(' + ty.settings + 'vw)' }">
        <div class="row">
          <text class="rowK">运行模式</text>
          <div class="grow"></div>
          <text class="seg" :class="mode === 'rule' ? 'segOn' : 'segOff'" @click="setMode2('rule')">规则</text>
          <text class="seg" :class="mode === 'global' ? 'segOn' : 'segOff'" @click="setMode2('global')">全局</text>
          <text class="seg" :class="mode === 'direct' ? 'segOn' : 'segOff'" @click="setMode2('direct')">直连</text>
        </div>

        <div class="row">
          <text class="rowK">核心</text>
          <text class="rowV">{{ version || '未运行' }}</text>
          <div class="grow"></div>
          <text class="btnGhost" @click="onRestart">重启</text>
          <text class="btnGhost" @click="onClearConn">清空连接</text>
          <text class="btnGhost" @click="onOpenLog">日志</text>
        </div>
      </div>

      <div class="footSpace"></div>
    </scroller>

    <!-- 底部提示 -->
    <div v-if="note" class="toast">
      <text class="toastTxt">{{ note }}</text>
    </div>

    <!-- 日志浮层 -->
    <div v-if="logOpen" class="logWrap">
      <div class="logHead">
        <text class="logTitle">运行日志</text>
        <div class="grow"></div>
        <text class="btnGhost" @click="loadLog">刷新</text>
        <text class="btnGhost" @click="closeLog">关闭</text>
      </div>
      <scroller class="logBody" scroll-direction="vertical">
        <text v-for="(l, li) in logLines" :key="'l' + li" class="logLine">{{ l }}</text>
      </scroller>
    </div>
  </div>
</template>

<script>
import { status, start, stop, restart, tailLog, ensureConfig, coreExists, startDownloadCore, downloadState, coreVersion, ROOT, PROFILES, startGeoDownload, geoDownloadDone, ensureRoot } from '../../services/core.js';
import { proxies, selectProxy, delay, configs, setMode, connections, closeAllConnections } from '../../services/api.js';
import { fetchProfile, listProfiles, activateFile, scanLocal, importLocalCopy } from '../../services/sub.js';
import { readText, writeTextAtomic, sh, q } from '../../services/shell.js';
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

// 笔上没有 emoji 字体：显示名去掉 emoji / 不可见符号，请求仍用原始名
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

function baseName(p) {
  var s2 = String(p || '');
  var i = s2.lastIndexOf('/');
  var n = i >= 0 ? s2.slice(i + 1) : s2;
  var d = n.lastIndexOf('/');
  var only = d >= 0 ? n.slice(d + 1) : n;
  return only.replace(/\.[^.]+$/, '');
}

function dirName(p) {
  var s2 = String(p || '');
  var i = s2.lastIndexOf('/');
  return i > 0 ? s2.slice(0, i) : '';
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
      currentRaw: '',
      testing: false,
      profiles: [],
      localFiles: [],
      localBusy: false,
      importing: false,
      urlInput: '',
      logOpen: false,
      logLines: [],
      note: '',
      lastDown: 0,
      lastUp: 0,
      lastTs: 0,
      busy: false,
      coreOk: true,
      an: { home: 1, nodes: 1, subs: 1, settings: 1 },
      ty: { home: 0, nodes: 0, subs: 0, settings: 0 }
    };
  },
  computed: {
    modeText() {
      var m = this.mode || '';
      if (m === 'rule') return '规则';
      if (m === 'global') return '全局';
      if (m === 'direct') return '直连';
      return m || '—';
    }
  },
  watch: {
    note(v) {
      var self = this;
      if (this._nt) clearTimeout(this._nt);
      if (!v) return;
      this._nt = setTimeout(function () {
        self.note = '';
      }, 2600);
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
    try {
      if (this._input) this._input.dispose();
    } catch (e) {}
  },
  methods: {
    boot() {
      var self = this;
      coreExists()
        .then(function (has) {
          self.coreOk = has;
          if (!has) self.note = '未检测到核心，先点「下载核心」';
          return ensureConfig();
        })
        .then(function () {
          return self.refreshAll();
        })
        .then(function () {
          self.loadProfiles();
          self.onScanLocal();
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
            var item = { name: stripIcon(k), raw: k, now: stripIcon(p.now || ''), type: p.type || '', nodes: p.all.slice(0) };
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
            return coreVersion()
              .then(function (v) {
                if (v) self.note = '核心已就绪 ' + v;
              })
              .then(function () {
                // 新用户是「先导入配置、再下内核」：下完自动启动并继续启用
                var pending = self._pendingActivate;
                if (!pending) return null;
                self._pendingActivate = null;
                console.warn('PC core ready -> auto start for ' + pending);
                // 交给 activateProfile 自己完成「启动核心 → 启用配置」
                self.activateProfile(pending, false);
                return null;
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
    onDelProfile(name) {
      var self = this;
      console.warn('PC del profile ' + name);
      sh('/bin/rm -f ' + q(PROFILES + '/' + name) + ' ' + q(PROFILES + '/' + name + '.url'));
      self.note = '已删除 ' + name;
      self.loadProfiles();
    },
    activateProfile(name, retried) {
      var self = this;
      // 名字可能来自「订阅链接导入」（不含扩展名），也可能来自已导入列表（含 .yaml）
      var file = String(name || '');
      if (!/\.(ya?ml|conf)$/.test(file)) file = file + '.yaml';
      var path = PROFILES + '/' + file;
      // 新用户第一次导入时：内核还没下载 / 还没启动，先把这两步补上再启用
      if (!this.coreOk) {
        this.view = 'home';
        this._pendingActivate = file;
        this.note = '先下载内核（约 20MB），完成后会自动启动并启用';
        this.onDownloadCore();
        return;
      }
      if (!this.running) {
        if (this._starting) return;
        this._starting = true;
        this.note = '启动核心…';
        console.warn('PC auto start for ' + file);
        start(); // 这个接口是同步的（返回 {ok}），不能当 Promise 用
        var tries = 0;
        var wait = function () {
          tries += 1;
          status().then(function (st) {
            if (st && st.running) {
              self._starting = false;
              self.running = true;
              self.pid = st.pid || self.pid;
              self.note = '已启动，正在启用 ' + file;
              self.activateProfile(file, true);
              return;
            }
            if (tries > 20) {
              self._starting = false;
              self.note = '核心没起来：先点右上角「启动」再启用配置';
              return;
            }
            setTimeout(wait, 400);
          });
        };
        setTimeout(wait, 600);
        return;
      }
      this.note = '正在启用 ' + file + '…';
      activateFile(path, file).then(function (r) {
        console.warn('PC activate ' + file + ' ok=' + r.ok + ' status=' + r.status + ' needGeo=' + r.needGeo + ' geoHint=' + r.geoHint + ' msg=' + (r.message || ''));
        if (r.ok) {
          self.note = '已启用 ' + file;
          self.current = file.replace(/\.(ya?ml|conf)$/, '');
          self.saveCurrent(file);
          self.refreshAll();
          return;
        }
        if ((r.needGeo || r.geoHint) && !retried) {
          self.note = '下载 GeoIP 数据…';
          startGeoDownload();
          self.pollGeo(file, 0);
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
    // 点输入框 → 系统输入法
    onEditUrl() {
      var self = this;
      console.warn('PC url edit open');
      this.openInput('粘贴订阅链接（http/https 或本地 yaml 路径）', 'https://', function (text) {
        self.urlInput = String(text || '').trim();
        console.warn('PC url input len=' + self.urlInput.length);
      });
    },
    // 输入框旁的「导入」：直接按当前输入框内容导入
    onImportUrl() {
      var self = this;
      var url = String(this.urlInput || '').trim();
      if (!url) {
        this.note = '先点输入框填订阅链接';
        this.onEditUrl();
        return;
      }
      if (this.importing) return;
      this.importing = true;
      var name = this.subNameFrom(url);
      this.note = '下载订阅…';
      console.warn('PC sub add name=' + name + ' len=' + url.length);
      fetchProfile(url, name)
        .then(function (r) {
          console.warn('PC sub add done ok=' + r.ok + ' msg=' + (r.message || ''));
          if (!r.ok) {
            self.note = '导入失败：' + (r.message || '');
            return null;
          }
          writeTextAtomic(PROFILES + '/' + name + '.url', url);
          self.loadProfiles();
          self.activateProfile(name);
          return null;
        })
        .catch(function (e) {
          self.note = '导入失败：' + ((e && e.message) || e);
        })
        .then(function () {
          self.importing = false;
        });
    },
    subNameFrom(url) {
      var s2 = String(url || '');
      var host = '';
      var m = s2.match(/^https?:\/\/([^\/]+)/);
      if (m) host = m[1].replace(/[^0-9A-Za-z.-]/g, '');
      var d = new Date();
      var pad = function (n) {
        return n < 10 ? '0' + n : String(n);
      };
      var stamp = pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + pad(d.getHours()) + pad(d.getMinutes());
      return (host || 'sub') + '-' + stamp;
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
      tailLog(160)
        .then(function (t) {
          var raw = String(t || '').replace(/\r/g, '');
          var arr = raw.split('\n');
          var out = [];
          for (var i = 0; i < arr.length; i++) {
            var line = arr[i].replace(/^\s+|\s+$/g, '');
            if (line) out.push(line);
          }
          self.logLines = out.slice(-80);
          console.warn('PC log lines=' + self.logLines.length);
          if (!self.logLines.length) {
            self.logLines = ['（暂无日志）先点右上角「启动」，核心起来后这里会有输出。'];
          }
        })
        .catch(function () {
          self.logLines = ['（读取日志失败）'];
        });
    },
    openInput(title, placeholder, cb) {
      var self = this;
      try {
        if (!this._input) this._input = new InputSession();
        this.note = title;
        this._input
          .open({ placeholder: placeholder || '请输入', maxlength: 512 })
          .then(function (r) {
            console.warn('PC input confirmed=' + (r && r.confirmed) + ' len=' + (r && r.text ? r.text.length : 0) + ' err=' + ((r && r.error) || ''));
            if (r && r.confirmed && r.text) cb(String(r.text).trim());
            self.note = '';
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
          var out = [];
          for (var i = 0; i < list.length; i++) {
            out.push({ path: list[i], name: baseName(list[i]), dir: dirName(list[i]) });
          }
          self.localFiles = out;
          self.note = out.length ? '找到 ' + out.length + ' 个配置文件' : '没找到 yaml/conf 文件';
          console.warn('PC local scan n=' + out.length);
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
      if (this.importing) return;
      this.importing = true;
      this.note = '导入中…';
      console.warn('PC local import ' + file);
      importLocalCopy(file)
        .then(function (r) {
          console.warn('PC local copy done ok=' + r.ok + ' name=' + (r.name || '') + ' msg=' + (r.message || ''));
          if (!r.ok) {
            self.note = '导入失败：' + (r.message || '');
            return null;
          }
          self.note = '已导入 ' + r.name;
          self.loadProfiles();
          // 交给 activateProfile：它会处理缺 GeoIP（首次使用要下 ~22MB 地理库）与启用失败提示
          self.activateProfile(r.name);
          return null;
        })
        .catch(function (e) {
          self.note = '导入失败：' + ((e && e.message) || e);
        })
        .then(function () {
          self.importing = false;
        });
    },
    animIn(view) {
      var self = this;
      var keys = ['home', 'nodes', 'subs', 'settings'];
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        self.an[k] = k === view ? 0.02 : 1;
        self.ty[k] = k === view ? 1.2 : 0;
      }
      var t0 = Date.now();
      var tick = function () {
        var p = Math.min(1, (Date.now() - t0) / 190);
        var e = 1 - Math.pow(1 - p, 3);
        self.an[view] = 0.02 + 0.98 * e;
        self.ty[view] = 1.2 * (1 - e);
        if (p < 1) setTimeout(tick, 16);
      };
      setTimeout(tick, 16);
    },
    setView(v) {
      if (this.view !== v) this.animIn(v);
      this.view = v;
      if (v === 'subs') {
        this.loadProfiles();
        if (!this.localFiles.length) this.onScanLocal();
      }
      if (v === 'nodes' && this.running) this.loadProxies();
    }
  }
};
</script>

<style lang="less" scoped>
@import 'base.less';

.page {
  width: 100vw;
  height: 100vh;
  background-color: #000000;
  flex-direction: column;
}

.head {
  flex-direction: row;
  align-items: center;
  padding-left: 1.6vw;
  padding-right: 1.6vw;
  padding-top: 0.7vw;
  padding-bottom: 0.5vw;
}
.logo {
  width: 4vw;
  height: 4vw;
  border-radius: 1vw;
  margin-right: 1vw;
}
.title {
  font-size: 2vw;
  line-height: 2.5vw;
  color: #ffffff;
  margin-right: 1.2vw;
}
.sub {
  font-size: 1.45vw;
  color: #8a929e;
}
.grow {
  flex: 1;
}
.pill {
  height: 4.7vw;
  line-height: 4.7vw;
  padding-left: 3vw;
  padding-right: 3vw;
  border-radius: 2.4vw;
  font-size: 1.65vw;
  text-align: center;
}
.pillOn {
  background-color: #6d5bd0;
  color: #ffffff;
}
.pillOff {
  background-color: #22d3ee;
  color: #04121a;
}

.tabs {
  flex-direction: row;
  padding-left: 1.6vw;
  padding-right: 1.6vw;
  margin-bottom: 1vw;
}
.tab {
  flex: 1;
  height: 4.6vw;
  line-height: 4.9vw;
  text-align: center;
  font-size: 1.7vw;
  border-radius: 2.45vw;
  margin-right: 0.8vw;
}
.tabOn {
  background-color: #262a32;
  color: #ffffff;
}
.tabOff {
  background-color: #101216;
  color: #8a929e;
}

.body {
  flex: 1;
  padding-left: 1.6vw;
  padding-right: 1.6vw;
}
.pane {
  flex-direction: column;
}
.footSpace {
  height: 3vh;
}

/* 概览 */
.warnBar {
  flex-direction: row;
  align-items: center;
  background-color: #2b2109;
  border-radius: 1.6vw;
  padding: 1.2vw 1.6vw;
  margin-bottom: 1.2vw;
}
.warnTxt {
  flex: 1;
  font-size: 1.5vw;
  color: #f0c869;
}
.btnWarn {
  height: 4.6vw;
  line-height: 4.6vw;
  padding-left: 2.4vw;
  padding-right: 2.4vw;
  border-radius: 2.3vw;
  background-color: #22d3ee;
  color: #04121a;
  font-size: 1.6vw;
  text-align: center;
}
.stats {
  flex-direction: row;
  justify-content: space-between;
}
.stat {
  flex: 1;
  background-color: #14161b;
  border-radius: 2vw;
  padding: 1.1vw 1.6vw;
  margin-right: 1.2vw;
  flex-direction: column;
}
.statK {
  font-size: 1.45vw;
  color: #7c848f;
}
.statV {
  font-size: 1.95vw;
  color: #ffffff;
  margin-top: 0.6vw;
}
.statS {
  font-size: 1.4vw;
  color: #6d7581;
  margin-top: 0.6vw;
}
.kv {
  flex-direction: row;
  align-items: center;
  background-color: #14161b;
  border-radius: 1.8vw;
  padding: 1vw 1.6vw;
  margin-top: 1vw;
}
.kvK {
  font-size: 1.55vw;
  color: #7c848f;
  width: 15vw;
}
.kvV {
  font-size: 1.7vw;
  color: #ffffff;
}

.tip {
  background-color: #10161b;
  border-radius: 2vw;
  padding: 1.6vw 1.8vw;
  margin-top: 1.4vw;
  flex-direction: column;
}
.tipTitle {
  font-size: 1.75vw;
  color: #22d3ee;
  margin-bottom: 1vw;
}
.tipLine {
  font-size: 1.55vw;
  line-height: 2.5vw;
  color: #c9cfd8;
}
.tipNote {
  font-size: 1.35vw;
  line-height: 2.3vw;
  color: #6d7581;
  margin-top: 0.8vw;
}

/* 节点 */
.chipsWrap {
  flex-direction: row;
  align-items: center;
  margin-bottom: 1.2vw;
}
.chips {
  flex: 1;
  height: 6vw;
}
.chipsRow {
  flex-direction: row;
}
.chip {
  height: 5vw;
  line-height: 5vw;
  padding-left: 2.2vw;
  padding-right: 2.2vw;
  border-radius: 2.5vw;
  font-size: 1.6vw;
  margin-right: 0.9vw;
  text-align: center;
}
.chipOn {
  background-color: #6d5bd0;
  color: #ffffff;
}
.chipOff {
  background-color: #14161b;
  color: #98a0ab;
}
.btnNarrow {
  width: 13vw;
  height: 5vw;
  line-height: 5vw;
  text-align: center;
  border-radius: 2.6vw;
  background-color: #22d3ee;
  color: #04121a;
  font-size: 1.6vw;
  margin-left: 1vw;
}
.node {
  flex-direction: row;
  align-items: center;
  border-radius: 1.6vw;
  padding: 1.1vw 1.5vw;
  margin-bottom: 0.8vw;
}
.nodeOn {
  background-color: #1d2130;
}
.nodeOff {
  background-color: #101216;
}
.nodeName {
  font-size: 1.75vw;
  color: #e6eaf0;
}
.nodeDelay {
  font-size: 1.6vw;
}
.dlNone {
  color: #6d7581;
}
.dlGood {
  color: #3ddc84;
}
.dlMid {
  color: #f0c869;
}
.dlBad {
  color: #fb7185;
}

/* 订阅 */
.urlRow {
  flex-direction: row;
  align-items: center;
  margin-bottom: 1.4vw;
}
.urlBox {
  flex: 1;
  height: 5.4vw;
  justify-content: center;
  background-color: #14161b;
  border-radius: 1.6vw;
  padding-left: 1.6vw;
  padding-right: 1.6vw;
  margin-right: 1.2vw;
}
.urlTxt {
  font-size: 1.65vw;
}
.urlHave {
  color: #ffffff;
}
.urlEmpty {
  color: #6d7581;
}
.btn {
  width: 12vw;
  height: 5.4vw;
  line-height: 5.4vw;
  text-align: center;
  border-radius: 1.6vw;
  background-color: #22d3ee;
  color: #04121a;
  font-size: 1.7vw;
}
.subHead {
  flex-direction: row;
  align-items: center;
  margin-top: 1vw;
  margin-bottom: 0.7vw;
}
.subTitle {
  font-size: 1.6vw;
  color: #8a929e;
}
.btnGhost {
  height: 4.4vw;
  line-height: 4.4vw;
  padding-left: 2vw;
  padding-right: 2vw;
  border-radius: 2.3vw;
  background-color: #191c22;
  color: #c9cfd8;
  font-size: 1.55vw;
  text-align: center;
  margin-left: 0.8vw;
}
.btnSmall {
  width: 10.5vw;
  height: 4.5vw;
  line-height: 4.5vw;
  text-align: center;
  border-radius: 2.4vw;
  background-color: #22d3ee;
  color: #04121a;
  font-size: 1.6vw;
  margin-left: 0.8vw;
}
.subRow {
  flex-direction: row;
  align-items: center;
  background-color: #101216;
  border-radius: 1.6vw;
  padding: 0.9vw 1.3vw;
  margin-bottom: 0.7vw;
}
.subName {
  font-size: 1.7vw;
  color: #e6eaf0;
}
.fileCol {
  flex-direction: column;
  width: 62vw;
}
.fileName {
  font-size: 1.65vw;
  color: #e6eaf0;
}
.fileDir {
  font-size: 1.35vw;
  color: #6d7581;
  margin-top: 0.4vw;
}
.empty {
  font-size: 1.45vw;
  color: #6d7581;
  margin-top: 1vw;
  margin-bottom: 1vw;
  line-height: 2.3vw;
}

/* 设置 */
.row {
  flex-direction: row;
  align-items: center;
  background-color: #14161b;
  border-radius: 1.8vw;
  padding: 1vw 1.6vw;
  margin-bottom: 1vw;
}
.rowK {
  font-size: 1.65vw;
  color: #98a0ab;
  width: 15vw;
}
.rowV {
  font-size: 1.7vw;
  color: #ffffff;
}
.seg {
  width: 12vw;
  height: 4.6vw;
  line-height: 4.6vw;
  text-align: center;
  border-radius: 2.3vw;
  font-size: 1.6vw;
  margin-left: 0.9vw;
}
.segOn {
  background-color: #6d5bd0;
  color: #ffffff;
}
.segOff {
  background-color: #191c22;
  color: #98a0ab;
}

/* 底部提示 */
.toast {
  position: absolute;
  left: 2vw;
  right: 2vw;
  bottom: 1.2vw;
  background-color: #1b1f27;
  border-radius: 1.6vw;
  padding: 1.1vw 1.6vw;
}
.toastTxt {
  font-size: 1.5vw;
  color: #dfe5ee;
}

/* 日志 */
.logWrap {
  position: absolute;
  left: 0;
  top: 0;
  width: 100vw;
  height: 100vh;
  background-color: #000000;
  flex-direction: column;
}
.logHead {
  flex-direction: row;
  align-items: center;
  padding: 1.2vw 1.6vw;
}
.logTitle {
  font-size: 1.8vw;
  color: #ffffff;
}
.logBody {
  height: 86vh;
  padding-left: 1.6vw;
  padding-right: 1.6vw;
}
.logLine {
  font-size: 1.4vw;
  line-height: 2.5vw;
  color: #c9cfd8;
  margin-bottom: 0.35vw;
}
</style>
