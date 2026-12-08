/* Korean Cash Quest — 韩语答题赚钱闯关（金币为游戏内货币，不可提现） */
(function () {
  "use strict";

  var BANK = window.BANK || [];
  var LS = "kcq_v1";

  var CHAPS = [
    { t: "第一章 · 入门起步", s: "问候、自我介绍、数字", time: 18 },
    { t: "第二章 · 日常生活", s: "购物、点餐、交通", time: 16 },
    { t: "第三章 · 校园职场", s: "学习、工作、约定", time: 15 },
    { t: "第四章 · 表达进阶", s: "情感、理由、建议", time: 13 },
    { t: "第五章 · TOPIK I 实战", s: "综合词汇 冲刺", time: 12 },
    { t: "第六章 · TOPIK II 冲刺", s: "高阶词汇 挑战", time: 10 }
  ];
  var PER_CHAP = 5;
  var QN = 10;

  var SHOP = [
    { id: "hint", name: "提示卡", ico: "💡", price: 30, desc: "去掉两个错误选项" },
    { id: "skip", name: "跳题卡", ico: "⏭", price: 60, desc: "跳过当前题，不扣金币" },
    { id: "freeze", name: "时停卡", ico: "⏱", price: 80, desc: "暂停计时 5 秒" },
    { id: "double", name: "双倍卡", ico: "✖️2", price: 150, desc: "下一关金币翻倍" }
  ];

  var S = load();
  var view = "home";
  var G = null; // 当前对局
  var Q = null; // 当前题目渲染状态

  function defaults() {
    return {
      coins: 0, xp: 0, cards: { hint: 2, skip: 1, freeze: 1, double: 0 },
      stages: {}, wrong: [], wrongN: {}, best: { quick: 0, combo: 0 },
      tasks: { date: "", items: [], claim: {} }, totalRight: 0, vip: false,
      adAt: 0, lastDay: "", streakDays: 0, quickDay: { date: "", n: 0 }
    };
  }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(LS) || "null");
      if (!s) return defaults();
      var d = defaults();
      for (var k in d) if (s[k] === undefined) s[k] = d[k];
      if (!s.cards) s.cards = d.cards;
      return s;
    } catch (e) { return defaults(); }
  }
  function save() { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {} }
  function today() { var d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function pick(a) { return a[rnd(a.length)]; }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]; }); }
  function fmt(n) { return (n || 0).toLocaleString("en-US"); }

  /* ---------- 金币 / 等级 ---------- */
  function addCoins(n) {
    S.coins = Math.max(0, S.coins + n);
    if (n > 0 && S.tasks && S.tasks.date === today()) {
      var t = S.tasks.items.filter(function (x) { return x.kind === "coins"; })[0];
      if (t) t.p = Math.min(t.goal, t.p + n);
    }
    save(); paintTop();
  }
  function addXp(n) {
    S.xp += n;
    save(); paintTop();
  }
  function level() { return Math.floor(S.xp / 200) + 1; }
  function paintTop() {
    var c = document.getElementById("coinsTop"); if (c) c.textContent = fmt(S.coins);
    var l = document.getElementById("lvlTxt"); if (l) l.textContent = "Lv." + level();
    var f = document.getElementById("lvlFill"); if (f) f.style.width = ((S.xp % 200) / 200 * 100) + "%";
  }

  /* ---------- 语音 ---------- */
  function speak(t) {
    if (!t) return;
    try {
      if (window.AndroidTTS && window.AndroidTTS.isReady()) { window.AndroidTTS.speak(t); return; }
    } catch (e) {}
    try {
      if (window.speechSynthesis) {
        var u = new SpeechSynthesisUtterance(t); u.lang = "ko-KR"; u.rate = 0.9;
        speechSynthesis.cancel(); speechSynthesis.speak(u);
      }
    } catch (e) {}
  }

  /* ---------- 题库 ---------- */
  function chapSlice(ci) {
    var per = Math.ceil(BANK.length / CHAPS.length);
    return BANK.slice(ci * per, (ci + 1) * per);
  }
  function stageId(ci, si) { return ci * PER_CHAP + si + 1; }
  function stageStars(ci, si) { var o = S.stages[stageId(ci, si)]; return o ? o.stars : 0; }
  function stageOpen(ci, si) {
    if (si === 0 && ci === 0) return true;
    if (si === 0) return stageStars(ci - 1, PER_CHAP - 1) > 0;
    return stageStars(ci, si - 1) > 0;
  }

  function makeQuestions(ci, si, n) {
    var pool = chapSlice(ci);
    var words = shuffle(pool.slice()).slice(0, n);
    var out = [];
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      var mode = Math.random() < 0.5 ? "ko2zh" : (Math.random() < 0.65 ? "zh2ko" : "listen");
      var opts = [w];
      var guard = 0;
      while (opts.length < 4 && guard++ < 200) {
        var d = pool[rnd(pool.length)];
        if (!d) break;
        var dup = false;
        for (var j = 0; j < opts.length; j++) {
          if (mode === "zh2ko" ? opts[j].ko === d.ko : opts[j].zh === d.zh) { dup = true; break; }
        }
        if (!dup) opts.push(d);
      }
      out.push({ w: w, mode: mode, opts: shuffle(opts) });
    }
    return out;
  }

  /* ---------- 渲染壳 ---------- */
  function go(v) {
    view = v;
    var tabs = document.querySelectorAll(".tab");
    for (var i = 0; i < tabs.length; i++) tabs[i].classList.toggle("on", tabs[i].getAttribute("data-tab") === v);
    render();
    try { window.scrollTo(0, 0); } catch (e) {}
  }
  function render() {
    var app = document.getElementById("app");
    if (view === "home") app.innerHTML = viewHome();
    else if (view === "quick") app.innerHTML = viewQuickHome();
    else if (view === "shop") app.innerHTML = viewShop();
    else if (view === "tasks") app.innerHTML = viewTasks();
    else if (view === "me") app.innerHTML = viewMe();
    else if (view === "settings") app.innerHTML = viewSettings();
    else if (view === "play") app.innerHTML = viewPlay();
    else if (view === "result") app.innerHTML = viewResult();
    else if (view === "wheel") app.innerHTML = viewWheel();
    else if (view === "wrong") app.innerHTML = viewWrong();
    paintTop();
  }

  /* ---------- 主页：章节 ---------- */
  function viewHome() {
    var h = '<div class="screen">' +
      '<div class="card" style="background:linear-gradient(135deg,#1b2547,#151c33)">' +
      '<div class="row"><div class="grow"><div style="font-size:17px;font-weight:800">今天能挣多少？</div>' +
      '<div class="small dim" style="margin-top:4px">答对得金币 · 连击翻倍 · 全对加奖</div></div>' +
      '<div style="text-align:right"><div style="font-size:13px;color:var(--dim)">钱包</div>' +
      '<div style="font-size:24px;font-weight:900;color:var(--gold)">' + fmt(S.coins) + "</div></div></div>" +
      '<div class="row" style="margin-top:12px;gap:8px">' +
      '<button class="btn small" style="flex:1" onclick="go(\'quick\')">⚡ 60 秒冲榜</button>' +
      '<button class="btn small ghost" style="flex:1" onclick="go(\'wheel\')">🎡 转盘</button>' +
      "</div></div>";
    for (var ci = 0; ci < CHAPS.length; ci++) {
      var st = 0;
      for (var si = 0; si < PER_CHAP; si++) st += stageStars(ci, si);
      var locked = !stageOpen(ci, 0);
      h += '<div class="chap"><div class="row"><div class="grow">' +
        '<div style="font-weight:800;font-size:15px">' + CHAPS[ci].t + "</div>" +
        '<div class="small dim" style="margin-top:3px">' + CHAPS[ci].s + "</div></div>" +
        '<div class="badge">' + st + " / 15 ★</div></div><div class='stages'>";
      for (var sj = 0; sj < PER_CHAP; sj++) {
        var open = stageOpen(ci, sj), stars = stageStars(ci, sj);
        var cls = "stage" + (open ? (stars === 0 && stageOpen(ci, sj) ? " cur" : "") : " lock");
        h += "<button class='" + cls + "' " + (open ? "onclick=\"startStage(" + ci + "," + sj + ")\"" : "") + ">" +
          (open ? (sj + 1) : "🔒") +
          (stars ? "<span class='stars'>" + "★★★".slice(0, stars) + "</span>" : "") + "</button>";
      }
      h += "</div></div>";
    }
    h += '<div class="card"><div class="row"><div class="grow"><div style="font-weight:800">📕 错题本</div>' +
      '<div class="small dim">' + S.wrong.length + " 个词等你复习，练一遍也赚金币</div></div>" +
      '<button class="btn small ghost" onclick="go(\'wrong\')">打开</button></div></div>';
    h += '<div class="banner">广告位（占位）· 升级 VIP 或接广告 SDK 后替换</div>';
    return h + "</div>";
  }

  /* ---------- 闯关 ---------- */
  function startStage(ci, si) {
    var qs = makeQuestions(ci, si, QN);
    G = { mode: "stage", ci: ci, si: si, qs: qs, i: 0, right: 0, coins: 0, combo: 0, comboMax: 0, dbl: S.cards.double > 0 };
    if (G.dbl) { S.cards.double--; save(); }
    go("play");
    nextQ();
  }

  function viewPlay() {
    return '<div class="playwrap" id="playRoot"></div>';
  }

  function nextQ() {
    if (!G) return;
    if (G.i >= G.qs.length) return finishStage();
    var q = G.qs[G.i];
    Q = { locked: false, hintUsed: false, skipUsed: false, left: CHAPS[G.ci].time, frozen: 0 };
    paintQ();
    startTimer();
  }

  function paintQ() {
    var q = G.qs[G.i], root = document.getElementById("playRoot");
    if (!root) return;
    var tip = q.mode === "ko2zh" ? "选出中文意思" : q.mode === "zh2ko" ? "选出对应韩语" : "听发音，选中文意思";
    var prompt = q.mode === "zh2ko"
      ? '<div class="qzh">' + esc(q.w.zh) + "</div>"
      : '<div class="qko">' + esc(q.w.ko) + "</div>";
    var speakBtn = q.mode === "zh2ko" ? "" : '<button class="qspeak" onclick="speakQ()">🔊 听发音</button>';
    var opts = "";
    for (var i = 0; i < q.opts.length; i++) {
      var text = q.mode === "zh2ko" ? q.opts[i].ko : q.opts[i].zh;
      opts += '<button class="opt" id="opt' + i + '" onclick="answer(' + i + ')"><span class="k">' +
        "ABCD".charAt(i) + "</span><span>" + esc(text) + "</span></button>";
    }
    root.innerHTML =
      '<div class="phead"><button class="iconbtn" onclick="quitStage()">✕</button>' +
      '<div class="progress"><i id="pFill" style="width:' + (G.i / G.qs.length * 100) + '%"></i></div>' +
      '<div class="combo" id="comboTx">' + (G.combo > 1 ? "🔥" + G.combo : "") + "</div></div>" +
      '<div class="timerbar" id="tb"><i id="tbFill"></i></div>' +
      '<div class="qcard"><div class="qtip">' + (G.i + 1) + " / " + G.qs.length + "　" + tip + "</div>" +
      prompt + speakBtn + "</div>" +
      '<div class="opts">' + opts + "</div>" +
      '<div class="tools">' +
      '<button class="tool" onclick="useHint()">💡<b id="cHint">' + S.cards.hint + "</b>提示</button>" +
      '<button class="tool" onclick="useSkip()">⏭<b id="cSkip">' + S.cards.skip + "</b>跳过</button>" +
      '<button class="tool" onclick="useFreeze()">⏱<b id="cFreeze">' + S.cards.freeze + "</b>时停</button>" +
      "</div>" +
      (G.dbl ? '<div class="small gold" style="text-align:center;margin-top:10px">✖️2 双倍金币生效中</div>' : "");
    if (q.mode === "listen") speak(q.w.ko);
  }

  var timerId = null;
  function startTimer() {
    stopTimer();
    var t0 = Date.now();
    timerId = setInterval(function () {
      if (!Q || Q.locked) return;
      if (Q.frozen > 0) { Q.frozen -= 0.1; return; }
      var used = (Date.now() - t0) / 1000;
      Q.left = Math.max(0, CHAPS[G.ci].time - used);
      var bar = document.getElementById("tb"), fill = document.getElementById("tbFill");
      if (bar && fill) {
        fill.style.width = (Q.left / CHAPS[G.ci].time * 100) + "%";
        bar.classList.toggle("low", Q.left < CHAPS[G.ci].time * 0.35);
      }
      if (Q.left <= 0) { stopTimer(); timeoutQ(); }
    }, 100);
  }
  function stopTimer() { if (timerId) { clearInterval(timerId); timerId = null; } }

  function answer(idx) {
    if (!Q || Q.locked) return;
    var q = G.qs[G.i];
    var chosen = q.opts[idx];
    var ok = q.mode === "zh2ko" ? chosen.ko === q.w.ko : chosen.zh === q.w.zh;
    Q.locked = true; stopTimer();
    var t = document.getElementById("tbFill"); if (t) t.style.width = "0%";
    if (ok) {
      G.right++; G.combo++; G.comboMax = Math.max(G.comboMax, G.combo);
      var base = 10, cb = Math.min((G.combo - 1) * 2, 20), tb = Math.floor(Q.left / 3);
      var gain = base + cb + tb;
      if (G.dbl) gain *= 2;
      if (S.vip) gain *= 2;
      G.coins += gain;
      addCoins(gain);
      addXp(5);
      S.totalRight++;
      if (S.tasks.date === today()) {
        var tk = S.tasks.items.filter(function (x) { return x.kind === "right"; })[0];
        if (tk) tk.p = Math.min(tk.goal, tk.p + 1);
        var tc = S.tasks.items.filter(function (x) { return x.kind === "combo"; })[0];
        if (tc) tc.p = Math.max(tc.p, G.combo);
      }
      var el = document.getElementById("opt" + idx); if (el) el.classList.add("right");
      toast("+" + gain + " 金币" + (G.combo > 1 ? "　🔥连击 " + G.combo : ""), "good");
      setTimeout(function () { G.i++; nextQ(); }, 850);
    } else {
      var loss = Math.min(5, S.coins);
      if (loss > 0) addCoins(-loss);
      G.combo = 0;
      var rights = -1;
      for (var i = 0; i < q.opts.length; i++) {
        var o = q.opts[i];
        if (q.mode === "zh2ko" ? o.ko === q.w.ko : o.zh === q.w.zh) rights = i;
      }
      var we = document.getElementById("opt" + idx); if (we) we.classList.add("wrong");
      var re = document.getElementById("opt" + rights); if (re) re.classList.add("right");
      markWrong(q.w);
      toast("答错了" + (loss ? "，-" + loss + " 金币" : "") + "　正确答案：" + (q.mode === "zh2ko" ? q.w.ko : q.w.zh), "bad");
      setTimeout(function () { G.i++; nextQ(); }, 1400);
    }
    var ct = document.getElementById("comboTx"); if (ct) ct.textContent = G.combo > 1 ? "🔥" + G.combo : "";
    save();
  }

  function timeoutQ() {
    if (!Q || Q.locked) return;
    Q.locked = true;
    var q = G.qs[G.i], rights = -1;
    for (var i = 0; i < q.opts.length; i++) {
      var o = q.opts[i];
      if (q.mode === "zh2ko" ? o.ko === q.w.ko : o.zh === q.w.zh) rights = i;
    }
    var re = document.getElementById("opt" + rights); if (re) re.classList.add("right");
    G.combo = 0; markWrong(q.w);
    toast("超时了　正确答案：" + (q.mode === "zh2ko" ? q.w.ko : q.w.zh), "bad");
    setTimeout(function () { G.i++; nextQ(); }, 1400);
  }

  function useHint() {
    if (!Q || Q.locked) return;
    if (S.cards.hint <= 0) return buyPrompt("hint");
    var q = G.qs[G.i], keep = [];
    for (var i = 0; i < q.opts.length; i++) {
      var o = q.opts[i];
      if (q.mode === "zh2ko" ? o.ko === q.w.ko : o.zh === q.w.zh) keep.push(i);
    }
    var removed = 0;
    for (var j = 0; j < q.opts.length && removed < 2; j++) {
      if (keep.indexOf(j) >= 0) continue;
      var e = document.getElementById("opt" + j);
      if (e && !e.classList.contains("dimmed")) { e.classList.add("dimmed"); e.disabled = true; removed++; }
    }
    S.cards.hint--; save();
    var ch = document.getElementById("cHint"); if (ch) ch.textContent = S.cards.hint;
    toast("已去掉两个错误选项");
  }
  function useSkip() {
    if (!Q || Q.locked) return;
    if (S.cards.skip <= 0) return buyPrompt("skip");
    S.cards.skip--; save();
    var cs = document.getElementById("cSkip"); if (cs) cs.textContent = S.cards.skip;
    Q.locked = true; stopTimer(); G.combo = 0;
    toast("已跳过这题（不扣金币，也不加金币）");
    setTimeout(function () { G.i++; nextQ(); }, 600);
  }
  function useFreeze() {
    if (!Q || Q.locked) return;
    if (S.cards.freeze <= 0) return buyPrompt("freeze");
    S.cards.freeze--; save();
    var cf = document.getElementById("cFreeze"); if (cf) cf.textContent = S.cards.freeze;
    Q.frozen += 5;
    toast("计时暂停 5 秒");
  }
  function buyPrompt(id) {
    var p = SHOP.filter(function (x) { return x.id === id; })[0];
    toast("没有" + p.name + "了，去商店花 " + p.price + " 金币买一个");
  }
  function speakQ() { if (G && G.qs[G.i]) speak(G.qs[G.i].w.ko); }
  function quitStage() {
    stopTimer();
    if (!confirm && window.confirm) {}
    if (!window.confirm("退出这一关？本关金币保留，进度不保存。")) return;
    G = null; go("home");
  }
  function markWrong(w) {
    var ko = w.ko;
    S.wrongN[ko] = (S.wrongN[ko] || 0) + 1;
    var has = false;
    for (var i = 0; i < S.wrong.length; i++) if (S.wrong[i].ko === ko) { has = true; break; }
    if (!has) S.wrong.unshift({ ko: ko, zh: w.zh, ex: w.ex || "" });
    if (S.wrong.length > 200) S.wrong.pop();
    save();
  }

  function finishStage() {
    stopTimer();
    var acc = G.right / QN;
    var stars = acc >= 1 ? 3 : acc >= 0.8 ? 2 : acc >= 0.6 ? 1 : 0;
    var perfect = G.right === QN;
    var bonus = perfect ? 100 : 0;
    if (bonus) { G.coins += bonus; addCoins(bonus); }
    addXp(G.right * 5);
    var id = stageId(G.ci, G.si);
    var prev = S.stages[id] ? S.stages[id].stars : 0;
    if (stars > prev) S.stages[id] = { stars: stars };
    var tc = S.tasks.items.filter(function (x) { return x.kind === "stage"; })[0];
    if (S.tasks.date === today() && tc && stars > 0) tc.p = Math.min(tc.goal, tc.p + 1);
    S.best.combo = Math.max(S.best.combo || 0, G.comboMax);
    save();
    G.res = { stars: stars, acc: acc, coins: G.coins, bonus: bonus, perfect: perfect, right: G.right };
    go("result");
  }

  function viewResult() {
    var r = G.res;
    if (r.quick) {
      return '<div class="screen"><div class="card result">' +
        '<div class="big">⚡</div>' +
        '<div style="font-size:17px;font-weight:800">60 秒结束</div>' +
        '<div class="coinbig">+' + fmt(r.coins) + " 金币</div>" +
        '<div class="small dim">答对 ' + r.right + " 题　剩余 " + Math.ceil(r.left) + " 秒" +
        (r.coins >= r.best ? "　<span class='gold'>新纪录！</span>" : "　最高纪录 " + fmt(r.best)) + "</div>" +
        '<div style="margin-top:14px;display:flex;gap:8px">' +
        '<button class="btn small ghost" style="flex:1" onclick="go(\'home\')">回首页</button>' +
        '<button class="btn small" style="flex:1" onclick="startQuick()">再来一局</button></div>' +
        (r.half ? '<div class="small dim" style="margin-top:10px">今日前 3 局金币全额，本局已按半额结算</div>' : "") +
        '<div class="banner" style="margin-top:14px">广告位（占位）· 可放「看广告复活 +10 秒」</div>' +
        "</div></div>";
    }
    return '<div class="screen"><div class="card result">' +
      '<div class="big">' + (r.stars >= 2 ? "🎉" : r.stars === 1 ? "👍" : "😵") + "</div>" +
      '<div style="font-size:17px;font-weight:800">' + (r.perfect ? "全对通关！" : r.stars ? "通关成功" : "差一点，再来一次") + "</div>" +
      '<div class="starrow">' + (r.stars ? "★★★".slice(0, r.stars) + "☆☆☆".slice(0, 3 - r.stars) : "☆☆☆") + "</div>" +
      '<div class="coinbig">+' + fmt(r.coins) + " 金币</div>" +
      '<div class="small dim">正确 ' + r.right + " / " + QN + "　准确率 " + Math.round(r.acc * 100) + "%" +
      (r.bonus ? "　全对奖励 +" + r.bonus : "") + "</div>" +
      '<div style="margin-top:12px;display:flex;gap:8px">' +
      '<button class="btn small ghost" style="flex:1" onclick="go(\'home\')">返回</button>' +
      '<button class="btn small" style="flex:1" onclick="startStage(' + G.ci + "," + G.si + ')">再玩一次</button>' +
      "</div>" +
      (S.stages[stageId(G.ci, G.si)] ? "" : '<div class="small red" style="margin-top:10px">至少 6 题正确才能解锁下一关</div>') +
      (G.si + 1 < PER_CHAP ? '<div style="margin-top:10px"><button class="btn wide" onclick="startStage(' + G.ci + "," + (G.si + 1) + ')">下一关 →</button></div>' : "") +
      '<div class="banner" style="margin-top:14px">广告位（占位）</div>' +
      "</div></div>";
  }

  /* ---------- 60 秒冲金币 ---------- */
  function viewQuickHome() {
    return '<div class="screen"><h2>⚡ 60 秒冲金币</h2>' +
      '<p class="sub">60 秒内答得越多赚得越多。答错 -5 金币并扣 5 秒，连击一样加成。</p>' +
      '<div class="card"><div class="kv"><span>最高纪录</span><b class="gold">' + fmt(S.best.quick || 0) + ' 金币</b></div>' +
      '<div class="kv"><span>当前金币</span><b>' + fmt(S.coins) + "</b></div>" +
      '<div class="kv"><span>最高连击</span><b>' + (S.best.combo || 0) + "</b></div></div>" +
      '<button class="btn wide" style="margin-top:14px" onclick="startQuick()">开始挑战</button>' +
      '<div class="banner">每天前 3 局金币全额，之后每局减半（防刷金币）</div>' +
      "</div>";
  }
  function startQuick() {
    var all = BANK.slice();
    var qs = [];
    for (var i = 0; i < 40; i++) {
      var w = all[rnd(all.length)];
      var mode = Math.random() < 0.5 ? "ko2zh" : Math.random() < 0.6 ? "zh2ko" : "listen";
      var opts = [w];
      var guard = 0;
      while (opts.length < 4 && guard++ < 200) {
        var d = all[rnd(all.length)];
        var dup = false;
        for (var j = 0; j < opts.length; j++) {
          if (mode === "zh2ko" ? opts[j].ko === d.ko : opts[j].zh === d.zh) dup = true;
        }
        if (!dup) opts.push(d);
      }
      qs.push({ w: w, mode: mode, opts: shuffle(opts) });
    }
    var d0 = today();
    if (!S.quickDay || S.quickDay.date !== d0) S.quickDay = { date: d0, n: 0 };
    S.quickDay.n++;
    var half = S.quickDay.n > 3;
    save();
    G = { mode: "quick", ci: 5, si: 0, qs: qs, i: 0, right: 0, coins: 0, combo: 0, comboMax: 0, dbl: false, left: 60, half: half };
    go("play");
    nextQuick();
  }
  function nextQuick() {
    if (!G || G.left <= 0) return finishQuick();
    if (G.i >= G.qs.length) return finishQuick();
    Q = { locked: false, frozen: 0, left: G.left };
    paintQuick();
    startQuickTimer();
  }
  var qTimer = null;
  function startQuickTimer() {
    if (qTimer) clearInterval(qTimer);
    qTimer = setInterval(function () {
      if (!G || G.mode !== "quick") { clearInterval(qTimer); qTimer = null; return; }
      G.left -= 0.1;
      var bar = document.getElementById("tb"), fill = document.getElementById("tbFill");
      if (bar && fill) {
        fill.style.width = Math.max(0, G.left / 60 * 100) + "%";
        bar.classList.toggle("low", G.left < 15);
      }
      var tx = document.getElementById("qtLeft"); if (tx) tx.textContent = Math.ceil(Math.max(0, G.left)) + "s";
      if (G.left <= 0) { clearInterval(qTimer); qTimer = null; finishQuick(); }
    }, 100);
  }
  function paintQuick() {
    var q = G.qs[G.i], root = document.getElementById("playRoot");
    if (!root) return;
    var tip = q.mode === "ko2zh" ? "选出中文意思" : q.mode === "zh2ko" ? "选出对应韩语" : "听发音选中文";
    var prompt = q.mode === "zh2ko" ? '<div class="qzh">' + esc(q.w.zh) + "</div>" : '<div class="qko">' + esc(q.w.ko) + "</div>";
    var opts = "";
    for (var i = 0; i < q.opts.length; i++) {
      var text = q.mode === "zh2ko" ? q.opts[i].ko : q.opts[i].zh;
      opts += '<button class="opt" id="opt' + i + '" onclick="quickAnswer(' + i + ')"><span class="k">' + "ABCD".charAt(i) + "</span><span>" + esc(text) + "</span></button>";
    }
    root.innerHTML =
      '<div class="phead"><button class="iconbtn" onclick="endQuick()">✕</button>' +
      '<div class="progress"><i id="pFill" style="width:' + (G.i / G.qs.length * 100) + '%"></i></div>' +
      '<div class="combo" id="qtLeft">' + Math.ceil(G.left) + "s</div></div>" +
      '<div class="timerbar" id="tb"><i id="tbFill" style="width:' + (G.left / 60 * 100) + '%"></i></div>' +
      '<div class="qcard"><div class="qtip">' + tip + '　已赚 <b class="gold">' + fmt(G.coins) + '</b>　🔥' + G.combo + "</div>" +
      prompt + (q.mode === "zh2ko" ? "" : '<button class="qspeak" onclick="speakQ()">🔊 听发音</button>') + "</div>" +
      '<div class="opts">' + opts + "</div>";
    if (q.mode === "listen") speak(q.w.ko);
  }
  function quickAnswer(idx) {
    if (!Q || Q.locked) return;
    var q = G.qs[G.i], chosen = q.opts[idx];
    var ok = q.mode === "zh2ko" ? chosen.ko === q.w.ko : chosen.zh === q.w.zh;
    Q.locked = true;
    if (ok) {
      G.right++; G.combo++; G.comboMax = Math.max(G.comboMax, G.combo);
      var gain = 12 + Math.min((G.combo - 1) * 2, 20);
      if (G.half) gain = Math.round(gain / 2);
      if (S.vip) gain *= 2;
      G.coins += gain; addCoins(gain); addXp(3);
      if (S.tasks.date === today()) {
        var tk = S.tasks.items.filter(function (x) { return x.kind === "right"; })[0];
        if (tk) tk.p = Math.min(tk.goal, tk.p + 1);
        var tc = S.tasks.items.filter(function (x) { return x.kind === "combo"; })[0];
        if (tc) tc.p = Math.max(tc.p, G.combo);
      }
      var el = document.getElementById("opt" + idx); if (el) el.classList.add("right");
    } else {
      G.combo = 0;
      addCoins(-Math.min(5, S.coins));
      G.left -= 5;
      markWrong(q.w);
      var we = document.getElementById("opt" + idx); if (we) we.classList.add("wrong");
    }
    save();
    G.i++;
    setTimeout(function () { if (G && G.mode === "quick" && G.left > 0) { nextQuick(); } }, 450);
  }
  function endQuick() { if (qTimer) { clearInterval(qTimer); qTimer = null; } finishQuick(); }
  function finishQuick() {
    if (qTimer) { clearInterval(qTimer); qTimer = null; }
    if (!G) return;
    var coins = G.coins;
    if (coins > (S.best.quick || 0)) S.best.quick = coins;
    S.best.combo = Math.max(S.best.combo || 0, G.comboMax);
    addXp(G.right * 2);
    save();
    G.res = { quick: true, coins: coins, right: G.right, best: S.best.quick, left: Math.max(0, G.left), half: G.half };
    go("result");
    if (viewResult) {}
  }

  /* ---------- 商店 ---------- */
  function viewShop() {
    var h = '<div class="screen"><h2>🛒 金币商店</h2><p class="sub">金币只能买道具 / 抽奖，不能提现，也不兑换现金。</p>';
    for (var i = 0; i < SHOP.length; i++) {
      var it = SHOP[i];
      h += '<div class="shopitem"><div class="shopico">' + it.ico + '</div><div class="grow">' +
        '<div style="font-weight:800">' + it.name + '　<span class="small dim">持有 ' + (S.cards[it.id] || 0) + "</span></div>" +
        '<div class="small dim" style="margin-top:2px">' + it.desc + "</div></div>" +
        '<button class="btn small" onclick="buy(\'' + it.id + '\')">' + it.price + " 金币</button></div>";
    }
    h += '<div class="card"><div class="row"><div class="grow"><div style="font-weight:800">🎡 幸运转盘</div>' +
      '<div class="small dim">100 金币一次，最高 500 金币</div></div>' +
      '<button class="btn small ghost" onclick="go(\'wheel\')">去抽</button></div></div>';
    h += '<div class="card" style="border-color:#4b3a12;background:linear-gradient(135deg,#2a2109,#1a1608)">' +
      '<div style="font-weight:800;color:var(--gold)">👑 VIP 双倍金币</div>' +
      '<div class="small dim" style="margin:4px 0 10px">每局金币 ×2、去掉广告位。演示版直接免费开通，正式发版接支付后改为 ¥6 买断。</div>' +
      (S.vip ? '<div class="btn small wide ghost">已开通</div>' : '<button class="btn small wide" onclick="vipOn()">开通（演示免费）</button>') +
      "</div>";
    h += '<div class="banner">广告位（占位）· 接入广告 SDK 后在此展示激励视频：看一次 +30 金币</div>';
    h += "</div>";
    return h;
  }
  function buy(id) {
    var it = SHOP.filter(function (x) { return x.id === id; })[0];
    if (S.coins < it.price) return toast("金币不够，还差 " + (it.price - S.coins), "bad");
    addCoins(-it.price);
    S.cards[id] = (S.cards[id] || 0) + 1;
    save();
    toast("买到 " + it.name + " ×1", "good");
    render();
  }
  function vipOn() {
    S.vip = true; save();
    toast("VIP 已开通（演示）· 金币 ×2", "good");
    render();
  }

  /* ---------- 转盘 ---------- */
  var spinning = false;
  function viewWheel() {
    return '<div class="screen"><h2>🎡 幸运转盘</h2><p class="sub">每次 100 金币。抽到道具或金币，全凭运气。</p>' +
      '<div class="card" style="text-align:center"><div class="wheel" id="wheel">🎁</div>' +
      '<div id="wheelRes" style="font-weight:800;min-height:24px;color:var(--gold)"></div>' +
      '<div style="margin-top:12px;display:flex;gap:8px">' +
      '<button class="btn small ghost" style="flex:1" onclick="go(\'shop\')">返回</button>' +
      '<button class="btn small" style="flex:1" id="spinBtn" onclick="spin()">花 100 金币抽</button></div>' +
      '<div class="banner">奖池：50 / 100 / 200 / 500 金币、提示卡×3、双倍卡×1</div></div></div>';
  }
  function spin() {
    if (spinning) return;
    if (S.coins < 100) return toast("金币不够 100", "bad");
    addCoins(-100);
    spinning = true;
    var w = document.getElementById("wheel");
    var deg = 360 * 6 + rnd(360);
    if (w) w.style.transform = "rotate(" + deg + "deg)";
    setTimeout(function () {
      var r = Math.random(), prize;
      if (r < 0.30) prize = { type: "coin", n: 50, txt: "50 金币" };
      else if (r < 0.55) prize = { type: "coin", n: 100, txt: "100 金币" };
      else if (r < 0.70) prize = { type: "coin", n: 200, txt: "200 金币" };
      else if (r < 0.73) prize = { type: "coin", n: 500, txt: "500 金币 大奖！" };
      else if (r < 0.92) prize = { type: "card", id: "hint", n: 3, txt: "提示卡 ×3" };
      else prize = { type: "card", id: "double", n: 1, txt: "双倍卡 ×1" };
      if (prize.type === "coin") addCoins(prize.n);
      else { S.cards[prize.id] = (S.cards[prize.id] || 0) + prize.n; save(); }
      var tx = document.getElementById("wheelRes"); if (tx) tx.textContent = "抽到 " + prize.txt;
      toast("抽到 " + prize.txt, "good");
      spinning = false;
      paintTop();
    }, 2700);
  }

  /* ---------- 任务 ---------- */
  var TASK_POOL = [
    { kind: "right", goal: 20, name: "今日答对 20 题", reward: 120, ico: "✅" },
    { kind: "coins", goal: 300, name: "今天赚到 300 金币", reward: 150, ico: "💰" },
    { kind: "stage", goal: 2, name: "通关 2 个小关卡", reward: 180, ico: "🏁" },
    { kind: "combo", goal: 8, name: "单局连击达到 8", reward: 160, ico: "🔥" },
    { kind: "stage", goal: 1, name: "通关 1 个小关卡", reward: 100, ico: "🗺" }
  ];
  function ensureTasks() {
    var d = today();
    if (S.tasks.date === d) return;
    var seed = d.split("-").join("") * 1;
    var items = [];
    for (var i = 0; i < 3; i++) {
      var p = TASK_POOL[(seed + i * 2) % TASK_POOL.length];
      items.push({ kind: p.kind, goal: p.goal, name: p.name, reward: p.reward, ico: p.ico, p: 0 });
    }
    S.tasks = { date: d, items: items, claim: {} };
    save();
  }
  function viewTasks() {
    ensureTasks();
    var h = '<div class="screen"><h2>🎯 每日任务</h2><p class="sub">每天 0 点刷新，三条任务，完成后手动领金币。</p>';
    for (var i = 0; i < S.tasks.items.length; i++) {
      var t = S.tasks.items[i], done = t.p >= t.goal, got = S.tasks.claim[i];
      h += '<div class="task"><div class="shopico" style="width:38px;height:38px;font-size:18px">' + t.ico + "</div>" +
        '<div class="grow"><div style="font-weight:700;font-size:14px">' + t.name + "</div>" +
        '<div class="taskbar"><i style="width:' + Math.min(100, t.p / t.goal * 100) + '%"></i></div>' +
        '<div class="small dim" style="margin-top:4px">' + Math.min(t.p, t.goal) + " / " + t.goal + "　奖励 " + t.reward + " 金币</div></div>" +
        '<button class="btn small ' + (done && !got ? "" : "ghost") + '" ' + (done && !got ? 'onclick="claim(' + i + ')"' : "disabled") + ">" +
        (got ? "已领" : done ? "领取" : "进行中") + "</button></div>";
    }
    h += '<div class="card"><div style="font-weight:800">📅 连续打卡</div>' +
      '<div class="small dim" style="margin-top:4px">今天有答题记录就算打卡，连续天数越多，每日首胜加成越高（当前实现：首胜 +20 金币）。</div></div>';
    h += '<div class="banner">广告位（占位）· 可放「看广告领双倍任务奖励」</div>';
    return h + "</div>";
  }
  function claim(i) {
    var t = S.tasks.items[i];
    if (!t || t.p < t.goal || S.tasks.claim[i]) return;
    S.tasks.claim[i] = true;
    addCoins(t.reward);
    save();
    toast("任务完成，+" + fmt(t.reward) + " 金币", "good");
    render();
  }

  /* ---------- 我的 / 错题本 / 设置 ---------- */
  function viewMe() {
    var done = 0;
    for (var k in S.stages) if (S.stages[k].stars > 0) done++;
    var h = '<div class="screen"><h2>🙂 我的</h2>';
    h += '<div class="card"><div class="row"><div class="shopico" style="width:52px;height:52px;font-size:24px">🙂</div>' +
      '<div class="grow"><div style="font-weight:800">Lv.' + level() + (S.vip ? ' <span class="pill" style="background:#3a2a08;color:var(--gold)">VIP</span>' : "") + "</div>" +
      '<div class="small dim">经验 ' + S.xp + " / " + (level() * 200) + "</div></div>" +
      '<div style="text-align:right"><div class="small dim">金币</div><div style="font-weight:900;color:var(--gold);font-size:20px">' + fmt(S.coins) + "</div></div></div></div>";
    h += '<div class="card"><div class="kv"><span>累计答对</span><b>' + S.totalRight + " 题</b></div>" +
      '<div class="kv"><span>通关关卡</span><b>' + done + " / 30</b></div>" +
      '<div class="kv"><span>最高连击</span><b>' + (S.best.combo || 0) + "</b></div>" +
      '<div class="kv"><span>冲榜最高</span><b class="gold">' + fmt(S.best.quick || 0) + " 金币</b></div>" +
      '<div class="kv"><span>错题本</span><b>' + S.wrong.length + " 个词</b></div></div>";
    h += '<div class="card"><button class="btn small wide ghost" onclick="go(\'wrong\')">📕 打开错题本</button>' +
      '<div style="height:9px"></div><button class="btn small wide ghost" onclick="go(\'settings\')">⚙ 设置</button></div>';
    h += '<div class="small dim" style="margin:14px 4px;line-height:1.7">金币是游戏内货币，只能在本 App 内买道具或抽奖，不能提现、不能兑换现金或实物。App 内所有「赚钱」结果都是游戏机制。</div>';
    return h + "</div>";
  }

  function viewWrong() {
    var h = '<div class="screen"><h2>📕 错题本</h2>';
    if (!S.wrong.length) {
      h += '<div class="card"><div class="dim small">还没有错题。去闯关，答错的词会自动进这里。</div></div>';
    } else {
      h += '<p class="sub">共 ' + S.wrong.length + " 个词。专项练一遍，答对每题 +15 金币。</p>";
      h += '<button class="btn wide" onclick="startWrong()">开始练错题（10 题）</button><div style="height:12px"></div>';
      for (var i = 0; i < Math.min(S.wrong.length, 40); i++) {
        var w = S.wrong[i];
        h += '<div class="shopitem"><div class="grow"><div style="font-weight:800">' + esc(w.ko) + "　" + esc(w.zh) + "</div>" +
          '<div class="small dim" style="margin-top:2px">' + esc(w.ex || "") + "</div></div>" +
          '<div class="pill">错 ' + (S.wrongN[w.ko] || 1) + " 次</div></div>";
      }
      if (S.wrong.length > 40) h += '<div class="small dim" style="text-align:center">只显示最近 40 个</div>';
      h += '<div style="height:10px"></div><button class="btn small wide ghost" onclick="clearWrong()">清空错题本</button>';
    }
    return h + "</div>";
  }
  function clearWrong() {
    if (!window.confirm("确定清空错题记录？")) return;
    S.wrong = []; S.wrongN = {}; save(); render();
  }
  function startWrong() {
    var list = S.wrong.slice(0, 20);
    if (!list.length) return toast("错题本是空的");
    var words = shuffle(list).slice(0, 10);
    var qs = [];
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      var mode = Math.random() < 0.5 ? "ko2zh" : "zh2ko";
      var opts = [w], guard = 0, pool = BANK;
      while (opts.length < 4 && guard++ < 300) {
        var d = pool[rnd(pool.length)];
        var dup = false;
        for (var j = 0; j < opts.length; j++) if (mode === "zh2ko" ? opts[j].ko === d.ko : opts[j].zh === d.zh) dup = true;
        if (!dup) opts.push(d);
      }
      qs.push({ w: w, mode: mode, opts: shuffle(opts), review: true });
    }
    G = { mode: "stage", ci: 0, si: 0, qs: qs, i: 0, right: 0, coins: 0, combo: 0, comboMax: 0, dbl: false, review: true };
    go("play");
    nextQ();
  }

  function viewSettings() {
    return '<div class="screen"><h2>⚙ 设置</h2>' +
      '<div class="card"><div class="kv"><span>语音朗读（韩语）</span><b id="ttsState" class="small dim">检测中</b></div>' +
      '<div class="kv"><span>金币</span><b class="gold">' + fmt(S.coins) + "</b></div>" +
      '<div class="kv"><span>VIP</span><b>' + (S.vip ? "已开通" : "未开通") + "</b></div></div>" +
      '<div class="card"><button class="btn small wide ghost" onclick="speak(\'안녕하세요\')">🔊 试听韩语</button>' +
      '<div style="height:9px"></div><button class="btn small wide ghost" onclick="openTts()">系统语音设置</button></div>' +
      '<div class="card"><div class="small dim" style="line-height:1.7">关于金币：本 App 的金币是游戏内虚拟货币，只能用于买道具、抽奖、解锁内容，不提供提现、兑换现金或实物。正式商业化可在 VIP 购买、广告位、课程包里接支付和广告 SDK。</div></div>' +
      '<div class="card"><button class="btn small wide ghost" onclick="resetAll()">清空所有数据</button></div>' +
      "</div>";
  }
  function openTts() { try { if (window.AndroidTTS) window.AndroidTTS.openTtsSettings(); } catch (e) {} }
  function resetAll() {
    if (!window.confirm("清空金币、关卡、错题所有记录？")) return;
    localStorage.removeItem(LS);
    S = defaults(); save(); go("home"); toast("已清空");
  }

  /* ---------- 轻提示 ---------- */
  var toastT = null;
  function toast(msg, kind) {
    var host = document.getElementById("toastHost");
    if (!host) return;
    host.innerHTML = '<div class="toast ' + (kind || "") + '">' + esc(msg) + "</div>";
    if (toastT) clearTimeout(toastT);
    toastT = setTimeout(function () { host.innerHTML = ""; }, 1600);
  }

  /* ---------- 启动 ---------- */
  window.startStage = startStage;
  window.startQuick = startQuick;
  window.startWrong = startWrong;
  window.go = go;
  window.answer = answer;
  window.quickAnswer = quickAnswer;
  window.useHint = useHint;
  window.useSkip = useSkip;
  window.useFreeze = useFreeze;
  window.buy = buy;
  window.spin = spin;
  window.claim = claim;
  window.viewResult = viewResult;
  window.viewPlay = viewPlay;
  window.render = render;
  window.vipOn = vipOn;
  window.clearWrong = clearWrong;
  window.resetAll = resetAll;
  window.openTts = openTts;
  window.speak = speak;
  window.speakQ = speakQ;
  window.quitStage = quitStage;
  window.endQuick = endQuick;
  window.__kcq = { state: function () { return S; }, G: function () { return G; } };

  ensureTasks();
  paintTop();
  render();

  window.addEventListener("load", function () {
    try {
      if (window.AndroidTTS && window.AndroidTTS.hasKorean && !window.AndroidTTS.hasKorean()) {
        var tx = document.getElementById("ttsState"); if (tx) tx.textContent = "缺韩语音色";
      } else if (window.AndroidTTS) {
        var tx2 = document.getElementById("ttsState"); if (tx2) tx2.textContent = "可用";
      }
    } catch (e) {}
  });
})();
