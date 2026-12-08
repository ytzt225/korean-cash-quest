/* KOREAN STEP PRO v2 · 延世韩国语 1-4 级同步 · 逻辑层 */
(function () {
"use strict";

var LSM = "ksp2_m_", LSU = "ksp2_u_";

var BOOKS = [
 { id: "1", tag: "연세 1급", topik: "TOPIK I", name: "延世韩国语 1",
   desc: "教材第 1 册 · 20 个单元 · 问候介绍 → 假期节日（对应 TOPIK 1 级）",
   units: (window.Y1_UNITS || []).concat(window.Y1_UNITS_2 || []) },
 { id: "2", tag: "연세 2급", topik: "TOPIK I", name: "延世韩国语 2",
   desc: "教材第 2 册 · 20 个单元 · 2-1 / 2-2 全册（对应 TOPIK 2 级）",
   units: (window.Y2_UNITS || []).concat(window.Y2_UNITS_2 || []) },
 { id: "3", tag: "연세 3급", topik: "TOPIK II", name: "延世韩国语 3",
   desc: "第 3 册 · 8 个 Chapter · 介绍 / 学生生活 / 家 / 日常 / 饮食烹饪 / 医院 / 文化生活 / 文化习惯",
   units: (window.Y3_UNITS || []) },
 { id: "4", tag: "연세 4급", topik: "TOPIK II", name: "延世韩国语 4",
   desc: "第 4 册 4-1 · 10 课 · 健康 / 韩语学习 / 性格 / 职业 / 经济 / 沟通 / 日常 / 问题 / 信息社会 / 现代人",
   units: (window.Y4_UNITS || []) }
];

var st = { uw: 0,  b: 0, tab: "units", u: -1, wi: 0, wf: "all", exam: null, timer: null, hz: true };
var ua = { l: false, r: false };

function q(id) { return document.getElementById(id); }
function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function b() { return BOOKS[st.b]; }

function load(k) { try { return JSON.parse(localStorage.getItem(k) || "{}"); } catch (e) { return {}; } }
function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

function showTtsWarn(msg, withBtn) {
  var old = document.getElementById("ttsWarn");
  if (old && old.parentNode) old.parentNode.removeChild(old);
  var d = document.createElement("div");
  d.id = "ttsWarn";
  d.style.cssText = "position:fixed;left:12px;right:12px;bottom:16px;background:#3b2a63;color:#fff;padding:12px 14px;border-radius:14px;font-size:14px;line-height:1.5;z-index:999;box-shadow:0 8px 24px rgba(0,0,0,.28);display:flex;align-items:center;gap:8px";
  var s = document.createElement("span");
  s.textContent = msg;
  s.style.flex = "1";
  d.appendChild(s);
  if (withBtn && window.AndroidTTS && window.AndroidTTS.openTtsSettings) {
    var b = document.createElement("button");
    b.textContent = "语音设置";
    b.style.cssText = "background:#fff;color:#3b2a63;border:0;border-radius:10px;padding:7px 12px;font-size:13px;font-weight:600;white-space:nowrap";
    b.onclick = function () { try { window.AndroidTTS.openTtsSettings(); } catch (e) {} };
    d.appendChild(b);
  }
  var x = document.createElement("button");
  x.textContent = "×";
  x.style.cssText = "background:transparent;color:#fff;border:0;font-size:18px;line-height:1";
  x.onclick = function () { if (d.parentNode) d.parentNode.removeChild(d); };
  d.appendChild(x);
  document.body.appendChild(d);
}
function hideTtsWarn() {
  var o = document.getElementById("ttsWarn");
  if (o && o.parentNode) o.parentNode.removeChild(o);
}
window.onTtsReady = function () { hideTtsWarn(); };
window.onTtsNoKorean = function () {
  showTtsWarn("本机没装韩语语音，发音会变成中文音。请到「语音设置」里把语言改成韩语或下载韩语音色", true);
};
window.onTtsError = function () {
  showTtsWarn("发音失败：可能缺韩语语音数据，请到「语音设置」检查", true);
};

function speak(t) {
  var A = window.AndroidTTS;
  if (A && A.speak) {
    A.speak(String(t));
    return;
  }
  try {
    if ("speechSynthesis" in window) {
      var u = new SpeechSynthesisUtterance(String(t));
      u.lang = "ko-KR"; u.rate = 0.82;
      window.speechSynthesis.cancel(); window.speechSynthesis.speak(u); return;
    }
  } catch (e) {}
  showTtsWarn("当前环境没有可用的韩语语音引擎", false);
}

/* ---------- 顶部册切换 ---------- */
function renderBookbar() {
  var h = "";
  BOOKS.forEach(function (bk, i) {
    h += '<button class="bookbtn' + (i === st.b ? " active" : "") + '" onclick="KSP.pickBook(' + i + ')">' + bk.tag + " · " + bk.topik + "</button>";
  });
  q("bookbar").innerHTML = h;
}

function renderUnits() {
  var bk = b();
  q("bkTag").textContent = bk.tag;
  q("bkTopik").textContent = bk.topik;
  q("bookName").textContent = bk.name;
  q("bookDesc").textContent = bk.desc;
  var words = 0, grams = 0;
  bk.units.forEach(function (u) { words += u.vocab.length; grams += u.grammar.length; });
  var done = load(LSU + bk.id);
  var doneN = Object.keys(done).length;
  q("statUnit").textContent = doneN + " / " + bk.units.length + " 单元";
  q("statWord").textContent = words + " 词";
  q("statGram").textContent = grams + " 语法";
  var bkPct = bk.units.length ? Math.round(doneN / bk.units.length * 100) : 0;
  q("progressText").textContent = "已学完 " + doneN + " 个单元 · 本册共 " + bk.units.length + " 单元、 " + words + " 个词、 " + grams + " 条语法";
  q("progressBar").style.width = bkPct + "%";
  if (q("progressPct")) q("progressPct").textContent = "已学习 " + bkPct + "%";

  var g = "";
  bk.units.forEach(function (u, i) {
    g += '<button class="ubtn' + (done[u.n] ? " done" : "") + '" onclick="KSP.openUnit(' + i + ')">' +
         "<b>" + (u.n < 10 ? "0" + u.n : u.n) + ". " + esc(u.t) + "</b>" +
         "<span>" + esc(u.tz) + "</span></button>";
  });
  q("unitGrid").innerHTML = g;
  q("unitGrid").parentNode.style.display = "block";
  q("unitDetail").style.display = "none";
  q("unitDetail").innerHTML = "";
}

/* ---------- 单元详情 ---------- */
function openUnit(i) {
  var u = b().units[i];
  st.u = i;
  ua = { l: false, r: false };
  var h = "";
  h += '<div class="card"><span class="tag">' + esc(b().tag) + "</span><span class='tag2'>第 " + u.n + " 单元</span>";
  h += "<h2>" + esc(u.n + "과 " + u.t) + "</h2><p class='small'>" + esc(u.tz) + " · " + esc(u.goal) + "</p>";
  h += '<button class="light" onclick="KSP.closeUnit()">← 返回单元列表</button>';
  h += '<button class="action" onclick="KSP.finishUnit()">学完这一课 ✓</button></div>';

  var mk = load(LSM + b().id), uDone = 0;
  u.vocab.forEach(function (v) { if (mk[v[0]]) uDone++; });
  var uPct = u.vocab.length ? Math.round(uDone / u.vocab.length * 100) : 0;
  h += '<div class="card"><h3>本节单词进度</h3><p class="small">已掌握 ' + uDone + " / " + u.vocab.length + " 个</p>" +
       '<div class="progress"><span style="width:' + uPct + '%"></span></div>' +
       '<p class="small" style="margin-top:6px">已学习 ' + uPct + "%</p></div>";

  h += '<div class="card"><h3>① 词汇 ' + u.vocab.length + " 个</h3>";
  u.vocab.forEach(function (v) {
    h += '<div class="vrow"><div class="vko">' + esc(v[0]) + ' <button class="light" style="padding:4px 8px" onclick="KSP.say(\'' +
         esc(v[0]).replace(/'/g, "\\'") + '\')">🔊</button></div>' +
         (st.hz ? "" : '<div class="vzh">' + esc(v[1]) + "</div>") +
         '<div class="vex">' + esc(v[2]) + (st.hz ? "" : "<br>" + esc(v[3])) + "</div></div>";
  });
  h += "</div>";

  h += '<div class="card"><h3>② 语法 ' + u.grammar.length + " 条</h3>";
  u.grammar.forEach(function (g) {
    var exs = [];
    if (g[3]) exs.push([g[3], g[5]]);
    for (var q = 6; q + 1 < g.length; q += 2) { if (g[q]) exs.push([g[q], g[q + 1]]); }
    h += '<div class="gitem"><div class="gname">' + esc(g[0]) + "</div><p>" + esc(g[1]) + "</p>" +
         '<p class="small">结构：<b class="gk">' + esc(g[2]) + "</b></p>" +
         '<p class="small">拆解：<b class="gk">' + esc(g[4]) + "</b></p>";
    exs.forEach(function (e, n) {
      h += '<p class="gex">例' + (n + 1) + "：" + gramHi(g[0], e[0]) +
        ' <button class="light" style="padding:3px 7px" onclick="KSP.say(\'' + esc(e[0]).replace(/'/g, "\\'") + '\')">🔊</button></p>' +
        (e[1] ? '<p class="gzh">' + esc(e[1]) + "</p>" : "");
    });
    h += "</div>";
  });
  h += "</div>";

  var sec = 3;
  if (u.dialog && u.dialog.length) {
    h += '<div class="card"><h3>③ 对话 ' + u.dialog.length + " 句" +
      ' <button class="light" style="float:right;margin:-3px 0 0 0;padding:5px 10px;font-size:12.5px" onclick="KSP.toggleZh()">' +
      (st.hz ? "显示中文" : "隐藏中文") + "</button></h3>";
    u.dialog.forEach(function (d) {
      h += '<div class="dlgline"><span class="dlgspk">' + esc(d[0]) + "</span>" +
        '<span class="dlgko">' + esc(d[1]) + "</span>" +
        ' <button class="light" style="padding:2px 6px;margin:0 0 0 3px" onclick="KSP.say(\'' + esc(d[1]).replace(/'/g, "\\'") + '\')">🔊</button>' +
        (st.hz ? "" : '<div class="dlgzh">' + esc(d[2]) + "</div>") + "</div>";
    });
    h += "</div>";
    sec = 4;
  }
  var S3 = sec === 4 ? "④" : "③";
  var S4 = sec === 4 ? "⑤" : "④";
  h += '<div class="card"><h3>' + S3 + ' 听力' + zhToggleBtn() + '</h3><p class="word" style="font-size:18px;line-height:1.6">' + esc(u.listen.s) + "</p>";
  h += '<button class="action" onclick="KSP.say(\'' + esc(u.listen.s).replace(/'/g, "\\'") + '\')">🔊 播放</button>';
  h += '<p><b>' + esc(u.listen.qk || u.listen.q) + "</b></p>";
  if (!st.hz && u.listen.qk) h += '<p class="small">' + esc(u.listen.q) + "</p>";
  u.listen.opts.forEach(function (o, k) {
    h += '<label class="opt"><input type="radio" name="ul" value="' + k + '"><span>' + esc(optText(o)) + "</span></label>";
  });
  h += '<button class="action" onclick="KSP.checkList()">提交</button><div id="ulFb" class="feedback"></div></div>';

  h += '<div class="card"><h3>' + S4 + ' 阅读' + zhToggleBtn() + '</h3><p style="font-size:16.5px;line-height:1.8">' + esc(u.read.passage) + "</p>";
  if (!st.hz) h += '<p class="small">' + esc(u.read.zh) + "</p>";
  h += '<button class="light" onclick="KSP.say(\'' + esc(u.read.passage).replace(/'/g, "\\'") + '\')">🔊 朗读短文</button>';
  h += '<p><b>' + esc(u.read.qk || u.read.q) + "</b></p>";
  if (!st.hz && u.read.qk) h += '<p class="small">' + esc(u.read.q) + "</p>";
  u.read.opts.forEach(function (o, k) {
    h += '<label class="opt"><input type="radio" name="ur" value="' + k + '"><span>' + esc(optText(o)) + "</span></label>";
  });
  h += '<button class="action" onclick="KSP.checkRead()">提交</button><div id="urFb" class="feedback"></div></div>';

  if (u.quiz && u.quiz.length) {
    h += '<div class="card"><h3>⑥ TOPIK 词汇小练 ' + u.quiz.length + " 题</h3>";
    u.quiz.forEach(function (it, k) {
      h += '<p class="small">第 ' + (k + 1) + " 题 · 选正确的中文意思</p>";
      h += '<div class="word" style="font-size:19px">' + esc(it.s) +
        ' <button class="light" style="padding:4px 8px" onclick="KSP.say(\'' + esc(it.s).replace(/'/g, "\\'") + '\')">🔊</button></div>';
      it.opts.forEach(function (o, j) {
        h += '<label class="opt"><input type="radio" name="uq' + k + '" value="' + j + '"><span>' + esc(o) + "</span></label>";
      });
    });
    h += '<button class="action" onclick="KSP.checkQuiz()">提交</button><div id="uqFb" class="feedback"></div></div>';
  }

  q("unitDetail").innerHTML = h;
  q("unitDetail").style.display = "block";
  q("unitGrid").parentNode.style.display = "none";
}

function closeUnit() {
  q("unitDetail").style.display = "none";
  q("unitGrid").parentNode.style.display = "block";
}

function finishUnit() {
  var bk = b(), u = bk.units[st.u], d = load(LSU + bk.id);
  d[u.n] = 1; save(LSU + bk.id, d);
  renderUnits();
  alert("第 " + u.n + " 单元已标记学完。");
}

function checkList() {
  var u = b().units[st.u];
  var r = document.querySelector('input[name="ul"]:checked');
  var fb = q("ulFb");
  if (!r) { fb.className = "feedback bad"; fb.textContent = "先选一个答案"; return; }
  var ok = Number(r.value) === u.listen.a;
  fb.className = "feedback " + (ok ? "good" : "bad");
  fb.textContent = ok ? "✓ 正确" : "✗ 正确答案：" + u.listen.opts[u.listen.a];
}

function checkQuiz() {
  var u = b().units[st.u], lines = [], allOk = true, anySel = false;
  u.quiz.forEach(function (it, k) {
    var r = document.querySelector('input[name="uq' + k + '"]:checked');
    if (!r) { lines.push("第" + (k + 1) + "题 未选"); allOk = false; return; }
    anySel = true;
    var ok = Number(r.value) === it.a;
    if (!ok) allOk = false;
    lines.push((ok ? "✓ " : "✗ ") + "第" + (k + 1) + "题" + (ok ? "" : " 正确：" + it.opts[it.a]));
  });
  var fb = q("uqFb");
  if (!anySel) { fb.className = "feedback bad"; fb.textContent = "先选答案"; return; }
  fb.className = "feedback " + (allOk ? "good" : "bad");
  fb.innerHTML = lines.join("<br>");
}

function checkRead() {
  var u = b().units[st.u];
  var r = document.querySelector('input[name="ur"]:checked');
  var fb = q("urFb");
  if (!r) { fb.className = "feedback bad"; fb.textContent = "先选一个答案"; return; }
  var ok = Number(r.value) === u.read.a;
  fb.className = "feedback " + (ok ? "good" : "bad");
  fb.textContent = ok ? "✓ 正确" : "✗ 正确答案：" + u.read.opts[u.read.a];
}

/* ---------- 单词 ---------- */
function optText(o) { return st.hz ? String(o).replace(/（[^）]*）/g, "").replace(/\s+$/, "") : o; }
function zhToggleBtn() { return ' <button class="light" style="float:right;margin:-3px 0 0 0;padding:5px 10px;font-size:12.5px" onclick="KSP.toggleZh()">' + (st.hz ? "显示中文" : "隐藏中文") + "</button>"; }

function renderWordUnits() {
  var el = q("wordUnits");
  if (!el) return;
  var us = b().units, h = '<button class="' + (st.uw ? "light" : "action") + '" style="margin:0 6px 6px 0;padding:7px 13px" onclick="KSP.pickWordUnit(0)">全部</button>';
  us.forEach(function (u) {
    h += '<button class="' + (st.uw === u.n ? "action" : "light") + '" style="margin:0 6px 6px 0;padding:7px 13px" onclick="KSP.pickWordUnit(' + u.n + ')">第' + u.n + '课</button>';
  });
  el.innerHTML = h;
}
function pickWordUnit(n) { st.uw = n; st.wi = 0; renderWordUnits(); renderVocab(); }

function wordList() {
  var out = [];
  b().units.forEach(function (u) { u.vocab.forEach(function (v) { out.push({ u: u.n, v: v }); }); });
  var marks = load(LSM + b().id);
  if (st.uw) out = out.filter(function (x) { return x.u === st.uw; });
  if (st.wf === "new") out = out.filter(function (x) { return !marks[x.v[0]]; });
  if (st.wf === "done") out = out.filter(function (x) { return marks[x.v[0]]; });
  return out;
}

function renderVocab() {
  var list = wordList(), marks = load(LSM + b().id);
  var total = 0; b().units.forEach(function (u) { total += u.vocab.length; });
  var doneN = Object.keys(marks).length;
  if (st.wi >= list.length) st.wi = 0;
  q("wordIndex").textContent = (list.length ? st.wi + 1 : 0) + " / " + list.length + "（已掌握 " + doneN + "/" + total + "）";
  if (!list.length) { q("wordCard").innerHTML = '<p class="small">这个筛选下没有单词。</p>'; return; }
  var x = list[st.wi];
  var btn = q("zhBtn");
  if (btn) btn.textContent = st.hz ? "显示中文释义" : "隐藏中文释义";
  var zhLine = st.hz ? "" : '<p class="vzh">' + esc(x.v[1]) + "</p>";
  var exZh = st.hz ? "" : esc(x.v[3]);
  var missN2 = (errMap()[x.v[0]] || { n: 0 }).n;
  q("wordCard").innerHTML = '<span class="tag">第 ' + x.u + ' 单元</span>' +
    (missN2 ? '<span class="missn">默写错过 ' + missN2 + ' 次</span>' : "") +
    '<div class="word">' + esc(x.v[0]) +
    ' <button class="light" style="padding:5px 9px" onclick="KSP.say(\'' + esc(x.v[0]).replace(/'/g, "\\'") + '\')">🔊</button></div>' +
    zhLine +
    '<div class="vex">' + esc(x.v[2]) + "<br>" + exZh +
    ' <button class="light" style="padding:3px 7px" onclick="KSP.say(\'' + esc(x.v[2]).replace(/'/g, "\\'") + '\')">🔊</button></div>';
}

function toggleZh() {
  st.hz = !st.hz;
  var bz = q("zhBtn");
  if (bz) bz.textContent = st.hz ? "显示中文释义" : "隐藏中文释义";
  if (st.tab === "vocab") renderVocab();
  else if (st.tab === "units" && st.u >= 0 && q("unitDetail") && q("unitDetail").style.display === "block") openUnit(st.u);
}

function setFilter(v) { st.wf = v; st.wi = 0; renderVocab(); }
function prevWord() { var l = wordList(); if (!l.length) return; st.wi = (st.wi - 1 + l.length) % l.length; renderVocab(); }
function nextWord() { var l = wordList(); if (!l.length) return; st.wi = (st.wi + 1) % l.length; renderVocab(); }
function markWord() {
  var l = wordList(); if (!l.length) return;
  var m = load(LSM + b().id); m[l[st.wi].v[0]] = 1; save(LSM + b().id, m);
  if (st.wf !== "new") st.wi = st.wi + 1;
  renderVocab();
  renderUnits();
}
function speakWord() { var l = wordList(); if (l.length) speak(l[st.wi].v[0]); }

/* ---------- 语法 ---------- */
function gramTokens(name) {
  var out = [];
  String(name).split("/").forEach(function (p) {
    p = p.replace(/\u2013|\u2014/g, " ").replace(/-(?=\s|$)/g, " ").replace(/\(으\)/g, "").replace(/[()\-–—]/g, " ").trim();
    p = p.replace(/\s+/g, " ").trim();
    if (!p) return;
    out.push(p);
    var parts = p.split(" ");
    if (parts.length > 1) { out.push(parts[0]); out.push(parts[parts.length - 1]); }
  });
  var res = [];
  out.forEach(function (t) {
    t = String(t).replace(/[^가-힣]/g, " ").replace(/\s+/g, " ").trim();
    if (!t) return;
    res.push(t);
    var last = t.split(" ").pop();
    if (last.length > 1 && last.slice(-1) === "다") res.push(last.slice(0, -1));
  });
  var uniq = [];
  res.forEach(function (v) { if (uniq.indexOf(v) < 0) uniq.push(v); });
  return uniq.sort(function (a, b) { return b.length - a.length; });
}
function gramHi(name, sen) {
  var s = String(sen || ""), toks = gramTokens(name), hits = [];
  toks.forEach(function (t) {
    var from = 0, i;
    while ((i = s.indexOf(t, from)) >= 0) {
      var nxt = s.charAt(i + t.length);
      if (t.length > 1 || !nxt || !/[가-힣]/.test(nxt)) { hits.push({ i: i, n: t.length }); break; }
      from = i + 1;
    }
  });
  hits.sort(function (a, b) { return a.i - b.i || b.n - a.n; });
  var keep = [];
  hits.forEach(function (h) {
    if (keep.some(function (k) { return h.i < k.i + k.n && k.i < h.i + h.n; })) return;
    keep.push(h);
  });
  if (!keep.length) return esc(s);
  var out = "", pos = 0;
  keep.forEach(function (k) {
    out += esc(s.slice(pos, k.i)) + '<b class="gk">' + esc(s.slice(k.i, k.i + k.n)) + '</b>';
    pos = k.i + k.n;
  });
  return out + esc(s.slice(pos));
}

var gramItems = [];

function renderGrammar() {
  var h = "", n = 0;
  gramItems = [];
  b().units.forEach(function (u) {
    if (!u.grammar.length) return;
    h += '<div class="card"><h3>第 ' + u.n + " 单元 · " + esc(u.t) + "</h3>";
    u.grammar.forEach(function (g) {
      n++;
      var ex = [];
      if (g[3]) ex.push([g[3], g[5] || ""]);
      for (var i = 6; i + 1 < g.length; i += 2) { if (g[i]) ex.push([g[i], g[i + 1] || ""]); }
      gramItems.push({ name: g[0], struct: g[2], ex: ex, unit: u.n, idx: gramItems.length });
      var gi = gramItems.length - 1;
      h += '<div class="gitem"><div class="gname">' + esc(g[0]) + "</div><p>" + esc(g[1]) + "</p>" +
           '<p class="small">结构：<span class="gk">' + esc(g[2]) + "</span></p>";
      if (g[4]) h += '<p class="small">拆解：' + esc(g[4]) + "</p>";
      ex.forEach(function (p, k) {
        var ss = esc(p[0]).replace(/"/g, "&quot;");
        h += '<p class="gex" style="font-size:15px;line-height:1.6">' +
          (ex.length > 1 ? "例句" + (k + 1) + "：" : "例句：") + gramHi(g[0], p[0]) +
          ' <button class="light" style="padding:2px 7px" data-s="' + ss + '" onclick="KSP.sayBtn(this)">🔊</button></p>';
        if (p[1]) h += '<p class="gzh">' + esc(p[1]) + "</p>";
      });
      h += '<button class="light" style="margin-top:8px" onclick="KSP.pracOpen(' + gi + ')">✍️ 造句练习</button>' +
           '<div id="prac' + gi + '" class="pracbox" style="display:none"></div>';
      h += "</div>";
    });
    h += "</div>";
  });
  q("grammarCount").textContent = "共 " + n + " 条";
  q("grammarList").innerHTML = h;
}

/* ---------- 语法造句 · 本地批改引擎 ---------- */
var lastVoiceInput = null;

function pracOpen(i) {
  var g = gramItems[i], el = q("prac" + i);
  if (!g || !el) return;
  var exHint = g.ex.length ? "参考例句：" + esc(g.ex[0][0]) + (g.ex[0][1] ? "（" + esc(g.ex[0][1]) + "）" : "") : "";
  el.style.display = "block";
  el.innerHTML =
    '<p class="small">按结构 <b class="gk">' + esc(g.struct) + "</b> 写一句韩语，写完点检查。</p>" +
    '<input id="pracIn' + i + '" placeholder="用这个语法写一句韩语……" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">' +
    '<button class="action" onclick="KSP.pracCheck(' + i + ')">检查这句</button>' +
    '<button class="mic" onclick="KSP.voice(' + i + ')">🎤 说韩语</button>' +
    '<button class="light" onclick="KSP.pracEx(' + i + ')">看例句</button>' +
    '<button class="light" onclick="KSP.sayInput(' + i + ')">🔊 听我写的</button>' +
    '<div id="pracFb' + i + '" class="feedback"></div>' +
    '<div id="pracEx' + i + '" class="small" style="margin-top:6px"></div>';
  try { q("pracIn" + i).focus(); } catch (e) {}
}

function pracEx(i) {
  var g = gramItems[i], el = q("pracEx" + i);
  if (!g || !el) return;
  if (!g.ex.length) { el.innerHTML = "这条语法暂无例句，照结构写就行。"; return; }
  el.innerHTML = g.ex.map(function (p, k) {
    return '<div style="padding:3px 0">例' + (k + 1) + "：" + esc(p[0]) + (p[1] ? "<br><span style='color:#716b80'>" + esc(p[1]) + "</span>" : "") + "</div>";
  }).join("");
}

function sayInput(i) {
  var el = q("pracIn" + i);
  if (el && el.value.trim()) speak(el.value.trim());
}


/* ---------- 语音输入（系统语音识别） ---------- */
function voiceFallback() {
  showTtsWarn("这台设备没有可用的韩语语音识别。点输入框后，用键盘上的麦克风键说韩语即可（需要在系统里装韩语语音识别）。", false);
}
function voice(i) {
  lastVoiceInput = "pracIn" + i;
  var el = q(lastVoiceInput);
  if (el) { try { el.focus(); } catch (e) {} }
  if (window.AndroidSTT && window.AndroidSTT.start) {
    try { window.AndroidSTT.start(); return; } catch (e) {}
  }
  voiceFallback();
}
window.onVoiceResult = function (t) {
  if (!t) return;
  var el = lastVoiceInput ? q(lastVoiceInput) : null;
  if (!el) return;
  var cur = String(el.value || "").trim();
  el.value = cur ? cur + " " + String(t).trim() : String(t).trim();
  var box = q(String(lastVoiceInput).replace("pracIn", "pracFb"));
  if (box) { box.className = "feedback"; box.innerHTML = '<span style="color:#21804b">🎤 听到：' + esc(t) + "（可改字后再点检查）</span>"; }
};
window.onVoiceError = function (m) {
  showTtsWarn(m || "语音识别没成功，可能是没装韩语语音或没开麦克风权限。可以改用键盘语音输入。", false);
};

function isHangul(ch) { return !!ch && /[가-힣]/.test(ch); }
function hasBatchim(ch) {
  if (!isHangul(ch)) return null;
  var c = ch.charCodeAt(0) - 0xAC00;
  if (c < 0 || c > 11171) return null;
  return c % 28 !== 0;
}
function hasRieul(ch) {
  if (!isHangul(ch)) return false;
  var c = ch.charCodeAt(0) - 0xAC00;
  return c >= 0 && c <= 11171 && (c % 28) === 8;
}

var PART_RULES = [
  { t: "은", b: true }, { t: "는", b: false },
  { t: "을", b: true }, { t: "를", b: false },
  { t: "과", b: true }, { t: "와", b: false },
  { t: "으로", b: true }, { t: "로", b: false },
  { t: "이에요", b: true }, { t: "예요", b: false }
];
var PART_FIX = { "은": "는", "는": "은", "을": "를", "를": "을", "과": "와", "와": "과", "으로": "로", "로": "으로", "이에요": "예요", "예요": "이에요" };

function checkParticles(s) {
  var errs = [], fixed = s;
  PART_RULES.forEach(function (r) {
    var from = 0, i;
    while ((i = s.indexOf(r.t, from)) >= 0) {
      from = i + 1;
      var prev = s.charAt(i - 1);
      var next = s.charAt(i + r.t.length);
      if (!isHangul(prev)) continue;
      if (next && !/[ \t\n,.?!~、。？！]/.test(next) && !isHangul(next) && !/[\u3131-\u314e]/.test(next)) continue;
      var bt = hasBatchim(prev);
      if (bt === null) continue;
      var bad = false;
      if (r.t === "로") bad = bt && !hasRieul(prev);
      else if (r.t === "으로") bad = !bt || hasRieul(prev);
      else bad = bt !== r.b;
      if (bad) {
        var right = PART_FIX[r.t];
        if (r.t === "로") right = "으로";
        if (r.t === "으로") right = "로";
        errs.push({
          pos: i, len: r.t.length,
          msg: "「" + prev + r.t + "」用得不对：" + prev + (bt ? "有收音" : "没有收音") +
               "的后面要用「" + prev + right + "」，不是「" + prev + r.t + "」。",
          rep: right
        });
      }
    }
  });
  if (errs.length) {
    errs.forEach(function (e) { fixed = fixed.slice(0, e.pos) + e.rep + fixed.slice(e.pos + e.len); });
  }
  return { errs: errs, fixed: fixed };
}

function gramCheck(g, sen) {
  var s = String(sen || "").trim();
  var out = [], fixed = s, hasErr = false;
  if (!s) return { ok: false, items: [{ k: "bad", t: "先写一句再检查。" }], fixed: s };
  if (!/[가-힣]/.test(s)) {
    return { ok: false, items: [{ k: "bad", t: "这句里没有韩文。要用韩语（한국어）写，不能用中文或拼音。" }], fixed: s };
  }
  if (/\s/.test(s) === false && s.length > 6) {
    out.push({ k: "warn", t: "整句没有空格。韩语单词之间要空格，读起来才清楚。" });
    hasErr = true;
  }
  // 1) 有没有用上这个语法
  var toks = gramTokens(g.name), hit = false;
  toks.forEach(function (t) { if (t && s.indexOf(t) >= 0) hit = true; });
  if (!hit) {
    hasErr = true;
    out.push({ k: "bad", t: "这句里没有出现「" + g.name + "」的形态，等于没用上这个语法。" });
    out.push({ k: "tip", t: "要把句子改成这个结构：<b>" + esc(g.struct) + "</b>。" });
  } else {
    out.push({ k: "ok", t: "用上了「" + g.name + "」的形态。" });
  }
  // 2) 助词收音
  var pr = checkParticles(s);
  if (pr.errs.length) {
    hasErr = true;
    pr.errs.forEach(function (e) { out.push({ k: "bad", t: e.msg }); });
    fixed = pr.fixed;
  }
  // 3) 词典形结尾 / 结尾不完整
  var endBad = false;
  if (/다$/.test(s) && !/(습니다|ㅂ니다|입니다|아닙니다|ㅂ니까|습니까)$/.test(s)) {
    hasErr = true; endBad = true;
    out.push({ k: "bad", t: "结尾是词典形「…다」，口语/书面句子不能这样收尾。要改成 -아/어요（口语）或 -습니다/ㅂ니다（正式）。" });
  } else if (!/(요|다|까|죠|네|자|라|세요|ㅂ시오|ㅂ니다|습니다)[.!?~]?$/i.test(s)) {
    hasErr = true; endBad = true;
    out.push({ k: "warn", t: "这句好像没写完。结尾要有终结词尾，比如 -아/어요、-습니다、-까?、-죠。" });
  }
  if (hasErr) {
    if (fixed !== s) out.push({ k: "tip", t: "按上面的改法，这句应该是：<b>" + esc(fixed) + "</b>" });
    out.push({ k: "tip", t: "再对着例句读一遍：" + (g.ex.length ? esc(g.ex[0][0]) : "（暂无例句）") });
  } else {
    out.push({ k: "good", t: "结构和助词都没查出问题。" });
    out.push({ k: "tip", t: "本地只能查结构、助词收音和结尾，是否地道请对照例句再读一遍。" });
  }
  return { ok: !hasErr, items: out, fixed: fixed };
}

var FB_ICON = { bad: "✗ ", warn: "！ ", ok: "✓ ", good: "✓ ", tip: "→ " };

function pracCheck(i) {
  var g = gramItems[i], el = q("pracIn" + i), fb = q("pracFb" + i);
  if (!g || !el || !fb) return;
  var r = gramCheck(g, el.value);
  fb.className = "feedback " + (r.ok ? "good" : "bad");
  fb.innerHTML = r.items.map(function (x) {
    var col = x.k === "bad" ? "#b34836" : x.k === "warn" ? "#965b10" : x.k === "tip" ? "#4c3c77" : "#21804b";
    return '<div style="color:' + col + ';font-weight:600;margin:4px 0">' + FB_ICON[x.k] + x.t + "</div>";
  }).join("");
}
function sayBtn(el) { var t = el.getAttribute("data-s"); if (t) speak(t); }

/* ---------- 考试 ---------- */
function pickExam(v) { st.exam = v; renderExamInfo(); }
function renderExamInfo() {
  var v = st.exam || "T1";
  if (v === "T1") q("examInfo").textContent = "TOPIK I · 听力30 + 阅读40 · 100分钟 · 满分200（1级≥80 / 2级≥140）";
  else if (v === "T2") q("examInfo").textContent = "TOPIK II · 听力50 + 写作4 + 阅读50 · 180分钟 · 满分300（3级≥120 / 4级≥150 / 5级≥190 / 6级≥230）";
  else q("examInfo").textContent = "历届题型演练 · 共 " + (window.HIST || []).length + " 届 × 70 题（听力 30 + 阅读 40，共 " + ((window.HIST || []).length * 70) + " 题）· 不计分，逐题看答案";
}

function rot(it, i) {
  var n = it.opts.length, k = (i % n + 1) % n;
  var opts = it.opts.slice(k).concat(it.opts.slice(0, k));
  return { opts: opts, a: (it.a - k + n) % n };
}

function clockStart() {
  var t0 = Date.now();
  if (st.timer) clearInterval(st.timer);
  st.timer = setInterval(function () {
    var s = Math.floor((Date.now() - t0) / 1000);
    var m = Math.floor(s / 60);
    q("examClock").textContent = (m < 10 ? "0" + m : m) + ":" + (s % 60 < 10 ? "0" + (s % 60) : s % 60);
  }, 1000);
}

function startExam() {
  var v = st.exam || "T1";
  var area = q("examArea"), h = "";
  clockStart();
  if (v === "H") {
    h += '<p class="small">共 ' + (window.HIST || []).length + ' 届，选一届开始；做完能看到每题正确答案和中文。</p>';
    h += '<select id="histPick" style="margin-bottom:10px">';
    (window.HIST || []).forEach(function (hs, i) {
      h += '<option value="' + i + '">' + hs.name + "（" + hs.items.length + " 题）</option>";
    });
    h += '</select>';
    h += '<button class="action" onclick="KSP.openHist()">打开这一届</button>';
    area.innerHTML = h; return;
  }
  var ex = v === "T1" ? window.TOPIK1 : window.TOPIK2;
  ex.items.forEach(function (it, i) {
    if (it.type === "writing") {
      h += '<div class="card"><h3>' + esc(it.title) + "</h3><p>" + esc(it.task) + "</p>";
      if (it.hint) h += '<p class="small">提示：' + esc(it.hint) + "</p>";
      h += '<textarea id="w' + i + '" rows="5" placeholder="在这里写…"></textarea>';
      h += '<p class="small">参考：' + esc(it.tip) + "</p></div>";
      return;
    }
    h += '<div class="card" id="qcard' + i + '"><p class="small">第 ' + (i + 1) + " 题" + (v === "T1" ? (i < 30 ? " · 听力" : " · 阅读") : (i < 50 ? " · 听力" : " · 阅读")) + "</p>";
    if (it.s) {
      h += '<p style="font-size:16px;line-height:1.6">' + esc(it.s) + "</p>";
      h += '<button class="light" onclick="KSP.say(\'' + esc(it.s).replace(/'/g, "\\'") + '\')">🔊</button>';
    }
    if (it.passage) h += '<p style="font-size:15.5px;line-height:1.8">' + esc(it.passage) + "</p>";
    if (it.q) h += "<p><b>" + esc(it.q) + "</b></p>";
    var R = rot(it, i);
    R.opts.forEach(function (o, k) {
      h += '<label class="opt"><input type="radio" name="q' + i + '" value="' + k + '"><span>' + esc(optText(o)) + "</span></label>";
    });
    h += "</div>";
  });
  h += '<button class="action" onclick="KSP.submitExam()">交卷 / 看结果</button><div id="examResult"></div>';  area.innerHTML = h;
  q("examArea").scrollIntoView({ behavior: "smooth" });
}

function openHist() { var sel = q("histPick"); if (sel) renderHist(Number(sel.value)); }

var PART_ZH = { L: "听力", V: "词汇", G: "语法", R: "阅读" };
function renderHist(i) {
  var hs = window.HIST[i], h = "<h3>" + hs.name + " 题型演练</h3>";
  hs.items.forEach(function (it, k) {
    h += '<div class="card"><p class="small">第 ' + (k + 1) + " 题" + (it.part ? " · " + (PART_ZH[it.part] || esc(it.part)) : "") + "</p>";
    if (it.passage) {
      if (it.s) h += '<p class="small">' + esc(it.s) + "</p>";
      h += '<p style="font-size:15.5px;line-height:1.85">' + esc(it.passage) + "</p>";
      h += '<button class="light" onclick="KSP.say(\'' + esc(it.passage).replace(/'/g, "\\'") + '\')">🔊 朗读短文</button>';
    } else {
      h += '<p style="font-size:16px;line-height:1.6">' + esc(it.s) + "</p>";
      if (it.part === "L") h += '<button class="light" onclick="KSP.say(\'' + esc(it.s).replace(/'/g, "\\'") + '\')">🔊 听这一题</button>';
    }
    if (it.q) h += "<p><b>" + esc(it.q) + "</b></p>";
    var R = rot(it, k);
    R.opts.forEach(function (o, j) {
      h += '<label class="opt"><input type="radio" name="h' + k + '" value="' + j + '"><span>' + esc(optText(o)) + "</span></label>";
    });
    h += '<button class="light" onclick="KSP.checkHist(' + k + "," + R.a + ')">对答案</button><div id="hfb' + k + '" class="feedback" data-ans="' + esc(R.opts[R.a]).replace(/"/g, "&quot;") + '" data-az="' + esc(it.az || "").replace(/"/g, "&quot;") + '"></div></div>';
  });
  q("examArea").innerHTML = h;
}

function checkHist(k, a) {
  var r = document.querySelector('input[name="h' + k + '"]:checked');
  var fb = q("hfb" + k);
  if (!r) { fb.className = "feedback bad"; fb.textContent = "先选一个"; return; }
  var ok = Number(r.value) === a;
  var ans = fb.getAttribute("data-ans") || "";
  var az = fb.getAttribute("data-az") || "";
  fb.className = "feedback " + (ok ? "good" : "bad");
  fb.innerHTML = ok ? "✓ 正确" : "✗ 错误<br>正确答案：<b>" + esc(ans) + "</b>" + (az ? '<br><small>中文：' + esc(az) + "</small>" : "");
}

/* ---------- 默写本 ---------- */
var dz = { unit: -1, idx: 0, list: [], misses: 0, done: 0, typed: "", passing: false, t: null, weak: false, tries: 0 };
var dzm = "zh2ko";
var LSE = "ksp2_err_";

function errKey() { return LSE + b().id; }
function errMap() { return load(errKey()); }
function bumpMiss(k) {
  var m = errMap(), o = m[k] || { n: 0, t: 0 };
  o.n++; o.t = Date.now(); m[k] = o; save(errKey(), m);
}
function resetErr() { save(errKey(), {}); }

function weakWords() {
  var m = errMap(), out = [];
  b().units.forEach(function (u) {
    u.vocab.forEach(function (v) {
      if (m[v[0]] && m[v[0]].n > 0) out.push({ u: u.n, v: v, n: m[v[0]].n });
    });
  });
  out.sort(function (a, c) { return c.n - a.n; });
  return out;
}

function dictList() {
  var bk = b(), h = "";
  bk.units.forEach(function (u, i) {
    h += '<button class="ubtn" onclick="KSP.openDict(' + i + ')"><b>第 ' + u.n + ' 单元</b><span>' + esc(u.tz) + " · " + u.vocab.length + " 词</span></button>";
  });
  q("dictUnits").innerHTML = h;
  q("dictArea").innerHTML = "";
  q("dictWeakArea").innerHTML = "";
  q("dictIndex").textContent = "";
  dz = { unit: -1, idx: 0, list: [], misses: 0, done: 0, typed: "", passing: false, t: null, weak: false, tries: 0 };
}

function openDict(i) {
  var u = b().units[i], list = u.vocab.map(function (v) { return { u: u.n, v: v }; });
  dz = { unit: i, idx: 0, list: list, misses: 0, done: 0, typed: "", passing: false, t: null, weak: false, tries: 0 };
  q("dictUnits").innerHTML = "";
  q("dictWeakArea").innerHTML = "";
  renderDictQ();
}

/* 只练写错过的词 */
function dictWeak() {
  var wl = weakWords(), h = '<div class="card"><h3>错词榜 <span class="small">本册写错过的词</span></h3>';
  if (!wl.length) {
    h += '<p class="small">还没写错过任何词。先去默写，写错的词会自动记在这里，练得越多越准。</p>' +
      '<button class="light" onclick="KSP.dictList()">回单元列表</button></div>';
  } else {
    h += '<p class="small">共 ' + wl.length + ' 个词写过。数字是写错次数，越多越该练。</p>';
    wl.slice(0, 40).forEach(function (x) {
      h += '<div class="missrow"><div class="missko">' + esc(x.v[0]) + ' <span class="small">' + esc(x.v[1]) + '</span></div>' +
        '<span class="missn">错 ' + x.n + ' 次</span></div>';
    });
    h += '<button class="action" onclick="KSP.startWeak()">只练这些错词（' + wl.length + ' 个）</button>' +
      '<button class="light" onclick="KSP.dictList()">回单元列表</button>' +
      '<button class="light" onclick="KSP.clearErr()">清空错词记录</button>';
    h += "</div>";
  }
  q("dictUnits").innerHTML = "";
  q("dictArea").innerHTML = "";
  q("dictWeakArea").innerHTML = h;
  q("dictIndex").textContent = "错词 " + wl.length + " 个";
}

function clearErr() {
  if (!confirm("清空本册所有错词记录？")) return;
  resetErr(); dictWeak();
}

function startWeak() {
  var wl = weakWords();
  if (!wl.length) { dictWeak(); return; }
  dz = { unit: -1, idx: 0, list: wl.map(function (x) { return { u: x.u, v: x.v }; }), misses: 0, done: 0, typed: "", passing: false, t: null, weak: true, tries: 0 };
  q("dictWeakArea").innerHTML = "";
  renderDictQ();
}

function normKo(s) { return String(s == null ? "" : s).replace(/[\s.,?!~·"'’‘\u3000]/g, "").toLowerCase(); }
function normZh(s) {
  return String(s == null ? "" : s)
    .replace(/（[^）]*）/g, "").replace(/\([^)]*\)/g, "")
    .replace(/[\s.,?!~·"'’‘、，。？：；\u3000]/g, "");
}

function dictAnswer() {
  var it = dz.list[dz.idx];
  if (!it) return null;
  return { u: it.u, v: it.v, ans: dzm === "zh2ko" ? normKo(it.v[0]) : normZh(it.v[1]), disp: dzm === "zh2ko" ? it.v[0] : it.v[1] };
}

function renderDictQ() {
  var it = dz.list[dz.idx];
  if (!it) {
    var left = weakWords().length;
    q("dictIndex").textContent = "已完成";
    q("dictArea").innerHTML = '<div class="card"><h3>默写完成</h3>' +
      '<p class="dictok">✓ 这一轮 ' + dz.list.length + " 个词全部写对</p>" +
      '<p class="small">中途写错 ' + dz.misses + " 次。写错的词已记进错词榜，下次可以直接只练它们。</p>" +
      (left ? '<p class="small">本册错词榜现在共 ' + left + " 个词。</p>" : "") +
      '<button class="action" onclick="KSP.' + (dz.weak ? "startWeak()" : "openDict(" + dz.unit + ")") + '">再练一遍</button>' +
      '<button class="light" onclick="KSP.dictWeak()">看错词榜</button>' +
      '<button class="light" onclick="KSP.dictList()">换一个单元</button></div>';
    return;
  }
  var v = it.v, n = dz.idx + 1, tot = dz.list.length;
  var isKo = dzm === "zh2ko";
  q("dictIndex").textContent = n + " / " + tot + (dz.unit >= 0 ? "（第 " + it.u + " 单元）" : "（只练错词）");
  var qLine = isKo
    ? '<p class="dictzh">' + esc(v[1]) + "</p>"
    : '<p class="dictzh" style="font-size:20px">' + esc(v[0]) +
      ' <button class="light" style="padding:3px 7px" onclick="KSP.say(\'' + esc(v[0]).replace(/'/g, "\\'") + '\')">🔊</button></p>';
  var missN = errMap()[v[0]] ? errMap()[v[0]].n : 0;
  q("dictArea").innerHTML = '<div class="card">' +
    '<p class="small">' + (dz.unit >= 0 ? "第 " + it.u + " 单元 · " : "") + "第 " + n + " / " + tot + " 个词 · " +
    (isKo ? "看中文写韩语" : "看韩语写中文") + '<span id="dzMiss">' + (missN ? '　<span class="missn">这个词错过 ' + missN + " 次</span>" : "") + "</span></p>" +
    qLine +
    '<div class="dictlive" id="dzLive"></div>' +
    '<input class="dictko" id="dzInput" placeholder="' + (isKo ? "在这里写韩语" : "在这里写中文意思") + '" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">' +
    '<button class="action" onclick="KSP.dictCheck()">提交</button>' +
    '<button class="light" onclick="KSP.dictTip()">提示</button>' +
    '<button class="light" onclick="KSP.dictList()">← 单元列表</button>' +
    (isKo ? "" : '<button class="light" onclick="KSP.say(\'' + esc(v[0]).replace(/'/g, "\\'") + '\')">🔊 听</button>') +
    '<div id="dzFb" class="feedback"></div></div>';
  var inp = q("dzInput");
  inp.value = dz.typed || "";
  try { inp.focus(); } catch (e) {}
  inp.oninput = function () {
    dz.typed = inp.value;
    if (dz.comp) return;
    clearTimeout(dz.t);
    dz.t = setTimeout(dictLive, 140);
  };
  inp.oncompositionstart = function () { dz.comp = true; };
  inp.oncompositionend = function () { dz.comp = false; dz.typed = inp.value; dictLive(); };
  inp.onkeydown = function (e) { if (e.key === "Enter") { e.preventDefault(); dictCheck(); } };
}

function dictLive() {
  var A = dictAnswer();
  var inp = q("dzInput"), box = q("dzLive");
  if (!A || !inp || !box) return;
  var typed = dzm === "zh2ko" ? String(inp.value || "").replace(/\s+/g, "") : normZh(inp.value);
  var ans = A.ans, h = "";
  for (var i = 0; i < ans.length; i++) {
    var c = typed[i];
    if (c === undefined) h += '<span class="dzh-void">·</span>';
    else h += '<span class="' + (c === ans[i] ? "dzh-ok" : "dzh-no") + '">' + esc(c) + "</span>";
  }
  if (typed.length > ans.length) h += '<span class="dzh-no">' + esc(typed.slice(ans.length)) + "</span>";
  box.innerHTML = typed ? h : "";
  if (typed && typed === ans) {
    if (!dz.passing) { dz.passing = true; box.innerHTML = h + ' <b class="dzh-allok">全对</b>'; setTimeout(dictAdvance, 650); }
  } else {
    dz.passing = false;
  }
}

function dictAdvance() {
  dz.idx++; dz.typed = ""; dz.passing = false; dz.tries = 0;
  renderDictQ();
}

function dictCheck() {
  var A = dictAnswer();
  if (!A) return;
  var inp = q("dzInput"), fb = q("dzFb");
  var raw = String(inp.value || "");
  var val = dzm === "zh2ko" ? normKo(raw) : normZh(raw);
  if (!val) { fb.className = "feedback bad"; fb.textContent = "先写一个再提交"; return; }
  var okNow;
  if (dzm === "zh2ko") {
    okNow = val === A.ans;
  } else {
    okNow = val === A.ans || (A.ans.indexOf(val) >= 0 && val.length >= 2);
  }
  if (okNow) {
    if (dz.passing) return;
    if (errMap()[A.v[0]]) { /* 之前错过，这次写对也保留错词记录，只提示 */ }
    dz.passing = true;
    dz.done++;
    fb.className = "feedback good";
    fb.innerHTML = "✓ 对了：" + esc(A.v[0]) + "（" + esc(A.v[1]) + "）";
    q("dzLive").innerHTML = "";
    inp.disabled = true;
    setTimeout(dictAdvance, 700);
  } else {
    dz.misses++; dz.tries++;
    bumpMiss(A.v[0]);
    var mn = (errMap()[A.v[0]] || { n: 0 }).n, mb = q("dzMiss");
    if (mb) mb.innerHTML = '　<span class="missn">这个词错过 ' + mn + " 次</span>";
    fb.className = "feedback bad";
    fb.innerHTML = "✗ 不对，再写一遍（写对才能过，写错的词会记进错词榜）。" +
      (dz.tries >= 3 ? '<br><span class="small">提示：' + dictTipText(A) + "</span>" : "");
    inp.value = ""; dz.typed = "";
    inp.classList.remove("shake"); void inp.offsetWidth; inp.classList.add("shake");
    try { inp.focus(); } catch (e) {}
    setTimeout(function () { inp.classList.remove("shake"); }, 700);
  }
}

function dictTipText(A) {
  if (dzm === "zh2ko") {
    var k = A.v[0].replace(/\s+/g, "");
    return "一共 " + k.length + " 个字，开头是「" + k.charAt(0) + "」。";
  }
  return "中文意思共 " + A.ans.length + " 个字，开头是「" + A.ans.charAt(0) + "」。";
}

function dictTip() {
  var A = dictAnswer();
  if (!A) return;
  var fb = q("dzFb");
  fb.className = "feedback";
  fb.style.color = "#965b10";
  fb.textContent = "提示：" + dictTipText(A);
}

function dictMode() {
  dzm = dzm === "zh2ko" ? "ko2zh" : "zh2ko";
  var btn = q("dictModeBtn");
  if (btn) btn.textContent = dzm === "zh2ko" ? "模式：看中文写韩语" : "模式：看韩语写中文";
  dictList();
  dictWeak();
}

function submitExam() {
  var v = st.exam || "T1";
  if (v === "H") { return; }
  var ex = v === "T1" ? window.TOPIK1 : window.TOPIK2;
  var ls = 0, ln = 0, rs = 0, rn = 0, wrong = [];
  ex.items.forEach(function (it, i) {
    var c0 = q("qcard" + i);
    if (c0) { var olds = c0.querySelectorAll(".res"); for (var oi = 0; oi < olds.length; oi++) olds[oi].parentNode.removeChild(olds[oi]); }
  });
  ex.items.forEach(function (it, i) {
    if (it.type === "writing") return;
    var r = document.querySelector('input[name="q' + i + '"]:checked');
    var isListen = i < ex.listenSplit;
    if (isListen) ln++; else rn++;
    var R = rot(it, i);
    var ok = r && Number(r.value) === R.a;
    if (isListen) { if (ok) ls++; } else { if (ok) rs++; }
    if (!ok) wrong.push({ i: i, it: it, R: R, isListen: isListen });
    var card = q("qcard" + i);
    if (card) {
      var box = document.createElement("div");
      box.className = "res " + (ok ? "ok" : "no");
      if (ok) box.innerHTML = "✓ 正确";
      else box.innerHTML = "✗ 错误" + (r ? "（你选了：" + esc(R.opts[Number(r.value)]) + "）" : "（未作答）") +
        "<br>正确答案：<b>" + esc(R.opts[R.a]) + "</b>" + (it.az ? '<br><small>中文：' + esc(it.az) + "</small>" : "");
      card.appendChild(box);
    }
  });
  var lScore = ln ? Math.round(ls / ln * ex.listenScore) : 0;
  var rScore = rn ? Math.round(rs / rn * ex.readScore) : 0;
  var wScore = 0;
  if (v === "T2") {
    var wv = q("wscore"); wScore = wv ? Math.max(0, Math.min(100, Number(wv.value) || 0)) : 0;
  }
  var total = lScore + rScore + wScore;
  var html = '<div class="card"><h3>成绩</h3>' +
    "<p>听力 " + ls + "/" + ln + " 题 → <b>" + lScore + "</b> 分</p>" +
    "<p>阅读 " + rs + "/" + rn + " 题 → <b>" + rScore + "</b> 分</p>";
  if (v === "T2") {
    html += '<p>写作自评：<input id="wscore" type="number" min="0" max="100" value="' + wScore + '" style="width:90px"> 分（满分100，按参考要点自评）</p>';
    html += "<p>总分 <b>" + total + "</b> / 300</p>";
  }
  if (v === "T1") {
    html += "<p>总分 <b>" + total + "</b> / 200</p>";
    html += "<p>等级：<b>" + (total >= 140 ? "TOPIK 2级" : total >= 80 ? "TOPIK 1级" : "未达1级") + "</b></p>";
  } else {
    var lv = total >= 230 ? "6级" : total >= 190 ? "5级" : total >= 150 ? "4级" : total >= 120 ? "3级" : "未达3级";
    html += "<p>等级：<b>TOPIK " + lv + "</b>（按当前写作自评）</p>";
  }
  html += '<p class="small">错题 ' + wrong.length + " 道。这是按官方题型自编的模拟卷，不是真题。</p>";
  html += '<button class="light" onclick="KSP.submitExam()">按写作分重算</button></div>';
  if (wrong.length) {
    html += '<div class="card"><h3>错题清单</h3>';
    wrong.forEach(function (w) {
      html += '<div class="gitem"><p class="small">第 ' + (w.i + 1) + " 题 · " + (w.isListen ? "听力" : "阅读") + "</p>";
      html += "<p>" + esc(w.it.s || w.it.passage) + "</p>";
      if (w.it.q) html += '<p class="small">' + esc(w.it.q) + "</p>";
      html += "<p>正确答案：<b>" + esc(w.R.opts[w.R.a]) + "</b></p>" +
        (w.it.az ? '<p class="small">中文：' + esc(w.it.az) + "</p>" : "") + "</div>";
    });
    html += "</div>";
  }
  q("examResult").innerHTML = html;
}

/* ---------- 导航 ---------- */
function go(tab) {
  st.tab = tab;
  Array.prototype.forEach.call(document.querySelectorAll("nav button"), function (btn) {
    btn.classList.toggle("active", btn.getAttribute("data-tab") === tab);
  });
  Array.prototype.forEach.call(document.querySelectorAll(".panel"), function (p) {
    p.classList.toggle("active", p.id === tab);
  });
  if (tab === "vocab") { renderWordUnits(); renderVocab(); }
  if (tab === "grammar") renderGrammar();
  if (tab === "dict") dictList();
  window.scrollTo(0, 0);
}

function pickBook(i) {
  st.b = i; st.u = -1; st.wi = 0; st.uw = 0;
  renderBookbar(); renderUnits();
  if (st.tab === "vocab") { renderWordUnits(); renderVocab(); }
  if (st.tab === "grammar") renderGrammar();
  if (st.tab === "dict") dictList();
}

function init() {
  st.exam = "T1";
  var mb = q("dictModeBtn"); if (mb) mb.textContent = dzm === "zh2ko" ? "模式：看中文写韩语" : "模式：看韩语写中文";
  renderBookbar();
  renderUnits();
  renderExamInfo();
  Array.prototype.forEach.call(document.querySelectorAll("nav button"), function (btn) {
    btn.onclick = function () { go(btn.getAttribute("data-tab")); };
  });
}

window.KSP = {
  pickBook: pickBook, openUnit: openUnit, closeUnit: closeUnit, finishUnit: finishUnit,
  checkList: checkList, checkRead: checkRead, checkQuiz: checkQuiz,
  setFilter: setFilter, prevWord: prevWord, nextWord: nextWord, markWord: markWord, speakWord: speakWord,
  toggleZh: toggleZh,
  pickWordUnit: pickWordUnit,
  openDict: openDict, dictList: dictList, dictCheck: dictCheck, dictTip: dictTip, dictMode: dictMode,
  dictWeak: dictWeak, startWeak: startWeak, clearErr: clearErr, dictLive: dictLive,
  pracOpen: pracOpen, pracCheck: pracCheck, pracEx: pracEx, voice: voice, sayInput: sayInput,
  say: speak, sayBtn: sayBtn,
  pickExam: pickExam, startExam: startExam, submitExam: submitExam, renderHist: renderHist, openHist: openHist, checkHist: checkHist,
  go: go, init: init
};

window.__kspTest = {
  hasBatchim: hasBatchim, hasRieul: hasRieul, checkParticles: checkParticles,
  gramCheck: gramCheck, gramTokens: gramTokens, normZh: normZh, normKo: normKo
};

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
})();
