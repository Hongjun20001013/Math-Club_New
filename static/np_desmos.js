(function () {
  "use strict";

  var config = window.__NP_DESMOS__ || {};
  var panel = document.getElementById("np-desmos-panel");
  if (!panel) return;

  var calcEl = document.getElementById("np-desmos-calculator");
  var statusEl = panel.querySelector("[data-np-desmos-status]");
  var toggles = Array.prototype.slice.call(
    document.querySelectorAll("[data-np-desmos-toggle], [data-cm-desmos-toggle]")
  );
  var closeBtn = panel.querySelector("[data-np-desmos-close]");
  var resetBtn = panel.querySelector("[data-np-desmos-reset]");
  var handle = document.getElementById("np-desmos-drag-handle");
  var desmosApiKey = config.apiKey || "";
  var desmosApiVersion = config.apiVersion || "v1.13";
  var calculator = null;
  var desmosLoadPromise = null;
  var lesson = panel.classList.contains("ncalc") && window.NpLessonCalculator
    ? window.NpLessonCalculator(panel, showDesmos, function () { setOpen(false); }) : null;
  var LAYOUT_KEY = (config.layoutKey || "np-desmos-panel-layout") + (lesson ? "-desmos-v2" : "");
  var previousFocus = null;

  function isTypingTarget(el) {
    if (!el) return false;
    var tag = (el.tagName || "").toUpperCase();
    if (tag === "TEXTAREA" || tag === "SELECT" || tag === "MATH-FIELD" || tag === "OPTION") return true;
    if (tag === "INPUT") {
      var type = String(el.type || "text").toLowerCase();
      if (type === "button" || type === "submit" || type === "checkbox" || type === "radio" || type === "file" || type === "reset" || type === "image") {
        return false;
      }
      return true;
    }
    if (el.isContentEditable) return true;
    if (el.closest && el.closest("#np-board-panel, math-field, [contenteditable='true'], .np-board-text, .dcg-mq-textarea, .dcg-mq-math-mode")) {
      return true;
    }
    return false;
  }

  function decorateToggles() {
    toggles.forEach(function (btn) {
      btn.setAttribute("title","Desmos graphing calculator (Shift+D)");
      btn.setAttribute("aria-keyshortcuts", "Shift+D");
      if (btn.classList.contains("np-cm-desmos-quick")) return;
      if (btn.querySelector(".np-tool-kbd")) return;
      var kbd = document.createElement("span");
      kbd.className = "np-tool-kbd";
      kbd.textContent = "⇧D";
      btn.appendChild(kbd);
    });
  }

  function setStatus(message) {
    if (statusEl) {
      statusEl.hidden = false;
      statusEl.textContent = message;
    }
  }

  function setOpen(open) {
    if (lesson && open && !isOpen()) previousFocus = document.activeElement;
    panel.classList.toggle("is-open", open);
    toggles.forEach(function (btn) {
      btn.classList.toggle("is-active", open);
      btn.setAttribute("aria-pressed", open ? "true" : "false");
    });
    if (open) {
      panel.setAttribute("aria-hidden", "false");
      initPanelControls();
      if (lesson) {
        applyLayout({left:panel.offsetLeft, top:panel.offsetTop, width:panel.offsetWidth, height:panel.offsetHeight});
      }
      window.setTimeout(resizeCalculator, 80);
    } else if (lesson && panel.contains(document.activeElement)) {
      if (previousFocus && previousFocus.isConnected) previousFocus.focus({preventScroll:true});
      if (panel.contains(document.activeElement)) document.activeElement.blur();
    }
    if (!open) panel.setAttribute("aria-hidden", "true");
  }

  function isOpen() {
    return panel.classList.contains("is-open");
  }

  function isProjectorMode() {
    return !!document.querySelector(".np-cm-viewer.is-focus-mode");
  }

  function defaultLayout() {
    var projector = isProjectorMode();
    var width = projector
      ? Math.min(780, Math.max(520, Math.round(window.innerWidth * 0.42)))
      : Math.min(680, Math.max(420, window.innerWidth - 48));
    var height = projector
      ? Math.min(820, Math.max(520, window.innerHeight - 88))
      : Math.min(760, Math.max(420, window.innerHeight - 96));
    if (lesson) {
      width = Math.min(820,Math.max(594,Math.round(window.innerWidth*.485)),window.innerWidth-20);
      height = Math.min(810,Math.max(506,window.innerHeight-125),window.innerHeight-32);
    }
    return {
      left: Math.max(16, window.innerWidth - width - 24),
      top: projector ? 58 : Math.max(16, Math.min(72, window.innerHeight - height - 16)),
      width: width,
      height: height
    };
  }

  function clampLayout(layout) {
    if (lesson) {
      var maxW=window.innerWidth-16, maxH=window.innerHeight-16;
      var w=Math.min(maxW,Math.max(342,layout.width||450));
      var h=Math.min(maxH,Math.max(450,layout.height||686));
      return {
        width:w,height:h,
        left:Math.max(8,Math.min(layout.left||8,window.innerWidth-w-8)),
        top:Math.max(8,Math.min(layout.top||8,window.innerHeight-h-8))
      };
    }
    var minW = 360;
    var minH = 360;
    var width = Math.min(Math.max(layout.width || minW, minW), Math.max(minW, window.innerWidth - 24));
    var height = Math.min(Math.max(layout.height || minH, minH), Math.max(minH, window.innerHeight - 24));
    var left = Math.min(Math.max(layout.left || 12, 12), Math.max(12, window.innerWidth - width - 12));
    var top = Math.min(Math.max(layout.top || 12, 12), Math.max(12, window.innerHeight - height - 12));
    return { left: left, top: top, width: width, height: height };
  }

  function applyLayout(layout) {
    var next = clampLayout(layout || defaultLayout());
    panel.style.left = next.left + "px";
    panel.style.top = next.top + "px";
    panel.style.width = next.width + "px";
    panel.style.height = next.height + "px";
  }

  function saveLayout() {
    if(lesson&&lesson.mode()==="lines")return;
    try {
      localStorage.setItem(
        LAYOUT_KEY,
        JSON.stringify({
          left: panel.offsetLeft,
          top: panel.offsetTop,
          width: panel.offsetWidth,
          height: panel.offsetHeight
        })
      );
    } catch (e) {}
  }

  function restoreLayout() {
    var layout = null;
    if (isProjectorMode()) {
      applyLayout(defaultLayout());
      return;
    }
    try {
      layout = JSON.parse(localStorage.getItem(LAYOUT_KEY) || "null");
    } catch (e) {
      layout = null;
    }
    applyLayout(layout || defaultLayout());
  }

  function resizeCalculator() {
    if (calculator && calculator.resize && !calcEl.parentNode.hidden) calculator.resize();
  }

  function initPanelControls() {
    if (!handle || panel.dataset.controlsReady === "1") return;
    panel.dataset.controlsReady = "1";
    restoreLayout();

    var dragging = null;
    handle.addEventListener("pointerdown", function (event) {
      if (event.target.closest("button")) return;
      event.preventDefault();
      var rect = panel.getBoundingClientRect();
      dragging = {
        pointerId: event.pointerId,
        dx: event.clientX - rect.left,
        dy: event.clientY - rect.top
      };
      panel.classList.add("is-dragging");
      handle.setPointerCapture(event.pointerId);
    });

    handle.addEventListener("pointermove", function (event) {
      if (!dragging || dragging.pointerId !== event.pointerId) return;
      var layout = clampLayout({
        left: event.clientX - dragging.dx,
        top: event.clientY - dragging.dy,
        width: panel.offsetWidth,
        height: panel.offsetHeight
      });
      panel.style.left = layout.left + "px";
      panel.style.top = layout.top + "px";
    });

    function stopDrag(event) {
      if (!dragging || dragging.pointerId !== event.pointerId) return;
      dragging = null;
      panel.classList.remove("is-dragging");
      saveLayout();
      resizeCalculator();
    }

    handle.addEventListener("pointerup", stopDrag);
    handle.addEventListener("pointercancel", stopDrag);

    if (window.ResizeObserver) {
      var ro = new ResizeObserver(function () {
        if (!isOpen()) return;
        saveLayout();
        resizeCalculator();
      });
      ro.observe(panel);
    }

    window.addEventListener("resize", function () {
      if (!isOpen()) return;
      applyLayout({
        left: panel.offsetLeft,
        top: panel.offsetTop,
        width: panel.offsetWidth,
        height: panel.offsetHeight
      });
      resizeCalculator();
    });
  }

  function ensureDesmosLoaded() {
    if (window.Desmos) return Promise.resolve(true);
    if (!desmosApiKey) return Promise.resolve(false);
    if (desmosLoadPromise) return desmosLoadPromise;

    desmosLoadPromise = new Promise(function (resolve) {
      var script = document.createElement("script");
      script.src =
        "https://www.desmos.com/api/" +
        desmosApiVersion +
        "/calculator.js?apiKey=" +
        encodeURIComponent(desmosApiKey);
      script.async = true;
      script.onload = function () { resolve(true); };
      script.onerror = function () { resolve(false); };
      document.head.appendChild(script);
      window.setTimeout(function () { resolve(!!window.Desmos); }, 14000);
    });

    return desmosLoadPromise;
  }

  async function initCalculator() {
    if (calculator) return true;
    setStatus("Loading Desmos...");
    if (!desmosApiKey && !window.Desmos) {
      setStatus(lesson ? "Desmos is not configured for this class. Open the official calculator below." : "Desmos API key is not configured on the server.");
      return false;
    }
    var ok = await ensureDesmosLoaded();
    if (!ok || !window.Desmos) {
      desmosLoadPromise=null;
      setStatus("Desmos failed to load. Check your network connection.");
      return false;
    }
    if (calculator) return true;
    if (statusEl) statusEl.hidden = true;
    calculator = Desmos.GraphingCalculator(calcEl, {
      keypad: true,
      expressions: true,
      settingsMenu: true,
      zoomButtons: true,
      expressionsCollapsed: false,
      border: false,
      lockViewport: false,
      // Table regression UI requires API v1.10+ (customRegressions) and v1.11+ (regressionTemplates menu).
      customRegressions: true,
      regressionTemplates: true,
      links: true
    });
    resizeCalculator();
    return true;
  }

  async function showDesmos() {
    try {
      if (!calculator) await initCalculator();
      else resizeCalculator();
      return calculator;
    } catch (err) {
      setStatus("Desmos could not start. Select Desmos to retry.");
    }
  }

  function openDesmos(pair){
    if(lesson&&window.NpBoard?.isOpen())window.NpBoard.close();
    const fromLab=lesson?.mode()==="lines";
    setOpen(true);
    if(lesson){
      lesson.select("desmos",pair);
      if(fromLab)restoreLayout();
    }else showDesmos();
  }
  function toggle() {
    if (isOpen() && lesson?.mode()!=="lines")setOpen(false);
    else openDesmos();
  }

  function resetPanel() {
    try {
      localStorage.removeItem(LAYOUT_KEY);
    } catch (e) {}
    applyLayout(defaultLayout());
    window.setTimeout(resizeCalculator, 80);
  }

  toggles.forEach(function (btn) {
    btn.addEventListener("click", toggle);
  });
  decorateToggles();
  if (closeBtn) closeBtn.addEventListener("click", function () { setOpen(false); });
  if (resetBtn) resetBtn.addEventListener("click", resetPanel);

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && isOpen()) {
      setOpen(false);
      return;
    }
    if (isTypingTarget(e.target)) return;
    if (document.documentElement.classList.contains("np-board-is-open") && !(e.shiftKey && e.code === "KeyD")) return;
    if (config.enableShortcut === false) return;
    if (e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey && e.code === "KeyD") {
      e.preventDefault();
      toggle();
    }
  });

  ["fullscreenchange", "webkitfullscreenchange", "MSFullscreenChange"].forEach(function (eventName) {
    document.addEventListener(eventName, function () {
      if (!isOpen()) return;
      applyLayout(defaultLayout());
      window.setTimeout(resizeCalculator, 80);
    });
  });

  window.NpDesmos = {toggle:toggle,open:openDesmos,close:function(){setOpen(false);},reset:resetPanel,isOpen:isOpen};
  if (lesson) {
    window.NpDesmos.openLines=function(a,b,c,d){
      if(window.NpBoard?.isOpen())window.NpBoard.close();
      setOpen(true);
      lesson.lines(a,b,c,d);
      const width=Math.min(455,innerWidth-20),height=Math.min(678,innerHeight-28);
      applyLayout({width,height,left:innerWidth-width-22,top:Math.max(12,(innerHeight-height)/2)});
    };
    window.NpDesmos.openDesmos=openDesmos;
    window.NpDesmos.isGraphing=function(){return isOpen()&&lesson.mode()==="desmos";};
  }
  window.toggleCalc = toggle;
})();
