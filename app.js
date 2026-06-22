// 演讲版 · 交互逻辑 (含画笔批注)
(() => {
  const TOTAL = window.SLIDE_META.length;
  const IMG = (n) => `./images/ppt/slide-${String(n).padStart(2, "0")}.jpg`;
  const $ = (s) => document.querySelector(s);

  const state = {
    cur: 1,
    autoplay: false,
    autoplayTimer: null,
    autoInterval: 5000,
    penMode: false,
    penColor: "#e74c3c",
    penWidth: 4,
  };

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function go(d) {
    const n = clamp(state.cur + d, 1, TOTAL);
    if (n === state.cur) return;
    state.cur = n;
    sync();
    clearInk();
    history.replaceState(null, "", `#/${n}`);
  }
  function goto(n) {
    state.cur = clamp(n, 1, TOTAL);
    sync();
    clearInk();
    history.replaceState(null, "", `#/${state.cur}`);
  }
  function sync() {
    const m = window.SLIDE_META[state.cur - 1];
    const img = $("#presenter-img");
    img.src = IMG(state.cur);
    img.alt = m.title;
    $("#presenter-title").textContent = m.title;
    $("#presenter-cur").textContent = state.cur;
    $("#presenter-total").textContent = TOTAL;
    $("#p-cur").textContent = state.cur;
    $("#p-total").textContent = TOTAL;
    $("#presenter-bar").style.width = `${(state.cur / TOTAL) * 100}%`;
    // 第 10 页(文体秩序)显示配套资源按钮
    const tiBtn = $("#p-ti-zhi");
    if (tiBtn) tiBtn.hidden = (state.cur !== 10);
  }

  // ===== 演讲自动播放 =====
  function startAutoplay() {
    if (state.autoplay) return;
    state.autoplay = true;
    $("#p-autoplay").textContent = "⏸";
    showToast("自动播放 (每 5 秒)");
    state.autoplayTimer = setInterval(() => {
      if (state.cur >= TOTAL) { stopAutoplay(); showToast("已到末页"); return; }
      go(1);
    }, state.autoInterval);
  }
  function stopAutoplay() {
    if (!state.autoplay) return;
    state.autoplay = false;
    clearInterval(state.autoplayTimer);
    state.autoplayTimer = null;
    $("#p-autoplay").textContent = "▶";
  }
  function toggleAutoplay() { state.autoplay ? stopAutoplay() : startAutoplay(); }

  // ===== 全屏 =====
  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => showToast("浏览器拒绝全屏"));
    } else {
      document.exitFullscreen?.();
    }
  }

  // ===== 工具栏自动隐藏(只在全屏时) =====
  function bindToolbarAutoHide() {
    const p = $("#presenter");
    let t = null;
    const show = () => {
      p.classList.remove("hide-toolbar");
      clearTimeout(t);
      t = setTimeout(() => {
        if (document.fullscreenElement) p.classList.add("hide-toolbar");
      }, 2400);
    };
    p.addEventListener("mousemove", show);
    p.addEventListener("touchstart", show, { passive: true });
    p.addEventListener("click", show);
    show();
  }

  // ===== 翻页手势 =====
  function bindSwipe() {
    const p = $("#presenter-stage");
    let sx = 0, dx = 0, t = 0;
    p.addEventListener("touchstart", (e) => {
      sx = e.touches[0].clientX; dx = 0; t = Date.now();
    }, { passive: true });
    p.addEventListener("touchmove", (e) => { dx = e.touches[0].clientX - sx; }, { passive: true });
    p.addEventListener("touchend", () => {
      if (Date.now() - t < 500 && Math.abs(dx) > 60 && !state.penMode) {
        go(dx < 0 ? 1 : -1);
      }
    });
  }

  // ===== 画笔批注 =====
  let inkCtx, inkCanvas;
  let drawing = false;
  let curStroke = null;
  // 每页独立的历史: { [page]: [stroke, stroke, ...] }
  const inkHistory = {};
  let redoStack = [];

  function getInk() { return inkHistory[state.cur] || (inkHistory[state.cur] = []); }

  function resizeCanvas() {
    if (!inkCanvas) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = inkCanvas.getBoundingClientRect();
    if (inkCanvas.width !== rect.width * dpr || inkCanvas.height !== rect.height * dpr) {
      inkCanvas.width = rect.width * dpr;
      inkCanvas.height = rect.height * dpr;
      inkCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      redrawInk();
    }
  }

  function pointFromEvent(e) {
    const rect = inkCanvas.getBoundingClientRect();
    const t = e.touches ? e.touches[0] : e;
    return { x: t.clientX - rect.left, y: t.clientY - rect.top };
  }

  function redrawInk() {
    if (!inkCtx) return;
    const rect = inkCanvas.getBoundingClientRect();
    inkCtx.clearRect(0, 0, rect.width, rect.height);
    const strokes = inkHistory[state.cur] || [];
    for (const s of strokes) {
      inkCtx.strokeStyle = s.color;
      inkCtx.lineWidth = s.width;
      inkCtx.lineCap = "round";
      inkCtx.lineJoin = "round";
      inkCtx.beginPath();
      for (let i = 0; i < s.points.length; i++) {
        const p = s.points[i];
        if (i === 0) inkCtx.moveTo(p.x, p.y);
        else inkCtx.lineTo(p.x, p.y);
      }
      inkCtx.stroke();
    }
  }

  function clearInk() {
    delete inkHistory[state.cur];
    redoStack = [];
    if (inkCtx) {
      const rect = inkCanvas.getBoundingClientRect();
      inkCtx.clearRect(0, 0, rect.width, rect.height);
    }
  }

  function undoInk() {
    const arr = inkHistory[state.cur];
    if (!arr || !arr.length) { showToast("没有可撤销的笔迹"); return; }
    const s = arr.pop();
    redoStack.push(s);
    redrawInk();
  }

  function togglePen() {
    state.penMode = !state.penMode;
    $("#presenter").classList.toggle("pen-mode", state.penMode);
    $("#p-pen").classList.toggle("active", state.penMode);
    showToast(state.penMode ? "批注模式 · 拖动鼠标在幻灯片上书写" : "退出批注");
  }

  function bindPen() {
    inkCanvas = $("#ink-canvas");
    inkCtx = inkCanvas.getContext("2d");
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    // 鼠标
    inkCanvas.addEventListener("mousedown", (e) => {
      if (!state.penMode) return;
      e.preventDefault();
      drawing = true;
      const p = pointFromEvent(e);
      curStroke = { color: state.penColor, width: state.penWidth, points: [p] };
      getInk().push(curStroke);
      redoStack = [];
      redrawInk();
    });
    inkCanvas.addEventListener("mousemove", (e) => {
      if (!drawing || !state.penMode) return;
      const p = pointFromEvent(e);
      const last = curStroke.points[curStroke.points.length - 1];
      // 节流:距离太近就跳过
      if (Math.hypot(p.x - last.x, p.y - last.y) < 1) return;
      curStroke.points.push(p);
      redrawInk();
    });
    const stopDraw = () => { drawing = false; curStroke = null; };
    inkCanvas.addEventListener("mouseup", stopDraw);
    inkCanvas.addEventListener("mouseleave", stopDraw);

    // 触摸
    inkCanvas.addEventListener("touchstart", (e) => {
      if (!state.penMode) return;
      e.preventDefault();
      drawing = true;
      const p = pointFromEvent(e);
      curStroke = { color: state.penColor, width: state.penWidth, points: [p] };
      getInk().push(curStroke);
      redoStack = [];
      redrawInk();
    }, { passive: false });
    inkCanvas.addEventListener("touchmove", (e) => {
      if (!drawing || !state.penMode) return;
      e.preventDefault();
      const p = pointFromEvent(e);
      const last = curStroke.points[curStroke.points.length - 1];
      if (Math.hypot(p.x - last.x, p.y - last.y) < 1) return;
      curStroke.points.push(p);
      redrawInk();
    }, { passive: false });
    const stopTouch = () => { drawing = false; curStroke = null; };
    inkCanvas.addEventListener("touchend", stopTouch);
    inkCanvas.addEventListener("touchcancel", stopTouch);
  }

  // ===== 键盘 =====
  function bindKeys() {
    window.addEventListener("keydown", (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      switch (e.key) {
        case "ArrowRight": case "PageDown": case " ":
          e.preventDefault(); go(1); break;
        case "ArrowLeft": case "PageUp":
          e.preventDefault(); go(-1); break;
        case "Home": e.preventDefault(); goto(1); break;
        case "End":  e.preventDefault(); goto(TOTAL); break;
        case "Escape":
          e.preventDefault();
          if (state.penMode) togglePen();
          else { location.href = "./index.html"; }
          break;
        case "f": case "F": e.preventDefault(); toggleFullscreen(); break;
        case "a": case "A": e.preventDefault(); toggleAutoplay(); break;
        case "b": case "B": e.preventDefault(); togglePen(); break;
        case "c": case "C": e.preventDefault(); clearInk(); showToast("已清除本页批注"); break;
        case "w": case "W": e.preventDefault(); location.href = "./ti-zhi-zhi-xu/visualize.html"; break;
        case "z": case "Z":
          if (state.penMode) { e.preventDefault(); undoInk(); }
          break;
      }
    });
  }

  // ===== 数字键跳转 =====
  function bindNumericJump() {
    let buf = ""; let t = null;
    window.addEventListener("keydown", (e) => {
      if (!/^[0-9]$/.test(e.key)) return;
      buf += e.key;
      clearTimeout(t);
      t = setTimeout(() => {
        const n = parseInt(buf, 10);
        if (n >= 1 && n <= TOTAL) { goto(n); showToast(`跳转 → ${n}`); }
        buf = "";
      }, 350);
    });
  }

  // ===== 画笔工具栏 =====
  function bindPenUI() {
    $$(".pen-color").forEach((el) => {
      el.addEventListener("click", () => {
        $$(".pen-color").forEach((x) => x.classList.remove("active"));
        el.classList.add("active");
        state.penColor = el.dataset.color;
        const w = parseInt(el.dataset.width, 10);
        if (w) state.penWidth = w;
      });
    });
    $$(".pen-btn[data-width]").forEach((el) => {
      el.addEventListener("click", () => { state.penWidth = parseInt(el.dataset.width, 10); showToast(`笔触宽度 → ${state.penWidth}px`); });
    });
    $("#pen-undo").addEventListener("click", undoInk);
    $("#pen-clear").addEventListener("click", () => { clearInk(); showToast("已清空本页批注"); });
  }
  const $$ = (s) => Array.from(document.querySelectorAll(s));

  // ===== Toast =====
  let toastT = null;
  function showToast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.hidden = false;
    t.style.animation = "none";
    void t.offsetWidth;
    t.style.animation = "";
    clearTimeout(toastT);
    toastT = setTimeout(() => (t.hidden = true), 1800);
  }

  // ===== 启动 =====
  function init() {
    $("#p-first").addEventListener("click", () => goto(1));
    $("#p-last").addEventListener("click", () => goto(TOTAL));
    $("#p-prev").addEventListener("click", () => go(-1));
    $("#p-next").addEventListener("click", () => go(1));
    $("#p-pen").addEventListener("click", togglePen);
    $("#p-clear").addEventListener("click", () => { clearInk(); showToast("已清除本页批注"); });
    $("#p-ti-zhi").addEventListener("click", () => { location.href = "./ti-zhi-zhi-xu/visualize.html"; });
    $("#p-autoplay").addEventListener("click", toggleAutoplay);
    $("#p-fs").addEventListener("click", toggleFullscreen);
    $("#p-exit").addEventListener("click", () => location.href = "./index.html");
    $("#prev-btn").addEventListener("click", () => go(-1));
    $("#next-btn").addEventListener("click", () => go(1));
    $("#presenter-img").addEventListener("click", () => {
      if (!state.penMode) toggleFullscreen();
    });

    bindKeys();
    bindNumericJump();
    bindToolbarAutoHide();
    bindSwipe();
    bindPen();
    bindPenUI();

    const m = location.hash.match(/^#\/(\d+)/);
    if (m) state.cur = clamp(parseInt(m[1], 10), 1, TOTAL);
    sync();

    // 监听 hash 变化(浏览器前进后退)
    window.addEventListener("hashchange", () => {
      const mm = location.hash.match(/^#\/(\d+)/);
      if (!mm) return;
      const n = clamp(parseInt(mm[1], 10), 1, TOTAL);
      if (n === state.cur) return;
      state.cur = n;
      sync();
      clearInk();
    });

    document.addEventListener("fullscreenchange", () => {
      $("#p-fs").textContent = document.fullscreenElement ? "⛶" : "⛶";
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
