(function () {
  "use strict";

  var root = document.querySelector("[data-cm-viewer]");
  if (!root) return;

  var slides = [];
  var slidesEl = document.getElementById("cm-slides-json");
  if (slidesEl) {
    try {
      slides = JSON.parse(slidesEl.textContent || "[]");
    } catch (e) {
      slides = [];
    }
  }
  if (!slides.length) return;

  var lessonSlug = root.getAttribute("data-lesson-slug") || "lesson";
  var storageKey = "np-cm-progress-" + lessonSlug;
  var studyKey = "np-cm-study-" + lessonSlug;
  var syncEnabled = root.getAttribute("data-cm-sync") === "1";
  var progressApi = root.getAttribute("data-cm-progress-api") || "";
  var classroomActiveApi = root.getAttribute("data-cm-classroom-active-api") || "";
  var classroomResponseApi = root.getAttribute("data-cm-classroom-response-api") || "";
  var classroomSummaryApi = root.getAttribute("data-cm-classroom-summary-api") || "";
  var classroomStartApi = root.getAttribute("data-cm-classroom-start-api") || "";
  var classroomSlideApi = root.getAttribute("data-cm-classroom-slide-api") || "";
  var classroomInkApi = root.getAttribute("data-cm-classroom-ink-api") || "";
  // The full-height studio has a tools menu. Keep live status out of the slide layout.
  var classroomMenu = root.querySelector(".folio-header .folio-menu .folio-pop");
  var satScoreApi = root.getAttribute("data-cm-sat-score-api") || "";
  var mySatScoreApi = root.getAttribute("data-cm-my-sat-score-api") || "";
  var phase3ScoreSlideIndex = null;
  var phase3ScoreRevealEl = null;
  var phase3ScoreOverlayShown = false;
  var syncTimer = null;
  var globalVisitKey = "np-cm-last-visit";
  var resumeDismissKey = "np-cm-resume-dismiss-" + lessonSlug;

  var idx = 0;
  var activeFilter = "all";
  var bodyEl = root.querySelector("[data-cm-body]");
  var slideEl = root.querySelector("[data-cm-slide]");
  var titleEl = root.querySelector("[data-cm-title]");
  var sectionEl = root.querySelector("[data-cm-slide-section]");
  var badgeEl = root.querySelector("[data-cm-badge]");
  var counterEl = root.querySelector("[data-cm-counter]");
  var railCounterEl = root.querySelector("[data-cm-rail-counter]");
  var kindPill = root.querySelector("[data-cm-kind-pill]");
  var progressEl = root.querySelector("[data-cm-progress]");
  var stageEl = root.querySelector(".np-cm-slide-stage");
  var inkRailHost = root.querySelector("[data-cm-ink-rail]");
  var inkCompactSlot = root.querySelector("[data-cm-ink-compact-slot]");
  var inkChromeHost = root.querySelector(".np-cm-deck-chrome");
  var studyToggle = root.querySelector("[data-cm-study-toggle]");
  var studyStatEl = root.querySelector("[data-cm-study-stat]");
  var masteryPctEl = root.querySelector("[data-cm-mastery-pct]");
  var masteryRingEl = root.querySelector("[data-cm-mastery-ring]");
  var pathCurrentEl = root.querySelector("[data-cm-path-current]");
  var sectionLabelEl = root.querySelector("[data-cm-section-label]");
  var coachTipEl = root.querySelector("[data-cm-coach-tip]");
  var hintBtn = root.querySelector("[data-cm-show-hint]");
  var hintPanel = root.querySelector("[data-cm-hint-panel]");
  var nextChallengeBtn = root.querySelector("[data-cm-next-challenge]");
  var resumeEl = root.querySelector("[data-cm-resume]");
  var resumeTextEl = root.querySelector("[data-cm-resume-text]");
  var resumeGoBtn = root.querySelector("[data-cm-resume-go]");
  var resumeDismissBtn = root.querySelector("[data-cm-resume-dismiss]");
  var focusToggle = root.querySelector("[data-cm-focus-toggle]");
  var focusInlineExit = root.querySelector(".np-cm-focus-inline-exit");
  var focusExitBtns = Array.prototype.slice.call(root.querySelectorAll("[data-cm-focus-exit]"));
  var focusKey = "np-cm-focus-" + lessonSlug;
  var pathOpenBeforeFocus = false;
  var coachEl = root.querySelector("[data-cm-coach]");
  var liveResultsEl = root.querySelector("[data-cm-live-results]");
  var slideHeadEl = root.querySelector(".np-cm-slide-head");
  var deckEl = root.querySelector(".np-cm-deck");
  var reflectEl = root.querySelector("[data-cm-reflect]");
  var outlineItems = Array.prototype.slice.call(root.querySelectorAll(".np-cm-outline-item"));
  var outlineBtns = Array.prototype.slice.call(root.querySelectorAll("[data-cm-index]"));
  var outlineToggles = Array.prototype.slice.call(root.querySelectorAll("[data-cm-toggle-outline]"));
  var filterBtns = Array.prototype.slice.call(root.querySelectorAll("[data-cm-filter]"));

  /* Phase 3 per-question pace timer (1:35) — visible on teaching projector + study view */
  var paceEnabled = root.getAttribute("data-cm-pace") === "1";
  var paceSecondsTotal = parseInt(root.getAttribute("data-cm-pace-seconds") || "95", 10) || 95;
  var paceTimerEl = root.querySelector("[data-cm-pace-timer]");
  var paceSlotEl = root.querySelector("[data-cm-pace-slot]");
  var paceDigitsEl = root.querySelector("[data-cm-pace-digits]");
  var paceChipTimeEl = root.querySelector("[data-cm-pace-chip-time]");
  var paceStatusEl = root.querySelector("[data-cm-pace-status]");
  var paceToggleBtn = root.querySelector("[data-cm-pace-toggle]");
  var paceToggleLabel = root.querySelector("[data-cm-pace-toggle-label]");
  var paceResetBtn = root.querySelector("[data-cm-pace-reset]");
  var paceDockBtn = root.querySelector("[data-cm-pace-dock]");
  var paceUndockBtn = root.querySelector("[data-cm-pace-undock]");
  var paceDragEl = root.querySelector("[data-cm-pace-drag]");
  var paceFloatHome = paceTimerEl ? paceTimerEl.parentNode : null;
  var paceRemaining = paceSecondsTotal;
  var paceRunning = false;
  var paceInterval = null;
  var paceSlideKey = null;
  var paceOverNotified = false;
  var paceMode = "float"; // float | docked
  var pacePreferFloat = true;
  var paceDragState = null;

  function paceFormat(sec) {
    var abs = Math.abs(sec);
    var m = Math.floor(abs / 60);
    var s = abs % 60;
    return (sec < 0 ? "+" : "") + m + ":" + String(s).padStart(2, "0");
  }

  function paceIsQuestionSlide(slide) {
    if (!slide) return false;
    var kind = slide.kind || "";
    return kind === "question" || kind === "practice" || kind === "example";
  }

  function isDesmosOpen() {
    var panel = document.getElementById("np-desmos-panel");
    return !!(panel && panel.classList.contains("is-open"));
  }

  function setPaceMode(mode, options) {
    options = options || {};
    if (!paceTimerEl) return;
    paceMode = mode === "docked" ? "docked" : "float";
    if (!options.silentPrefer) {
      if (paceMode === "float") pacePreferFloat = true;
      if (paceMode === "docked" && options.user) pacePreferFloat = false;
    }
    paceTimerEl.classList.toggle("is-float", paceMode === "float");
    paceTimerEl.classList.toggle("is-docked", paceMode === "docked");
    if (paceMode === "docked" && paceSlotEl) {
      paceSlotEl.appendChild(paceTimerEl);
      paceTimerEl.style.left = "";
      paceTimerEl.style.top = "";
      paceTimerEl.style.right = "";
      paceTimerEl.style.bottom = "";
    } else if (paceFloatHome) {
      paceFloatHome.appendChild(paceTimerEl);
    }
    if (paceUndockBtn) paceUndockBtn.hidden = paceMode !== "docked";
    if (paceDockBtn) paceDockBtn.hidden = paceMode !== "float";
    if (paceDragEl) paceDragEl.hidden = paceMode !== "float";
  }

  function syncPacePlacement() {
    if (!paceTimerEl || paceTimerEl.hidden) return;
    if (isDesmosOpen()) {
      setPaceMode("docked", { silentPrefer: true });
      return;
    }
    if (pacePreferFloat) setPaceMode("float", { silentPrefer: true });
  }

  function pacePaint() {
    if (!paceTimerEl) return;
    var clock = paceFormat(paceRemaining);
    if (paceDigitsEl) paceDigitsEl.textContent = clock;
    if (paceChipTimeEl) paceChipTimeEl.textContent = clock;
    var frac = paceRemaining > 0
      ? Math.max(0, Math.min(1, paceRemaining / paceSecondsTotal))
      : 0;
    paceTimerEl.style.setProperty("--pace-pct", (frac * 100).toFixed(2));
    paceTimerEl.classList.toggle("is-running", paceRunning);
    paceTimerEl.classList.toggle("is-warn", paceRemaining > 0 && paceRemaining <= 30);
    paceTimerEl.classList.toggle("is-critical", paceRemaining > 0 && paceRemaining <= 15);
    paceTimerEl.classList.toggle("is-over", paceRemaining <= 0);
    if (paceStatusEl) {
      if (paceRemaining <= 0) paceStatusEl.textContent = "Over pace";
      else if (paceRemaining <= 15) paceStatusEl.textContent = "Finish now";
      else if (paceRemaining <= 30) paceStatusEl.textContent = "30s left";
      else if (paceRunning) paceStatusEl.textContent = "Live";
      else paceStatusEl.textContent = "Ready";
    }
    if (paceToggleLabel) {
      paceToggleLabel.textContent = paceRunning ? "Pause" : (paceRemaining <= 0 ? "Restart" : "Start");
    }
  }

  function paceStopTicker() {
    if (paceInterval) {
      clearInterval(paceInterval);
      paceInterval = null;
    }
    paceRunning = false;
  }

  function paceStartTicker() {
    if (paceInterval) return;
    paceRunning = true;
    paceInterval = setInterval(function () {
      paceRemaining -= 1;
      if (paceRemaining <= 0 && !paceOverNotified) {
        paceOverNotified = true;
        if (!isDesmosOpen()) setPaceMode("float", { silentPrefer: true });
      }
      pacePaint();
    }, 1000);
    pacePaint();
  }

  function paceReset(autoStart) {
    paceStopTicker();
    paceRemaining = paceSecondsTotal;
    paceOverNotified = false;
    pacePaint();
    if (autoStart) paceStartTicker();
  }

  function syncPaceTimer(slide) {
    if (!paceEnabled || !paceTimerEl) return;
    var show = paceIsQuestionSlide(slide);
    paceTimerEl.hidden = !show;
    root.classList.toggle("has-pace-active", show);
    if (!show) {
      paceStopTicker();
      pacePaint();
      return;
    }
    syncPacePlacement();
    var key = String(slide.index);
    if (key !== paceSlideKey) {
      paceSlideKey = key;
      if (pacePreferFloat && !isDesmosOpen()) {
        setPaceMode("float", { silentPrefer: true });
        paceTimerEl.style.left = "";
        paceTimerEl.style.top = "";
        paceTimerEl.style.right = "";
        paceTimerEl.style.bottom = "";
      }
      paceReset(true);
      return;
    }
    pacePaint();
  }

  if (paceDockBtn) {
    paceDockBtn.addEventListener("click", function () {
      setPaceMode("docked", { user: true });
    });
  }
  if (paceUndockBtn) {
    paceUndockBtn.addEventListener("click", function () {
      if (isDesmosOpen()) return;
      setPaceMode("float", { user: true });
    });
  }
  if (paceToggleBtn) {
    paceToggleBtn.addEventListener("click", function () {
      if (!paceIsQuestionSlide(slides[idx])) return;
      if (paceRemaining <= 0 && !paceRunning) {
        paceReset(true);
        return;
      }
      if (paceRunning) {
        paceStopTicker();
        pacePaint();
      } else {
        paceStartTicker();
      }
    });
  }
  if (paceResetBtn) {
    paceResetBtn.addEventListener("click", function () {
      if (!paceIsQuestionSlide(slides[idx])) return;
      paceReset(false);
    });
  }

  // Drag the beautiful float card out of the way when needed.
  if (paceDragEl && paceTimerEl) {
    paceDragEl.addEventListener("pointerdown", function (e) {
      if (paceMode !== "float" || e.button) return;
      var rect = paceTimerEl.getBoundingClientRect();
      var deckRect = (deckEl || root).getBoundingClientRect();
      paceDragState = {
        ox: e.clientX - rect.left,
        oy: e.clientY - rect.top,
        deckLeft: deckRect.left,
        deckTop: deckRect.top
      };
      paceTimerEl.classList.add("is-dragging");
      paceDragEl.setPointerCapture(e.pointerId);
    });
    paceDragEl.addEventListener("pointermove", function (e) {
      if (!paceDragState) return;
      var deckRect = (deckEl || root).getBoundingClientRect();
      var x = e.clientX - paceDragState.ox - deckRect.left;
      var y = e.clientY - paceDragState.oy - deckRect.top;
      x = Math.max(8, Math.min(x, deckRect.width - paceTimerEl.offsetWidth - 8));
      y = Math.max(8, Math.min(y, deckRect.height - paceTimerEl.offsetHeight - 8));
      paceTimerEl.style.left = x + "px";
      paceTimerEl.style.top = y + "px";
      paceTimerEl.style.right = "auto";
      paceTimerEl.style.bottom = "auto";
    });
    function endPaceDrag(e) {
      if (!paceDragState) return;
      paceDragState = null;
      paceTimerEl.classList.remove("is-dragging");
      try { paceDragEl.releasePointerCapture(e.pointerId); } catch (err) {}
    }
    paceDragEl.addEventListener("pointerup", endPaceDrag);
    paceDragEl.addEventListener("pointercancel", endPaceDrag);
  }

  // Auto-dock when Desmos opens so the luxe card never fights the calculator.
  var desmosPanel = document.getElementById("np-desmos-panel");
  if (desmosPanel && typeof MutationObserver !== "undefined") {
    var desmosObs = new MutationObserver(function () {
      syncPacePlacement();
    });
    desmosObs.observe(desmosPanel, { attributes: true, attributeFilter: ["class"] });
  }
  document.querySelectorAll("[data-np-desmos-toggle]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      window.setTimeout(syncPacePlacement, 0);
    });
  });

  function loadJsonScript(id) {
    var el = document.getElementById(id);
    if (!el) return null;
    try {
      return JSON.parse(el.textContent || "null");
    } catch (e) {
      return null;
    }
  }

  var checkpointItems = loadJsonScript("cm-checkpoint-json") || [];
  var knowledgeMap = loadJsonScript("cm-knowledge-json") || [];
  var lessonMeta = loadJsonScript("cm-lesson-meta-json") || {};
  var checkpointKey = "np-cm-checkpoint-" + lessonSlug;
  var checkpointEl = document.querySelector("[data-cm-checkpoint]");
  var knowledgeListEl = root.querySelector("[data-cm-knowledge-list]");
  var checkpointState = {
    active: false,
    order: [],
    cursor: 0,
    results: []
  };

  var kindLabels = {
    lesson: "Knowledge Point",
    concept: "Knowledge Point",
    practice: "Question Practice",
    question: "Question Practice",
    example: "Guided Example",
    solution: "Solution Review",
    answer: "Answer Review",
    section: "Lesson Section",
    intro: "Lesson Preview",
    content: "Lesson Path",
    advice: "Final Advice",
    closing: "Wrap Up",
    score: "SAT Score"
  };

  var progress = loadProgress();
  var studyMode = loadStudyMode();
  var classroomSession = null;
  var lastKnownSlideUpdatedAt = null;
  var classroomSummary = null;
  var classroomSummaryTimer = null;
  var classroomSlidePublishTimer = null;
  var lastPublishedClassroomSlide = null;
  var lastFollowedClassroomSlide = null;

  function loadProgress() {
    try {
      var raw = localStorage.getItem(storageKey);
      return raw ? JSON.parse(raw) : { done: [], viewed: [], reflections: {} };
    } catch (e) {
      return { done: [], viewed: [], reflections: {} };
    }
  }

  function progressPayload() {
    var slide = slides[idx];
    return {
      viewed: progress.viewed || [],
      done: progress.done || [],
      reflections: progress.reflections || {},
      answers: progress.answers || {},
      checkpoint: loadCheckpointRecord(),
      study_mode: studyMode ? "on" : "off",
      last_slide_index: slide ? slide.index : (progress.last_slide_index || 1),
      last_active_at: Date.now(),
    };
  }

  function mergeAnswersFirstWins(a, b) {
    var out = {};
    [a || {}, b || {}].forEach(function (src) {
      Object.keys(src).forEach(function (key) {
        var v = src[key];
        if (!v || typeof v !== "object") return;
        var prev = out[key];
        if (prev && prev.locked) return;
        if (v.locked || !prev) {
          out[key] = v;
          return;
        }
        if ((v.at || 0) >= (prev.at || 0)) out[key] = v;
      });
    });
    return out;
  }

  function applyRemoteProgress(remote) {
    if (!remote || typeof remote !== "object") return;
    var local = {
      viewed: progress.viewed || [],
      done: progress.done || [],
      reflections: progress.reflections || {},
      answers: progress.answers || {},
      checkpoint: loadCheckpointRecord(),
      study_mode: studyMode ? "on" : "off",
    };
    var merged = mergeProgressObjects(local, remote);
    progress.viewed = merged.viewed || [];
    progress.done = merged.done || [];
    progress.reflections = merged.reflections || {};
    progress.answers = mergeAnswersFirstWins(remote.answers || {}, progress.answers || {});
    progress.last_slide_index = merged.last_slide_index || progress.last_slide_index || 1;
    progress.last_active_at = merged.last_active_at || progress.last_active_at || 0;
    if (merged.checkpoint) {
      try {
        localStorage.setItem(checkpointKey, JSON.stringify(merged.checkpoint));
      } catch (e) {}
    }
    if (merged.study_mode === "off") {
      studyMode = false;
      saveStudyMode();
    } else if (merged.study_mode === "on") {
      studyMode = true;
      saveStudyMode();
    }
    try {
      localStorage.setItem(storageKey, JSON.stringify(progress));
    } catch (e) {}
  }

  function mergeProgressObjects(local, remote) {
    var out = { viewed: [], done: [], reflections: {}, answers: {}, checkpoint: {} };
    ["viewed", "done"].forEach(function (key) {
      var set = {};
      (local[key] || []).concat(remote[key] || []).forEach(function (n) {
        set[n] = true;
      });
      out[key] = Object.keys(set).map(Number).sort(function (a, b) { return a - b; });
    });
    out.reflections = Object.assign({}, remote.reflections || {}, local.reflections || {});
    // First locked answer wins — Check answer cannot be overwritten later.
    out.answers = mergeAnswersFirstWins(remote.answers || {}, local.answers || {});
    var cpL = local.checkpoint || {};
    var cpR = remote.checkpoint || {};
    out.checkpoint = {
      best_score: Math.max(cpL.best_score || 0, cpR.best_score || 0),
      best_total: Math.max(cpL.best_total || 0, cpR.best_total || 0),
      last_run: cpL.last_run || cpR.last_run || null,
      missed: (cpL.missed && cpL.missed.length) ? cpL.missed : (cpR.missed || []),
    };
    out.study_mode = local.study_mode || remote.study_mode;
    var localAt = parseInt(local.last_active_at, 10) || 0;
    var remoteAt = parseInt(remote.last_active_at, 10) || 0;
    if (remoteAt > localAt) {
      out.last_active_at = remoteAt;
      out.last_slide_index = parseInt(remote.last_slide_index, 10) || 1;
    } else if (localAt > 0) {
      out.last_active_at = localAt;
      out.last_slide_index = parseInt(local.last_slide_index, 10) || 1;
    } else {
      out.last_slide_index = parseInt(local.last_slide_index || remote.last_slide_index, 10) || 1;
      out.last_active_at = 0;
    }
    return out;
  }

  function phase3QuestionSlides() {
    return slides.filter(function (s) {
      return (s.kind || "") === "question" && s.kind !== "score";
    });
  }

  function isPhase3FullDualModuleLesson() {
    if (!paceEnabled || !satScoreApi) return false;
    return phase3QuestionSlides().length === 44;
  }

  function isPhase3SatMockLesson() {
    if (!paceEnabled || !satScoreApi) return false;
    var n = phase3QuestionSlides().length;
    // Classic 22Q Module 2, variable 18–30Q Phase 3 sets, or full dual 44Q.
    return (n >= 18 && n <= 30) || n === 44;
  }

  function phase3ModuleLabel(slide) {
    var sec = String((slide && slide.section) || "").toLowerCase();
    if (sec.indexOf("module ii") >= 0 || sec.indexOf("module 2") >= 0) return 2;
    if (sec.indexOf("module i") >= 0 || sec.indexOf("module 1") >= 0) return 1;
    return 0;
  }

  function phase3QuestionsByModule() {
    var qs = phase3QuestionSlides();
    var m1 = [];
    var m2 = [];
    qs.forEach(function (s, i) {
      var mod = phase3ModuleLabel(s);
      if (mod === 1) m1.push(s);
      else if (mod === 2) m2.push(s);
      else if (i < 22) m1.push(s);
      else m2.push(s);
    });
    return { module1: m1, module2: m2 };
  }

  function phase3DefaultOmits(moduleSlides) {
    var answers = progress.answers || {};
    var wrong = [];
    var right = [];
    moduleSlides.forEach(function (s) {
      var row = answers[String(s.index)];
      if (!row || !row.is_correct) wrong.push(s.index);
      else right.push(s.index);
    });
    var picks = wrong.slice(0, 2);
    right.forEach(function (idx) {
      if (picks.length >= 2) return;
      picks.push(idx);
    });
    moduleSlides.forEach(function (s) {
      if (picks.length >= 2) return;
      if (picks.indexOf(s.index) < 0) picks.push(s.index);
    });
    return picks.slice(0, 2);
  }

  function computePhase3Dual44ScoreLocal() {
    var parts = phase3QuestionsByModule();
    var answers = progress.answers || {};
    var omit1 = {};
    var omit2 = {};
    phase3DefaultOmits(parts.module1).forEach(function (idx) { omit1[idx] = true; });
    phase3DefaultOmits(parts.module2).forEach(function (idx) { omit2[idx] = true; });

    function tally(moduleSlides, omitMap) {
      var correct = 0;
      var wrong = 0;
      var scoredCorrect = 0;
      var scoredTotal = 0;
      moduleSlides.forEach(function (s) {
        var row = answers[String(s.index)];
        var ok = !!(row && row.is_correct);
        if (ok) correct += 1;
        else wrong += 1;
        if (!omitMap[s.index]) {
          scoredTotal += 1;
          if (ok) scoredCorrect += 1;
        }
      });
      return {
        correct: correct,
        wrong: wrong,
        scored_correct: scoredCorrect,
        scored_total: scoredTotal,
      };
    }

    var t1 = tally(parts.module1, omit1);
    var t2 = tally(parts.module2, omit2);
    var scoredCorrect = t1.scored_correct + t2.scored_correct;
    var scoredTotal = t1.scored_total + t2.scored_total || 40;
    var scoredWrong = Math.max(0, scoredTotal - scoredCorrect);
    // Match app._PHASE3_MATH_SCORE_BY_TOTAL_WRONG anchors for classroom pacing.
    var table = {
      0: 800, 1: 790, 2: 770, 3: 760, 4: 740, 5: 730, 6: 710, 7: 700,
      8: 680, 9: 670, 10: 670, 11: 660, 12: 650, 13: 640, 14: 630, 15: 620,
      16: 600, 17: 590, 18: 580, 19: 560, 20: 550, 21: 540, 22: 520, 23: 510,
      24: 500, 25: 480, 26: 470, 27: 450, 28: 440, 29: 420, 30: 410, 31: 390,
      32: 380, 33: 360, 34: 350, 35: 330, 36: 320, 37: 300, 38: 290, 39: 270,
      40: 260, 41: 240, 42: 230, 43: 210, 44: 200,
    };
    var sat = table[scoredWrong] != null ? table[scoredWrong] : Math.max(200, 800 - 15 * scoredWrong);
    return {
      mode: "dual44",
      sat_math_score: sat,
      scored_correct: scoredCorrect,
      scored_total: scoredTotal,
      scored_accuracy: scoredTotal ? Math.round((1000 * scoredCorrect) / scoredTotal) / 10 : 0,
      module1_correct: t1.correct,
      module1_wrong: t1.wrong,
      module2_correct: t2.correct,
      module2_wrong: t2.wrong,
      raw_correct: t1.correct + t2.correct,
      raw_total: 44,
      omit_total: 4,
    };
  }

  function getLockedAnswer(slideIndex) {
    if (!progress.answers || typeof progress.answers !== "object") return null;
    var row = progress.answers[String(slideIndex)];
    if (!row || !row.locked) return null;
    // During a live class, ignore locks from a previous classroom session.
    if (classroomSession && row.session_id != null && row.session_id !== classroomSession.id) {
      return null;
    }
    return row;
  }

  function recordPhase3Answer(slideIndex, selected, correct, isCorrect) {
    if (!progress.answers || typeof progress.answers !== "object") progress.answers = {};
    var key = String(slideIndex);
    // Once checked (especially during a live class), the record is permanent.
    if (progress.answers[key] && progress.answers[key].locked) return false;
    progress.answers[key] = {
      selected: selected || "",
      correct: correct || "",
      is_correct: !!isCorrect,
      locked: true,
      at: Date.now(),
      from_classroom: !!classroomSession,
      session_id: classroomSession ? classroomSession.id : null,
    };
    if (window.UnitReader) progress.answers[key].edition = "algebra-1";
    saveProgress();
    return true;
  }

  function applyLockedMcqState(mcq, row) {
    if (!mcq || !row) return;
    var choices = Array.prototype.slice.call(mcq.querySelectorAll(".cm-mcq-choice"));
    var checkBtn = mcq.querySelector("[data-cm-check-mcq]");
    var selected = String(row.selected || "");
    var correct = String(row.correct || mcq.getAttribute("data-cm-correct") || "");
    var isCorrect = !!row.is_correct;
    var guidedRetry = !isCorrect && !classroomSession && !!window.Sat11Studio;
    choices.forEach(function (c) {
      var letter = c.getAttribute("data-choice");
      c.classList.remove("is-selected", "is-correct", "is-incorrect");
      c.classList.add("is-locked");
      if (letter === selected) c.classList.add("is-selected");
      if (!guidedRetry && correct && letter === correct) c.classList.add("is-correct");
      else if (letter === selected && !isCorrect) c.classList.add("is-incorrect");
    });
    if (checkBtn) {
      checkBtn.disabled = true;
      checkBtn.textContent = "Answer locked";
    }
    mcq.classList.add("is-checked", "is-answer-locked");
    if (window.Sat11Studio) window.Sat11Studio.onAnswer(mcq, row);
    if (isCorrect) mcq.classList.add("is-correct-answer");
    else if (correct) mcq.classList.add("is-wrong-answer");
    var prompt = mcq.querySelector(".cm-mcq-prompt");
    if (prompt) {
      prompt.textContent = guidedRetry ? "First try saved. Work through the difficult step, then try again." : isCorrect
        ? "Locked — correct. You can review, but this answer cannot be changed."
        : (correct
          ? "Locked — incorrect (correct: " + correct + "). This answer cannot be changed."
          : "Locked — answer recorded. This answer cannot be changed.");
    }
  }

  function applyLockedGridInState(widget, row) {
    if (!widget || !row) return;
    var input = widget.querySelector(".cm-grid-in-input");
    var checkBtn = widget.querySelector("[data-cm-check-grid-in]");
    var feedback = widget.querySelector(".cm-grid-in-feedback");
    if (input) {
      input.value = row.selected || "";
      input.classList.add("is-locked");
      input.readOnly = true;
    }
    if (checkBtn) {
      checkBtn.disabled = true;
      checkBtn.textContent = "Answer locked";
    }
    widget.classList.add("is-checked", "is-answer-locked");
    if (window.Sat11Studio) window.Sat11Studio.onAnswer(widget, row);
    if (row.is_correct) {
      widget.classList.add("is-correct-answer");
      if (feedback) feedback.textContent = "Locked — correct. This answer cannot be changed.";
    } else {
      widget.classList.add("is-wrong-answer");
      if (feedback) feedback.textContent = window.Sat11Studio && !classroomSession
        ? "First try saved. Fix the step below without changing your first score."
        : "Locked — incorrect. This answer cannot be changed.";
    }
  }

  function restoreLockedAnswerOnSlide(slide) {
    if (!slide) return;
    var row = getLockedAnswer(slide.index);
    if (!row) return;
    bodyEl.querySelectorAll("[data-cm-mcq]").forEach(function (mcq) {
      applyLockedMcqState(mcq, row);
    });
    bodyEl.querySelectorAll("[data-cm-grid-in]").forEach(function (widget) {
      applyLockedGridInState(widget, row);
    });
  }

  function applyClassroomLockedResponses(rows) {
    if (!rows || !rows.length) return;
    if (!progress.answers || typeof progress.answers !== "object") progress.answers = {};
    var changed = false;
    rows.forEach(function (row) {
      if (!row || row.slide_index == null) return;
      var key = String(row.slide_index);
      if (progress.answers[key] && progress.answers[key].locked) return;
      progress.answers[key] = {
        selected: row.selected_answer || "",
        correct: row.correct_answer || "",
        is_correct: !!row.is_correct,
        locked: true,
        at: Date.now(),
        from_classroom: true,
        session_id: classroomSession ? classroomSession.id : null,
      };
      changed = true;
    });
    if (changed) {
      saveProgress();
      if (slides[idx]) restoreLockedAnswerOnSlide(slides[idx]);
    }
  }

  function countPhase3Module2Wrong() {
    var qs = phase3QuestionSlides();
    var answers = progress.answers || {};
    var wrong = 0;
    qs.forEach(function (s) {
      var row = answers[String(s.index)];
      if (!row) wrong += 1;
      else if (!row.is_correct) wrong += 1;
    });
    return wrong;
  }

  function classScoreReportHref() {
    if (!lessonSlug) return "";
    return "/practice/materials/" + encodeURIComponent(lessonSlug) + "/classroom/report";
  }

  function isSupervisorScoreView() {
    // Staff slides get classroomSummaryApi; students never do.
    return !!classroomSummaryApi;
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function satScorePct(score) {
    var n = Number(score);
    if (isNaN(n)) return 0;
    return Math.max(0, Math.min(100, Math.round((100 * (n - 200)) / 600)));
  }

  function buildPhase3ScoreRingHtml(score, opts) {
    opts = opts || {};
    var label = score != null && score !== "" && !isNaN(Number(score)) ? String(Math.round(Number(score))) : "—";
    var pct = satScorePct(score);
    var numAttr = opts.animate ? ' data-cm-sat-score-num' : "";
    return (
      '<div class="cm-sat-score-orb-ring' + (opts.ringClass ? " " + opts.ringClass : "") + '" style="--sat-pct:' + pct + ';">' +
        '<div class="cm-sat-score-orb-core">' +
          '<span class="cm-sat-score-num"' + numAttr + ">" + label + "</span>" +
          '<span class="cm-sat-score-den">/ 800</span>' +
        "</div>" +
      "</div>"
    );
  }

  function buildPhase3ClassScoreHtml(summary) {
    var title = (slides[0] && slides[0].section) || "Mock Exam";
    var report = (summary && summary.report) || {};
    var students = report.student_breakdown || [];
    var avg = report.class_avg_sat;
    var responded = report.responded_count != null ? report.responded_count : 0;
    var roster = summary && summary.roster_count != null ? summary.roster_count : students.length;
    var qTotal = report.question_count || 22;
    var reportHref = classScoreReportHref();
    var live = summary && summary.session && summary.session.is_active;
    var cards = students.map(function (s) {
      var sat = s.sat_math_score;
      var phase3 = s.phase3_sat || {};
      var wrong = s.wrong_questions || [];
      var missing = s.missing_items || [];
      var missTotal = wrong.length + missing.length;
      var m2c = phase3.module2_correct != null ? phase3.module2_correct : s.correct;
      var acc =
        m2c != null && qTotal
          ? Math.round((100 * Number(m2c)) / qTotal)
          : s.accuracy;
      var status = !s.submitted
        ? "Not started"
        : acc != null && acc >= 80
          ? "On track"
          : acc != null && acc >= 50
            ? "Needs review"
            : "Needs help";
      var missHtml;
      if (!s.submitted) {
        missHtml = '<p class="cm-sat-class-clean is-muted">No responses yet</p>';
      } else if (!missTotal) {
        missHtml = '<p class="cm-sat-class-clean">Clean sheet</p>';
      } else {
        missHtml =
          '<ul class="cm-sat-class-misses">' +
          wrong
            .slice(0, 6)
            .map(function (w) {
              return (
                '<li class="is-wrong"><strong>Q' +
                escapeHtml(w.q_num || w.slide_index) +
                "</strong><span>" +
                escapeHtml(w.title || "") +
                "</span><em>Yours " +
                escapeHtml(w.selected || "—") +
                " · Key " +
                escapeHtml(w.correct_answer || "—") +
                "</em></li>"
              );
            })
            .join("") +
          missing
            .slice(0, 6)
            .map(function (m) {
              return (
                '<li class="is-blank"><strong>Q' +
                escapeHtml(m.q_num || m.slide_index) +
                "</strong><span>" +
                escapeHtml(m.title || "") +
                "</span><em>Not answered</em></li>"
              );
            })
            .join("") +
          (missTotal > 12 ? "<li><em>+" + (missTotal - 12) + " more on full report</em></li>" : "") +
          "</ul>";
      }
      return (
        '<article class="cm-sat-class-card">' +
          '<p class="cm-sat-class-card-name">' + escapeHtml(s.username || "Student") + "</p>" +
          '<h3 class="cm-sat-class-card-headline">Estimated score</h3>' +
          (sat != null
            ? buildPhase3ScoreRingHtml(sat, { ringClass: "cm-sat-class-ring" })
            : '<div class="cm-sat-class-ring-placeholder">—</div>') +
          '<p class="cm-sat-class-card-sub">' +
            escapeHtml(status) +
            (s.submitted && m2c != null
              ? " · " + escapeHtml(m2c) + "/" + qTotal + " correct" + (acc != null ? " · " + acc + "%" : "")
              : "") +
          "</p>" +
          '<div class="cm-sat-class-card-miss">' +
            '<div class="cm-sat-class-card-miss-head"><span>Misses &amp; blanks</span><strong>' +
            missTotal +
            "</strong></div>" +
            missHtml +
          "</div>" +
        "</article>"
      );
    }).join("");

    var emptyMsg = !summary || !summary.session
      ? "Start a live class first — then every student’s estimated SAT score appears here."
      : !students.length
        ? "Select a roster on the classroom page, then collect answers."
        : !responded
          ? "Waiting for students to answer on the slides…"
          : "";

    return (
      '<div class="cm-sat-score-canvas cm-sat-score-canvas--class" data-cm-sat-score-canvas data-cm-sat-class-board="true">' +
        '<div class="cm-sat-score-bg" aria-hidden="true">' +
          '<span class="cm-sat-score-orb cm-sat-score-orb--1"></span>' +
          '<span class="cm-sat-score-orb cm-sat-score-orb--2"></span>' +
          '<span class="cm-sat-score-orb cm-sat-score-orb--3"></span>' +
          '<span class="cm-sat-score-grid"></span>' +
        "</div>" +
        '<div class="cm-sat-score-inner cm-sat-score-inner--class">' +
          '<p class="cm-sat-score-kicker">Supervisor · Class SAT scores' +
            (live ? ' <span class="cm-sat-class-live">Live</span>' : "") +
          "</p>" +
          '<p class="cm-sat-score-lesson">' + escapeHtml(title) + "</p>" +
          '<h2 class="cm-sat-score-headline">Everyone’s estimated score</h2>' +
          (avg != null
            ? '<div class="cm-sat-class-avg">' +
                buildPhase3ScoreRingHtml(avg, { animate: true, ringClass: "cm-sat-class-ring--avg" }) +
                '<p class="cm-sat-class-avg-label">Class average</p>' +
                '<p class="cm-sat-score-sub">' + responded + " responded · " + roster + " on roster</p>" +
              "</div>"
            : '<p class="cm-sat-score-sub">' + escapeHtml(emptyMsg || "No SAT estimates yet.") + "</p>") +
          (cards
            ? '<div class="cm-sat-class-grid" aria-label="Per-student scores">' + cards + "</div>"
            : "") +
          (reportHref
            ? '<a class="cm-sat-score-continue cm-sat-score-class-report" href="' + reportHref + '">Open printable class report →</a>'
            : "") +
          '<p class="cm-sat-score-foot">Same Module 2 estimate students see — unanswered items count as wrong.</p>' +
        "</div>" +
      "</div>"
    );
  }

  function renderSupervisorScoreSlide(summary) {
    if (!isSupervisorScoreView()) return false;
    if (!slides[idx] || slides[idx].kind !== "score") return false;
    var html = buildPhase3ClassScoreHtml(summary || classroomSummary);
    slides[idx].html = html;
    if (bodyEl) bodyEl.innerHTML = html;
    var avg = summary && summary.report ? summary.report.class_avg_sat : null;
    if (avg == null && classroomSummary && classroomSummary.report) {
      avg = classroomSummary.report.class_avg_sat;
    }
    if (avg != null) animatePhase3ScoreNumber(bodyEl, avg);
    hidePhase3ScoreReveal();
    phase3ScoreOverlayShown = true; // block personal reveal for supervisors
    return true;
  }

  function buildPhase3ScoreHtml(data, opts) {
    opts = opts || {};
    if (isSupervisorScoreView() && !opts.forcePersonal) {
      return buildPhase3ClassScoreHtml(classroomSummary);
    }
    var dual = isPhase3FullDualModuleLesson() || data.mode === "dual44";
    var score = data.sat_math_score != null ? data.sat_math_score : "—";
    var m2c = data.module2_correct != null ? data.module2_correct : "—";
    var m2w = data.module2_wrong != null ? data.module2_wrong : "—";
    var m1c = data.module1_correct != null ? data.module1_correct : "—";
    var m1w = data.module1_wrong != null ? data.module1_wrong : 0;
    var title = (slides[0] && slides[0].section) || "Mock Exam";
    var continueLabel = opts.continueLabel || "Continue to solution";
    var sub = dual
      ? "Full Module I + Module II · 4 unscored (2 per module) · wrong answers do not deduct"
      : "Module 2 classroom estimate · Module 1 inferred from your Module 2 result";
    var scoredLine = dual
      ? '<article><em>Scored</em><strong>' +
        (data.scored_correct != null ? data.scored_correct : "—") +
        '<span>/' + (data.scored_total != null ? data.scored_total : 40) + "</span></strong>" +
        "<small>" +
        (data.scored_accuracy != null ? data.scored_accuracy + "% accuracy" : "40 counted") +
        "</small></article>"
      : '<article><em>Raw</em><strong>' + (data.raw_correct != null ? data.raw_correct : "—") +
        '<span>/44</span></strong><small>combined modules</small></article>';
    var m1note = dual
      ? m1w + " wrong"
      : m1w
        ? m1w + " inferred wrong"
        : "assumed all correct";
    return (
      '<div class="cm-sat-score-canvas" data-cm-sat-score-canvas>' +
        '<div class="cm-sat-score-bg" aria-hidden="true">' +
          '<span class="cm-sat-score-orb cm-sat-score-orb--1"></span>' +
          '<span class="cm-sat-score-orb cm-sat-score-orb--2"></span>' +
          '<span class="cm-sat-score-orb cm-sat-score-orb--3"></span>' +
          '<span class="cm-sat-score-grid"></span>' +
        '</div>' +
        '<div class="cm-sat-score-inner">' +
          '<p class="cm-sat-score-kicker">Novel Prep · Digital SAT Math</p>' +
          '<p class="cm-sat-score-lesson">' + title + '</p>' +
          '<h2 class="cm-sat-score-headline">Your estimated score</h2>' +
          buildPhase3ScoreRingHtml(score, { animate: true }) +
          '<p class="cm-sat-score-sub">' + sub + '</p>' +
          '<div class="cm-sat-score-metrics">' +
            '<article><em>Module I</em><strong>' + m1c + '<span>/22</span></strong><small>' + m1note + '</small></article>' +
            '<article><em>Module II</em><strong>' + m2c + '<span>/22</span></strong><small>' + m2w + ' wrong</small></article>' +
            scoredLine +
          '</div>' +
          (opts.showContinue
            ? '<button type="button" class="cm-sat-score-continue" data-cm-sat-score-continue>' + continueLabel + '</button>'
            : '') +
          '<p class="cm-sat-score-foot">Estimate for classroom pacing — not an official College Board score.</p>' +
        '</div>' +
      '</div>'
    );
  }

  function ensurePhase3ScoreSlide() {
    if (!isPhase3SatMockLesson()) return;
    if (slides.some(function (s) { return s.kind === "score"; })) {
      var existing = slides.find(function (s) { return s.kind === "score"; });
      phase3ScoreSlideIndex = existing ? existing.index : null;
      return;
    }
    var qs = phase3QuestionSlides();
    if (!qs.length) return;
    var lastQ = qs[qs.length - 1];
    var insertAt = -1;
    for (var i = 0; i < slides.length; i++) {
      if (slides[i].index === lastQ.index) {
        insertAt = i + 1;
        break;
      }
    }
    if (insertAt < 0) return;
    var scoreIndex = Math.max.apply(null, slides.map(function (s) { return s.index || 0; })) + 1;
    phase3ScoreSlideIndex = scoreIndex;
    var scoreSlide = {
      index: scoreIndex,
      title: isSupervisorScoreView() ? "Class SAT Scores" : "Your SAT Score",
      html: isSupervisorScoreView()
        ? buildPhase3ClassScoreHtml(null)
        : buildPhase3ScoreHtml({
            sat_math_score: "—",
            module2_correct: "—",
            module2_wrong: "—",
            module1_correct: "—",
            module1_wrong: 0,
            raw_correct: "—",
          }, { showContinue: false, forcePersonal: true }),
      kind: "score",
      interactive: false,
      section: lastQ.section || "Mock Exam",
      study_tip: isSupervisorScoreView()
        ? "Estimated Digital SAT Math for every student in this live class."
        : (isPhase3FullDualModuleLesson()
          ? "Your estimated Digital SAT Math score from Module I + Module II (44 questions, 40 scored)."
          : "Your estimated Digital SAT Math score from this Module 2 set."),
      strategy_hint: "",
    };
    slides.splice(insertAt, 0, scoreSlide);
    injectPhase3ScoreOutlineItem(scoreIndex, insertAt);
  }

  function injectPhase3ScoreOutlineItem(scoreIndex, insertAt) {
    var list = root.querySelector("[data-cm-outline]");
    if (!list) return;
    var next = slides[insertAt + 1];
    var nextBtn = next ? root.querySelector("[data-cm-index='" + next.index + "']") : null;
    var nextLi = nextBtn ? nextBtn.closest("li") : null;
    var li = document.createElement("li");
    li.className = "np-cm-outline-item";
    li.setAttribute("data-cm-group", "practice");
    li.setAttribute("data-cm-kind", "score");
    li.innerHTML =
      '<button type="button" class="np-cm-outline-btn" data-cm-index="' + scoreIndex + '">' +
        '<span class="np-cm-outline-num">★</span>' +
        '<span class="np-cm-outline-copy">' +
          '<em class="np-cm-outline-kind">Score</em>' +
          '<span class="np-cm-outline-title">' +
            (isSupervisorScoreView() ? "Class SAT Scores" : "Your SAT Score") +
          "</span>" +
        "</span>" +
      "</button>";
    if (nextLi && nextLi.parentNode === list) list.insertBefore(li, nextLi);
    else list.appendChild(li);
    var btn = li.querySelector("[data-cm-index]");
    if (btn) {
      btn.addEventListener("click", function () {
        guardedGoToSlideNumber(scoreIndex);
      });
    }
    outlineBtns = Array.prototype.slice.call(root.querySelectorAll("[data-cm-index]"));
  }

  function fetchPhase3SatScore(done) {
    var dual = isPhase3FullDualModuleLesson();
    var localWrong = countPhase3Module2Wrong();
    function finish(data) {
      if (typeof done === "function") done(data);
    }
    function dualLocal() {
      finish(computePhase3Dual44ScoreLocal());
    }
    function fromLocal() {
      if (dual) {
        if (!satScoreApi) {
          dualLocal();
          return;
        }
        var local = computePhase3Dual44ScoreLocal();
        fetch(satScoreApi, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({
            mode: "dual44",
            scored_correct: local.scored_correct,
            scored_total: local.scored_total,
            module1_correct: local.module1_correct,
            module1_wrong: local.module1_wrong,
            module2_correct: local.module2_correct,
            module2_wrong: local.module2_wrong,
          }),
        })
          .then(function (r) { return r.json().catch(function () { return null; }); })
          .then(function (data) {
            if (data && data.ok) finish(data);
            else dualLocal();
          })
          .catch(dualLocal);
        return;
      }
      if (!satScoreApi) {
        finish({
          sat_math_score: Math.max(200, 800 - 20 * localWrong),
          module2_wrong: localWrong,
          module2_correct: 22 - localWrong,
          module1_wrong: localWrong >= 10 ? 4 : localWrong >= 5 ? 2 : 0,
          module1_correct: 22 - (localWrong >= 10 ? 4 : localWrong >= 5 ? 2 : 0),
          raw_correct: 44 - localWrong - (localWrong >= 10 ? 4 : localWrong >= 5 ? 2 : 0),
        });
        return;
      }
      fetch(satScoreApi, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ module2_wrong: localWrong, module2_total: 22 }),
      })
        .then(function (r) { return r.json().catch(function () { return null; }); })
        .then(function (data) {
          if (data && data.ok) finish(data);
          else fromLocalFallback();
        })
        .catch(fromLocalFallback);
    }
    function fromLocalFallback() {
      if (dual) {
        dualLocal();
        return;
      }
      finish({
        ok: true,
        sat_math_score: Math.max(200, 800 - 20 * localWrong),
        module2_wrong: localWrong,
        module2_correct: Math.max(0, 22 - localWrong),
        module1_wrong: localWrong >= 10 ? 4 : localWrong >= 5 ? 2 : 0,
        module1_correct: 22 - (localWrong >= 10 ? 4 : localWrong >= 5 ? 2 : 0),
        raw_correct: 44 - localWrong - (localWrong >= 10 ? 4 : localWrong >= 5 ? 2 : 0),
      });
    }
    if (mySatScoreApi && classroomSession && !dual) {
      fetch(mySatScoreApi, { credentials: "same-origin" })
        .then(function (r) { return r.json().catch(function () { return null; }); })
        .then(function (data) {
          if (data && data.ok) finish(data);
          else fromLocal();
        })
        .catch(fromLocal);
      return;
    }
    fromLocal();
  }

  function animatePhase3ScoreNumber(rootEl, target) {
    var numEl = rootEl && rootEl.querySelector("[data-cm-sat-score-num]");
    if (!numEl || target == null || isNaN(Number(target))) return;
    var end = Math.round(Number(target));
    var start = Math.max(200, end - 120);
    var t0 = null;
    var dur = 1100;
    function tick(ts) {
      if (t0 == null) t0 = ts;
      var p = Math.min(1, (ts - t0) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      numEl.textContent = String(Math.round(start + (end - start) * eased));
      if (p < 1) window.requestAnimationFrame(tick);
      else numEl.textContent = String(end);
    }
    window.requestAnimationFrame(tick);
  }

  function showPhase3ScoreReveal(data) {
    phase3ScoreOverlayShown = true;
    // Supervisors see the class board on the SCORE slide — not a personal overlay.
    if (isSupervisorScoreView()) {
      if (phase3ScoreSlideIndex && (!slides[idx] || slides[idx].kind !== "score")) {
        goToSlideNumber(phase3ScoreSlideIndex);
      } else {
        renderSupervisorScoreSlide(classroomSummary);
      }
      hidePhase3ScoreReveal();
      return;
    }
    var scoreSlide = slides.find(function (s) { return s.kind === "score"; });
    if (scoreSlide) {
      scoreSlide.html = buildPhase3ScoreHtml(data, { showContinue: false });
    }
    // Land on the dedicated Score page (Question 22 → next), then pop the reveal.
    if (phase3ScoreSlideIndex && (!slides[idx] || slides[idx].kind !== "score")) {
      goToSlideNumber(phase3ScoreSlideIndex);
    }
    if (!phase3ScoreRevealEl) {
      phase3ScoreRevealEl = document.createElement("div");
      phase3ScoreRevealEl.className = "cm-sat-score-reveal";
      phase3ScoreRevealEl.setAttribute("data-cm-sat-score-reveal", "true");
      root.appendChild(phase3ScoreRevealEl);
    }
    phase3ScoreRevealEl.innerHTML = buildPhase3ScoreHtml(data, {
      showContinue: true,
      continueLabel: "See score page",
      forcePersonal: true,
    });
    phase3ScoreRevealEl.hidden = false;
    root.classList.add("is-sat-score-reveal");
    requestAnimationFrame(function () {
      phase3ScoreRevealEl.classList.add("is-visible");
      animatePhase3ScoreNumber(phase3ScoreRevealEl, data.sat_math_score);
    });
    var btn = phase3ScoreRevealEl.querySelector("[data-cm-sat-score-continue]");
    if (btn) {
      btn.onclick = function () {
        hidePhase3ScoreReveal();
        if (phase3ScoreSlideIndex) goToSlideNumber(phase3ScoreSlideIndex);
      };
    }
  }

  function hidePhase3ScoreReveal() {
    if (!phase3ScoreRevealEl) return;
    phase3ScoreRevealEl.classList.remove("is-visible");
    root.classList.remove("is-sat-score-reveal");
    window.setTimeout(function () {
      if (phase3ScoreRevealEl) phase3ScoreRevealEl.hidden = true;
    }, 420);
  }

  function maybeRevealPhase3ScoreAfterLastQuestion(slide) {
    if (!isPhase3SatMockLesson() || !slide) return;
    var qs = phase3QuestionSlides();
    if (!qs.length) return;
    var lastQ = qs[qs.length - 1];
    if (slide.index !== lastQ.index) return;
    fetchPhase3SatScore(function (data) {
      showPhase3ScoreReveal(data);
    });
  }

  function saveGlobalLastVisit() {
    var slide = slides[idx];
    if (!slide) return;
    try {
      localStorage.setItem(globalVisitKey, JSON.stringify({
        slug: lessonSlug,
        slide_index: slide.index,
        at: Date.now(),
      }));
    } catch (e) {}
  }

  function parseInitialSlide() {
    try {
      var params = new URLSearchParams(window.location.search);
      var fromQuery = parseInt(params.get("slide"), 10);
      if (fromQuery > 0) return fromQuery;
    } catch (e) {}
    return 0;
  }

  function slideTitleByIndex(n) {
    var s = slideByIndex(n);
    return s ? (s.title || ("Slide " + n)) : ("Slide " + n);
  }

  var resumeOffered = false;

  function consumeResumeBanner() {
    resumeOffered = false;
    hideResumeBanner();
    if (root.classList.contains("np-cm-viewer--ap-calc") && window.ApCalcLessonUI) {
      window.ApCalcLessonUI.consumeResumeBanner();
    } else {
      try {
        sessionStorage.setItem(resumeDismissKey, "1");
      } catch (e) {}
    }
  }

  function showResumeBanner() {
    if (!resumeEl) return;
    if (resumeOffered) return;
    try {
      if (sessionStorage.getItem(resumeDismissKey) === "1") return;
    } catch (e) {}
    if (root.classList.contains("np-cm-viewer--ap-calc") && window.ApCalcLessonUI && window.ApCalcLessonUI.isResumeConsumed()) {
      return;
    }
    var target = parseInt(progress.last_slide_index, 10) || 0;
    var initialSlide = parseInitialSlide();
    if (initialSlide > 0) return;
    if (target <= 1) return;
    if (!slideByIndex(target)) return;
    if (idx > 0) return;
    if (resumeTextEl) {
      resumeTextEl.textContent =
        "You were on slide " + target + " (" + slideTitleByIndex(target) + "). Pick up there or start from the beginning.";
    }
    resumeEl.hidden = false;
    resumeOffered = true;
  }

  function hideResumeBanner() {
    if (resumeEl) {
      resumeEl.hidden = true;
      resumeEl.classList.add("is-dismissed");
    }
  }

  function scheduleProgressSync() {
    if (!syncEnabled || !progressApi) return;
    if (syncTimer) window.clearTimeout(syncTimer);
    syncTimer = window.setTimeout(function () {
      fetch(progressApi, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ progress: progressPayload() }),
      }).catch(function () {});
    }, 800);
  }

  function loadRemoteProgress() {
    if (!syncEnabled || !progressApi) return Promise.resolve();
    return fetch(progressApi, { credentials: "same-origin" })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data && data.ok && data.progress) {
          applyRemoteProgress(data.progress);
          syncOutlineDone();
          updateStudyStat();
          updateMastery();
          updateKnowledgeMap();
        }
      })
      .catch(function () {});
  }

  function isClassroomFollower() {
    return !!(classroomSession && !classroomSlideApi);
  }

  function setClassroomSession(session) {
    var previousId = classroomSession ? classroomSession.id : null;
    classroomSession = session || null;
    var currentId = classroomSession ? classroomSession.id : null;
    if (currentId !== previousId) {
      // New live class (or class ended): forget cached sync state so the
      // teacher republishes and students re-follow from scratch.
      lastPublishedClassroomSlide = null;
      lastFollowedClassroomSlide = null;
      lastKnownSlideUpdatedAt = null;
      cancelInkGesture();
      clearLaserTrail(true);
      hideLaserPreview();
      publishLaserState(false);
      if (currentId) {
        // Fresh Start Class: clear prior locks, then rehydrate from this session.
        progress.answers = {};
        try {
          localStorage.setItem(storageKey, JSON.stringify(progress));
        } catch (e) {}
        if (syncEnabled && progressApi) {
          var payload = progressPayload();
          payload.answers = {};
          payload.reset_answers = true;
          fetch(progressApi, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "same-origin",
            body: JSON.stringify({ progress: payload }),
          }).catch(function () {});
        }
        refreshSlideAnswerWidgets();
      }
    }
    root.classList.toggle("is-classroom-live", !!classroomSession);
    if (window.Sat11Studio && currentId !== previousId) window.Sat11Studio.sync(!!classroomSession);
    root.classList.toggle("is-classroom-controller", !!(classroomSession && classroomSlideApi));
    updateClassroomPaceBadge();
    if (!classroomMenu) updateClassroomLiveBanner();
    syncInkFromSession(false);
    updateInkDock();
    if (!classroomSession) return;
    if ((window.NPRoute || window.UnitReader) && checkpointState.active) closeCheckpoint();
    var remoteSlide = parseInt(classroomSession.current_slide_index, 10) || 0;
    var currentSlide = slides[idx] ? parseInt(slides[idx].index, 10) : 0;
    if (classroomSlideApi) {
      // Teacher: if the server state drifted (failed publish, server
      // restart, another tab), force a republish of the current slide.
      if (remoteSlide !== currentSlide) {
        lastPublishedClassroomSlide = null;
      }
      publishCurrentClassroomSlide();
      return;
    }
    if (remoteSlide > 0) {
      var remoteUpdated = classroomSession.slide_updated_at || "";
      var slideChanged = currentSlide !== remoteSlide;
      var stampChanged = remoteUpdated && remoteUpdated !== lastKnownSlideUpdatedAt;
      if (slideChanged || stampChanged) {
        goToSlideNumber(remoteSlide, { fromClassroomSync: true });
      }
      if (remoteUpdated) lastKnownSlideUpdatedAt = remoteUpdated;
      if (remoteSlide > 0) lastFollowedClassroomSlide = remoteSlide;
    }
  }

  function refreshSlideAnswerWidgets() {
    var slide = slides[idx];
    if (!slide || !bodyEl) return;
    var kind = slide.kind || "";
    if (kind !== "question" && kind !== "practice" && kind !== "example") return;
    bodyEl.innerHTML = slide.html || "";
    bindInteractivity(slide);
    renderLiveResults(slide);
    if (window.MathJax && window.MathJax.typesetPromise) {
      window.MathJax.typesetPromise([bodyEl]).catch(function () {});
    }
  }

  function updateClassroomPaceBadge() {
    var badge = root.querySelector("[data-cm-classroom-pace]");
    var menuToggle = classroomMenu && classroomMenu.parentElement.querySelector("summary");
    if (!classroomSession) {
      if (badge) badge.remove();
      if (menuToggle) menuToggle.removeAttribute("aria-describedby");
      return;
    }
    var slide = parseInt((slides[idx] && slides[idx].index) || classroomSession.current_slide_index || 1, 10) || 1;
    if (classroomMenu) {
      if (!badge) {
        badge = document.createElement("div");
        badge.id = "nt-class-status";
        badge.setAttribute("data-cm-classroom-pace", "true");
        badge.append(document.createElement("strong"), document.createElement("span"));
        classroomMenu.prepend(badge);
        if (menuToggle) menuToggle.setAttribute("aria-describedby", badge.id);
      }
      var status = (classroomSlideApi ? "Teaching live" : "Following teacher") + " · Slide " + slide;
      var note = classroomSlideApi ? "Students follow your slides." : "Your answers are recorded.";
      if (badge.firstChild.textContent !== status) badge.firstChild.textContent = status;
      if (badge.lastChild.textContent !== note) badge.lastChild.textContent = note;
      return;
    }
    if (!badge) {
      badge = document.createElement("div");
      badge.setAttribute("data-cm-classroom-pace", "true");
      badge.className = "cm-classroom-pace";
      root.appendChild(badge);
    }
    badge.classList.toggle("is-controller", !!classroomSlideApi);
    badge.innerHTML = classroomSlideApi
      ? "<strong>Live Sync</strong><span>Slide " + slide + "</span>"
      : "<strong>Following</strong><span>Slide " + slide + "</span>";
  }

  function updateClassroomLiveBanner() {
    var banner = root.querySelector("[data-cm-classroom-live-banner]");
    if (!classroomSession) {
      if (banner) banner.remove();
      return;
    }
    if (!banner) {
      banner = document.createElement("div");
      banner.setAttribute("data-cm-classroom-live-banner", "true");
      banner.className = "cm-classroom-live-banner";
      var hero = root.querySelector(".np-cm-hero");
      if (hero && hero.parentNode) {
        hero.parentNode.insertBefore(banner, hero.nextSibling);
      } else {
        root.insertBefore(banner, root.firstChild);
      }
    }
    var isFollower = !classroomSlideApi;
    var title = classroomSession.title || "Live class";
    var slide = parseInt(classroomSession.current_slide_index, 10) || 1;
    banner.classList.toggle("is-controller", !isFollower);
    if (!banner.firstChild) banner.append(document.createElement("strong"), document.createElement("span"));
    banner.firstChild.textContent = isFollower ? "Live class active" : "Live class running";
    banner.lastChild.textContent = title + " · slide " + slide + (isFollower ? " · your answers are recorded" : "");
  }

  var classroomPollFailures = 0;
  var classroomPollInFlight = false;

  var inkLayerEl = null;
  var inkLatexLayerEl = null;
  var inkFormulaPadEl = null;
  var inkCanvasEl = null;
  var inkDockEl = null;
  var inkReaderEl = null;
  var inkCtx = null;
  var inkStrokes = [];
  var inkCurrentStroke = null;
  var inkDrawing = false;
  var inkColor = "#5b3df5";
  var inkTool = "pen";
  var inkSizeKey = "s";
  var inkEnabled = false;
  var inkExpanded = false;
  var inkCanDraw = false;
  var inkResizeObserver = null;
  var inkDpr = 1;
  var inkLaserCanvasEl = null;
  var inkLaserCtx = null;
  var inkEraserRingEl = null;
  var inkLaserPreviewEl = null;
  var inkLaserTrail = [];
  var inkLaserRaf = null;
  var inkLaserTrailMs = 360;
  var inkLaserMaxPts = 120;
  var inkLaserPos = null;
  var inkLaserSaveTimer = null;
  var inkRemoteLaserAt = null;
  var inkLaserDragging = false;
  var inkLaserPollTimer = null;
  var inkClearArmed = false;
  var inkClearArmTimer = null;
  var inkPendingStamp = null;
  var inkPendingLatex = null;
  var inkFormulaPlaceMode = false;
  var inkShapeToastTimer = null;
  var INK_DOCK_VERSION = "v11";
  var inkShape = "auto";
  var inkPointer = null;
  var inkErased = false;
  var inkFrame = 0;
  var inkBase = null;
  var inkLatexLast = [];
  var inkUser = document.getElementById("cm-lesson-meta-json")?.dataset.learningKey;
  var inkJournal = window.NpInkJournal({
    api: classroomInkApi, owner:isInkTeacher(),
    localKey:inkUser ? "np.ink.1:"+inkUser+":"+lessonSlug+":" : "",
    status:setInkStatus,
    busy:function(){return inkDrawing;},
    laser:function(laser){if(classroomSession){classroomSession.laser=laser;syncRemoteLaser(false);}},
    changed:function(list){
      inkStrokes=list;
      redrawInkCanvas();
      updateInkActionButtons();
      updateInkReaderBadge();
    }
  });
  var INK_PREFS_KEY = "np-cm-ink-prefs-v2";

  var INK_SIZES = { xs: 1.5, s: 2.6, m: 4.8, l: 9 };
  var INK_ERASER_RADIUS = { xs: 0.005, s: 0.009, m: 0.016, l: 0.032 };
  var INK_LASER_SCALE = { xs: 0.45, s: 0.7, m: 0.95, l: 1.3 };
  var INK_SIZE_LABELS = { xs: "Extra fine", s: "Fine", m: "Medium", l: "Bold" };
  var INK_TOOL_LABELS = {
    cursor: "Interact",
    pen: "Pen",
    smart: "Smart shapes",
    math: "Math ink",
    formula: "Formula pad",
    highlighter: "Highlight",
    laser: "Laser",
    eraser: "Eraser",
  };
  var INK_SIZE_ORDER = ["xs", "s", "m", "l"];
  var INK_ICON_SMART =
    '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M10 2l1.4 4.3H16l-3.7 2.7 1.4 4.3L10 10.6 6.3 13.3l1.4-4.3L4 6.3h4.6L10 2z" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/></svg>';
  var INK_ICON_MATH =
    '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4 16V4h12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M7 10h6M10 7v6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';
  var INK_ICON_PEN =
    '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4 16l1.2-4.2L14.5 2.7a1.2 1.2 0 011.7 0l1.1 1.1a1.2 1.2 0 010 1.7L7 14.8 4 16z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';
  var INK_ICON_HIGHLIGHTER =
    '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M5 15l2-6 8-2-2 8-6 2z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';
  var INK_ICON_LASER =
    '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M2.5 15.5L8 4l2.2 7.2L14 6l3.5 9.5" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/><circle cx="16.5" cy="15.5" r="1.75" fill="currentColor" opacity="0.9"/></svg>';
  var INK_ICON_ERASER =
    '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4 12l6-6 7 7-6 6H4v-7z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';
  var INK_ICON_UNDO =
    '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M6 7H14a4 4 0 010 8H9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M8 4L5 7l3 3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function inkSmart() {
    return window.NpInkSmart || null;
  }

  function showInkShapeToast(label) {
    if (!inkDockEl) return;
    var rail = inkDockEl.querySelector(".np-cm-ink-rail");
    if (!rail) return;
    var toast = rail.querySelector("[data-ink-shape-toast]");
    if (!toast) {
      toast = document.createElement("span");
      toast.className = "np-cm-ink-shape-toast";
      toast.setAttribute("data-ink-shape-toast", "true");
      var hint = rail.querySelector("[data-ink-hint]");
      if (hint) rail.insertBefore(toast, hint);
      else rail.appendChild(toast);
    }
    toast.textContent = label;
    toast.classList.add("is-visible");
    if (inkShapeToastTimer) window.clearTimeout(inkShapeToastTimer);
    inkShapeToastTimer = window.setTimeout(function () {
      toast.classList.remove("is-visible");
    }, 1400);
  }

  function shapeToastLabel(stroke) {
    if (!stroke || stroke.kind !== "shape") return "";
    var names = {
      circle: "Circle",
      line: "Line",
      triangle: "Triangle",
      rect: "Rectangle",
    };
    return (names[stroke.shape] || "Shape") + " ✓";
  }

  function inkWidthPx() {
    return INK_SIZES[inkSizeKey] || INK_SIZES.s;
  }

  function inkEraserRadius() {
    return INK_ERASER_RADIUS[inkSizeKey] || INK_ERASER_RADIUS.s;
  }

  function inkLaserScale() {
    return INK_LASER_SCALE[inkSizeKey] || INK_LASER_SCALE.s;
  }

  function loadInkPrefs() {
    try {
      var raw = localStorage.getItem(INK_PREFS_KEY);
      if (!raw) return;
      var prefs = JSON.parse(raw);
      if (prefs.color) inkColor = prefs.color;
      if (prefs.tool && INK_TOOL_LABELS[prefs.tool]) inkTool = prefs.tool;
      if (prefs.sizeKey && INK_SIZES[prefs.sizeKey]) inkSizeKey = prefs.sizeKey;
    } catch (e) {}
  }

  function saveInkPrefs() {
    try {
      localStorage.setItem(
        INK_PREFS_KEY,
        JSON.stringify({ color: inkColor, tool: inkTool, sizeKey: inkSizeKey })
      );
    } catch (e) {}
  }

  function stepInkSize(delta) {
    var idx = INK_SIZE_ORDER.indexOf(inkSizeKey);
    if (idx < 0) idx = 1;
    idx = Math.max(0, Math.min(INK_SIZE_ORDER.length - 1, idx + delta));
    inkSizeKey = INK_SIZE_ORDER[idx];
    if (inkDockEl) {
      inkDockEl.querySelectorAll("[data-ink-size]").forEach(function (b) {
        b.classList.toggle("is-active", b.getAttribute("data-ink-size") === inkSizeKey);
      });
    }
    saveInkPrefs();
    syncInkDockState();
  }

  function disarmInkClear(btn) {
    inkClearArmed = false;
    if (inkClearArmTimer) {
      window.clearTimeout(inkClearArmTimer);
      inkClearArmTimer = null;
    }
    if (!btn) return;
    btn.classList.remove("is-armed");
    btn.textContent = "Clear";
    btn.setAttribute("title", "Clear slide");
  }

  function armInkClear(btn) {
    if (!btn) return;
    inkClearArmed = true;
    btn.classList.add("is-armed");
    btn.textContent = "Confirm?";
    btn.setAttribute("title", "Click again to clear this slide for everyone");
    if (inkClearArmTimer) window.clearTimeout(inkClearArmTimer);
    inkClearArmTimer = window.setTimeout(function () {
      disarmInkClear(btn);
    }, 3500);
  }

  function isInkTeacher() {
    return !!classroomSlideApi;
  }

  function selectInkPage(){
    if(!slides[idx])return;
    inkJournal.select(classroomSession?.id || null,Number(slides[idx].index));
  }

  function cancelInkGesture() {
    if (inkFrame) cancelAnimationFrame(inkFrame);
    inkFrame=0;
    if(inkErased)inkJournal.change(inkStrokes);
    inkErased=false;
    inkDrawing=false;
    inkLaserDragging=false;
    inkPointer=null;
    inkPendingLatex=null;
    inkFormulaPlaceMode=false;
    inkPendingStamp=null;
    inkDockEl?.querySelectorAll("[data-ink-stamp]").forEach(b=>b.classList.remove("is-active"));
    inkBase=null;
    inkCurrentStroke=null;
    hideEraserRing();
    if(inkDockEl)disarmInkClear(inkDockEl.querySelector("[data-ink-clear]"));
  }

  function toggleInkToolbar() {
    if (!isInkTeacher()) return;
    updateInkDock();
    if(inkExpanded){
      inkDockEl.querySelector("[data-ink-collapse]").click();
      return;
    }
    inkExpanded = true;
    if (inkExpanded) {
      inkEnabled = true;
      ensureInkLayer();
    }
    syncInkDockState();
  }

  function openInkForTeaching(options) {
    options = options || {};
    if (!isInkTeacher()) return;
    updateInkDock();
    inkExpanded = true;
    inkEnabled = true;
    if (options.tool) inkTool = options.tool;
    if (options.sizeKey) inkSizeKey = options.sizeKey;
    if (inkDockEl) {
      inkDockEl.querySelectorAll("[data-ink-tool]").forEach(function (b) {
        b.classList.toggle("is-active", b.getAttribute("data-ink-tool") === inkTool);
      });
      inkDockEl.querySelectorAll("[data-ink-color]").forEach(function (b) {
        b.classList.toggle("is-active", b.getAttribute("data-ink-color") === inkColor);
      });
      inkDockEl.querySelectorAll("[data-ink-size]").forEach(function (b) {
        b.classList.toggle("is-active", b.getAttribute("data-ink-size") === inkSizeKey);
      });
    }
    saveInkPrefs();
    ensureInkLayer();
    updateInkToolHint();
    syncInkDockState();
    window.requestAnimationFrame(resizeInkCanvas);
  }

  function inkStrokeStyle(color, tool) {
    if (tool === "highlighter") {
      return { color: color, width: inkWidthPx() * 2.4, alpha: 0.38, tool: "highlighter" };
    }
    if (tool === "smart" || tool === "math") {
      return { color: color, width: inkWidthPx() * 1.05, alpha: 1, tool: tool };
    }
    return { color: color, width: inkWidthPx(), alpha: 1, tool: "pen" };
  }

  function updateInkToolHint() {
    if (!inkDockEl) return;
    var rail = inkDockEl.querySelector(".np-cm-ink-rail");
    if (rail) {
      rail.setAttribute(
        "data-ink-mode",
        inkTool === "laser" ? "laser" : inkTool === "eraser" ? "eraser" : "draw"
      );
    }
    var hintEl = inkDockEl.querySelector("[data-ink-hint]");
    if (hintEl) {
      var extra = "";
      if (inkTool === "smart") extra = " — draw ○ △ □";
      if (inkTool === "math") {
        extra = inkPendingStamp
          ? " — tap slide to place " + inkPendingStamp
          : inkPendingLatex
            ? " — tap slide to place formula"
            : " — symbols, fraction bars, or open ƒx pad";
      }
      if (inkFormulaPlaceMode) extra = " — tap slide to place formula";
      hintEl.textContent =
        (INK_TOOL_LABELS[inkTool] || "Pen") +
        " · " +
        (INK_SIZE_LABELS[inkSizeKey] || "Fine") +
        extra;
    }
    window.NpTeach.sync(inkDockEl,{placement:inkPendingLatex||inkPendingStamp,live:!!classroomSession,tool:inkTool,size:inkSizeKey,color:inkColor,shape:inkShape,open:inkExpanded});
    var mathRow = inkDockEl.querySelector("[data-ink-math-row]");
    if (mathRow) {
      mathRow.hidden = inkTool !== "math";
    }
  }

  function renderLatexOverlays() {
    if (!inkLatexLayerEl || !slideEl) return;
    var latexStrokes = inkStrokes.filter(function (s) { return s && s.kind === "latex" && s.latex; });
    if(inkLatexLast.length===latexStrokes.length && latexStrokes.every((s,i)=>inkLatexLast[i]===s)
      && Number(inkLatexLayerEl.dataset.height)===slideEl.offsetHeight && Number(inkLatexLayerEl.dataset.width)===slideEl.offsetWidth)return;
    inkLatexLast=latexStrokes;
    inkLatexLayerEl.dataset.height=slideEl.offsetHeight;
    inkLatexLayerEl.dataset.width=slideEl.offsetWidth;
    if(inkLatexLayerEl.firstChild)window.MathJax?.typesetClear?.([inkLatexLayerEl]);
    inkLatexLayerEl.replaceChildren();
    if (!latexStrokes.length) return;
    latexStrokes.forEach(function (stroke, idx) {
      var el = document.createElement("div");
      el.className = "np-cm-ink-latex-stamp";
      el.style.left = String(stroke.x * 100) + "%";
      el.style.top = String(stroke.y * 100) + "%";
      el.style.color = stroke.color || inkColor;
      el.style.fontSize = Math.max(14, (stroke.size || 0.038) * slideEl.offsetHeight) + "px";
      el.style.whiteSpace = "nowrap";
      el.style.maxWidth = Math.max(120, slideEl.offsetWidth * 0.55) + "px";
      el.setAttribute("data-latex-idx", String(idx));
      el.textContent = "\\(" + stroke.latex + "\\)";
      inkLatexLayerEl.appendChild(el);
    });
    if (window.MathJax && window.MathJax.typesetPromise) {
      window.MathJax.typesetPromise([inkLatexLayerEl]).then(function(){
        const w=inkLatexLayerEl.clientWidth,h=inkLatexLayerEl.clientHeight;
        if(!w||!h)return;
        for(const el of inkLatexLayerEl.children){
          const stroke=latexStrokes[Number(el.dataset.latexIdx)];
          if(!stroke||!el.querySelector("mjx-container")||inkLatexLast!==latexStrokes)continue;
          const width=el.scrollWidth,height=el.offsetHeight;
          const zoom=Math.min(1,(w-16)/Math.max(1,width),(h-12)/Math.max(1,height));
          const dx=width*zoom/2+6,dy=height*zoom/2+5;
          el.style.width=width+"px";el.style.maxWidth="none";
          el.style.transform="translate(-50%,-50%) scale("+zoom+")";
          el.style.left=Math.max(dx,Math.min(w-dx,w*stroke.x))+"px";
          el.style.top=Math.max(dy,Math.min(h-dy,h*stroke.y))+"px";
        }
      }).catch(function () {});
    }
  }

  function openFormulaPad() {
    ensureFormulaPad();
    if (!inkFormulaPadEl) return;
    inkFormulaPadEl.hidden = false;
    inkExpanded = true;
    inkEnabled = true;
    var input = inkFormulaPadEl.querySelector("[data-formula-input]");
    if (input) {
      input.focus();
      updateFormulaPreview(input.value);
    }
  }

  function closeFormulaPad() {
    if (inkFormulaPadEl) inkFormulaPadEl.hidden = true;
    inkFormulaPlaceMode = false;
    inkPendingLatex = null;
    syncInkDockState();
  }

  function ensureFormulaPad() {
    if (inkFormulaPadEl || !root) return;
    var smart = inkSmart();
    var keysHtml = "";
    if (smart && smart.FORMULA_KEYS) {
      smart.FORMULA_KEYS.forEach(function (k) {
        keysHtml +=
          '<button type="button" class="np-cm-formula-key" data-formula-insert="' +
          k.insert.replace(/"/g, "&quot;") +
          '">' +
          k.label +
          "</button>";
      });
    }
    inkFormulaPadEl = document.createElement("div");
    inkFormulaPadEl.className = "np-cm-formula-pad";
    inkFormulaPadEl.hidden = true;
    inkFormulaPadEl.innerHTML =
      '<div class="np-cm-formula-pad-head" data-formula-drag-handle title="Drag to move">' +
      '<span class="np-cm-formula-pad-grip" aria-hidden="true">⋮⋮</span>' +
      '<strong>ƒx Formula pad</strong>' +
      '<button type="button" class="np-cm-formula-pad-close" data-formula-close aria-label="Close">×</button>' +
      "</div>" +
      '<p class="np-cm-formula-pad-lead">Type like Desmos — <code>Enter</code> for new line, <code>Ctrl+Enter</code> to place.</p>' +
      '<textarea class="np-cm-formula-input" data-formula-input rows="4" placeholder="Line 1: y = mx + b&#10;Line 2: \\frac{a}{b}" spellcheck="false" autocomplete="off"></textarea>' +
      '<div class="np-cm-formula-preview" data-formula-preview></div>' +
      '<div class="np-cm-formula-keys">' +
      keysHtml +
      "</div>" +
      '<div class="np-cm-formula-actions">' +
      '<button type="button" class="np-cm-formula-place" data-formula-place>Place on slide</button>' +
      "</div>";
    root.appendChild(inkFormulaPadEl);
    bindFormulaPadEvents();
  }

  function updateFormulaPreview(raw) {
    if (!inkFormulaPadEl) return;
    var preview = inkFormulaPadEl.querySelector("[data-formula-preview]");
    var input = inkFormulaPadEl.querySelector("[data-formula-input]");
    if (!preview) return;
    var smart = inkSmart();
    var latex = smart && smart.normalizeLatexInput ? smart.normalizeLatexInput(raw || (input && input.value) || "") : (raw || "");
    if (!latex) {
      preview.innerHTML = '<span class="np-cm-formula-preview-empty">Preview appears here</span>';
      return;
    }
    preview.innerHTML = "\\(" + latex + "\\)";
    if (window.MathJax && window.MathJax.typesetPromise) {
      window.MathJax.typesetPromise([preview]).catch(function () {});
    }
  }

  function bindFormulaPadEvents() {
    if (!inkFormulaPadEl || inkFormulaPadEl.getAttribute("data-bound") === "1") return;
    inkFormulaPadEl.setAttribute("data-bound", "1");
    var input = inkFormulaPadEl.querySelector("[data-formula-input]");
    var closeBtn = inkFormulaPadEl.querySelector("[data-formula-close]");
    var placeBtn = inkFormulaPadEl.querySelector("[data-formula-place]");
    if (input) {
      input.addEventListener("input", function () {
        updateFormulaPreview(input.value);
      });
      input.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter" && (ev.metaKey || ev.ctrlKey)) {
          ev.preventDefault();
          armFormulaPlacement();
        }
      });
    }
    if (closeBtn) closeBtn.addEventListener("click", closeFormulaPad);
    if (placeBtn) placeBtn.addEventListener("click", armFormulaPlacement);
    bindFormulaPadDrag();
    inkFormulaPadEl.querySelectorAll("[data-formula-insert]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (!input) return;
        var insert = btn.getAttribute("data-formula-insert") || "";
        var start = input.selectionStart || input.value.length;
        var end = input.selectionEnd || start;
        input.value = input.value.slice(0, start) + insert + input.value.slice(end);
        input.focus();
        input.selectionStart = input.selectionEnd = start + insert.length;
        updateFormulaPreview(input.value);
      });
    });
  }

  function bindFormulaPadDrag() {
    if (!inkFormulaPadEl) return;
    var handle = inkFormulaPadEl.querySelector("[data-formula-drag-handle]");
    if (!handle || handle.getAttribute("data-drag-bound") === "1") return;
    handle.setAttribute("data-drag-bound", "1");
    var dragging = false;
    var offsetX = 0;
    var offsetY = 0;

    function onMove(e) {
      if (!dragging || !inkFormulaPadEl) return;
      var x = e.clientX - offsetX;
      var y = e.clientY - offsetY;
      var padW = inkFormulaPadEl.offsetWidth;
      var padH = inkFormulaPadEl.offsetHeight;
      x = Math.max(8, Math.min(window.innerWidth - padW - 8, x));
      y = Math.max(8, Math.min(window.innerHeight - padH - 8, y));
      inkFormulaPadEl.style.left = x + "px";
      inkFormulaPadEl.style.top = y + "px";
    }

    function onUp(e) {
      if (!dragging) return;
      dragging = false;
      inkFormulaPadEl.classList.remove("is-dragging");
      handle.classList.remove("is-dragging");
      try { handle.releasePointerCapture(e.pointerId); } catch (err) {}
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    }

    handle.addEventListener("pointerdown", function (e) {
      if (e.target.closest("[data-formula-close]")) return;
      dragging = true;
      var rect = inkFormulaPadEl.getBoundingClientRect();
      inkFormulaPadEl.style.bottom = "auto";
      inkFormulaPadEl.style.transform = "none";
      inkFormulaPadEl.style.left = rect.left + "px";
      inkFormulaPadEl.style.top = rect.top + "px";
      offsetX = e.clientX - rect.left;
      offsetY = e.clientY - rect.top;
      inkFormulaPadEl.classList.add("is-dragging");
      handle.classList.add("is-dragging");
      handle.setPointerCapture(e.pointerId);
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      e.preventDefault();
    });
  }

  function armFormulaPlacement() {
    var input = inkFormulaPadEl && inkFormulaPadEl.querySelector("[data-formula-input]");
    var smart = inkSmart();
    if (!input || !smart || !smart.normalizeLatexInput) return;
    var latex = smart.normalizeLatexInput(input.value);
    if (!latex) return;
    beginFormulaPlacement(latex);
  }

  function beginFormulaPlacement(latex) {
    if(!isInkTeacher()||!latex||latex.length>500)return false;
    if(!inkExpanded)openInkForTeaching({tool:"math"});
    inkPendingLatex = latex;
    inkPendingStamp = null;
    inkFormulaPlaceMode = true;
    inkTool = "math";
    inkEnabled = true;
    if (inkDockEl) {
      inkDockEl.querySelectorAll("[data-ink-tool]").forEach(function (b) {
        b.classList.toggle("is-active", b.getAttribute("data-ink-tool") === "math");
      });
      inkDockEl.querySelectorAll("[data-ink-stamp]").forEach(function (b) {
        b.classList.remove("is-active");
      });
    }
    updateInkToolHint();
    syncInkDockState();
    if (inkFormulaPadEl) inkFormulaPadEl.hidden = true;
    return true;
  }

  function placeLatexStamp(pt, latex) {
    var smart = inkSmart();
    if (!smart || !smart.createLatexStamp || !latex) return;
    inkStrokes.push(smart.createLatexStamp(latex, pt[0], pt[1], inkColor, 0.042));
    inkPendingLatex = null;
    inkFormulaPlaceMode = false;
    redrawInkCanvas();
    scheduleInkSave();
    updateInkActionButtons();
    updateInkToolHint();
    syncInkDockState();
  }

  function ensureInkLayer() {
    if (!slideEl) return;
    if (!inkLayerEl) {
      inkLayerEl = document.createElement("div");
      inkLayerEl.className = "np-cm-ink-layer";
      inkLayerEl.setAttribute("data-cm-ink-layer", "true");
      inkCanvasEl = document.createElement("canvas");
      inkCanvasEl.className = "np-cm-ink-canvas";
      inkCanvasEl.setAttribute("data-cm-ink-canvas", "true");
      inkLayerEl.appendChild(inkCanvasEl);
      inkLatexLayerEl = document.createElement("div");
      inkLatexLayerEl.className = "np-cm-ink-latex-layer";
      inkLatexLayerEl.setAttribute("data-cm-ink-latex-layer", "true");
      inkLayerEl.appendChild(inkLatexLayerEl);
      slideEl.appendChild(inkLayerEl);
      inkCtx = inkCanvasEl.getContext("2d");
      window.addEventListener("resize", resizeInkCanvas);
      if (stageEl) stageEl.addEventListener("scroll", resizeInkCanvas, { passive: true });
      if (window.ResizeObserver && slideEl) {
        inkResizeObserver = new ResizeObserver(resizeInkCanvas);
        inkResizeObserver.observe(slideEl);
      }
      bindInkPointerEvents();
    } else if (!inkLatexLayerEl) {
      inkLatexLayerEl = document.createElement("div");
      inkLatexLayerEl.className = "np-cm-ink-latex-layer";
      inkLatexLayerEl.setAttribute("data-cm-ink-latex-layer", "true");
      inkLayerEl.appendChild(inkLatexLayerEl);
    }
    ensureLaserCanvas();
    ensureEraserRing();
    ensureLaserPreview();
    updateInkDock();
    resizeInkCanvas();
  }

  function ensureLaserCanvas() {
    if (!inkLayerEl) return;
    if (!inkLaserCanvasEl) {
      inkLaserCanvasEl = document.createElement("canvas");
      inkLaserCanvasEl.className = "np-cm-laser-canvas";
      inkLaserCanvasEl.setAttribute("data-cm-laser-canvas", "true");
      inkLayerEl.appendChild(inkLaserCanvasEl);
      inkLaserCtx = inkLaserCanvasEl.getContext("2d");
    }
  }

  function ensureLaserPreview() {
    if (!inkLayerEl) return;
    if (!inkLaserPreviewEl) {
      inkLaserPreviewEl = document.createElement("div");
      inkLaserPreviewEl.className = "np-cm-laser-preview";
      inkLaserPreviewEl.setAttribute("data-cm-laser-preview", "true");
      inkLaserPreviewEl.innerHTML =
        '<span class="np-cm-laser-preview-ring" aria-hidden="true"></span>' +
        '<span class="np-cm-laser-preview-core" aria-hidden="true"></span>';
      inkLaserPreviewEl.hidden = true;
      inkLayerEl.appendChild(inkLaserPreviewEl);
    }
  }

  function moveLaserPreview(pt) {
    ensureLaserPreview();
    if (!inkLaserPreviewEl || !pt) return;
    inkLaserPreviewEl.hidden = false;
    inkLaserPreviewEl.style.setProperty("--laser-x", String(pt[0] * 100) + "%");
    inkLaserPreviewEl.style.setProperty("--laser-y", String(pt[1] * 100) + "%");
    inkLaserPreviewEl.style.setProperty("--laser-sc", String(inkLaserScale()));
    inkLaserPreviewEl.classList.toggle("is-drawing", !!inkLaserDragging);
  }

  function hideLaserPreview() {
    if (inkLaserPreviewEl) inkLaserPreviewEl.hidden = true;
  }

  function ensureEraserRing() {
    if (!inkLayerEl) return;
    if (!inkEraserRingEl) {
      inkEraserRingEl = document.createElement("div");
      inkEraserRingEl.className = "np-cm-eraser-ring";
      inkEraserRingEl.setAttribute("data-cm-eraser-ring", "true");
      inkEraserRingEl.hidden = true;
      inkLayerEl.appendChild(inkEraserRingEl);
    }
  }

  function resizeLaserCanvas() {
    if (!inkLaserCanvasEl || !slideEl || !inkLaserCtx) return;
    var cssW = slideEl.offsetWidth;
    var cssH = slideEl.offsetHeight;
    if (!cssW || !cssH) return;
    var bufW = Math.max(1, Math.round(cssW * inkDpr));
    var bufH = Math.max(1, Math.round(cssH * inkDpr));
    inkLaserCanvasEl.style.width = cssW + "px";
    inkLaserCanvasEl.style.height = cssH + "px";
    if (inkLaserCanvasEl.width !== bufW || inkLaserCanvasEl.height !== bufH) {
      inkLaserCanvasEl.width = bufW;
      inkLaserCanvasEl.height = bufH;
    }
  }

  function pruneLaserTrail(now) {
    inkLaserTrail = inkLaserTrail.filter(function (p) {
      return now - p.t < inkLaserTrailMs;
    });
    if (inkLaserTrail.length > inkLaserMaxPts) {
      inkLaserTrail = inkLaserTrail.slice(-inkLaserMaxPts);
    }
  }

  function pushLaserTrailPoint(pt) {
    if (!pt) return;
    var now = performance.now();
    inkLaserPos = [pt[0], pt[1]];
    var last = inkLaserTrail.length ? inkLaserTrail[inkLaserTrail.length - 1] : null;
    if (last && Math.hypot((pt[0] - last.x) * slideEl.offsetWidth,
                            (pt[1] - last.y) * slideEl.offsetHeight) < 1.25) return;
    inkLaserTrail.push({ x: pt[0], y: pt[1], t: now });
    pruneLaserTrail(now);
    ensureLaserLoop();
  }

  function laserTrailForPublish() {
    return inkLaserTrail.slice(-14).map(function (p) {
      return [Math.round(p.x * 1000) / 1000, Math.round(p.y * 1000) / 1000];
    });
  }

  function drawLaserHead(ctx, p, life, w, h) {
    if (!p || life <= 0) return;
    var sc = inkLaserScale();
    var x = p.x * w;
    var y = p.y * h;
    var r = (2 + life * 1.5) * inkDpr * sc;
    var glow = ctx.createRadialGradient(x, y, 0, x, y, r * 2.4);
    glow.addColorStop(0, "rgba(255, 255, 255, " + (0.9 * life) + ")");
    glow.addColorStop(0.35, "rgba(255, 90, 70, " + (0.45 * life) + ")");
    glow.addColorStop(1, "rgba(255, 40, 40, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255," + (0.88 * life) + ")";
    ctx.beginPath();
    ctx.arc(x, y, r * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawLaserTrailSegment(ctx, p0, p1, life, w, h) {
    if (life <= 0) return;
    var sc = inkLaserScale();
    var x0 = p0.x * w;
    var y0 = p0.y * h;
    var x1 = p1.x * w;
    var y1 = p1.y * h;
    var alpha = life * life;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(255, 45, 45, " + (alpha * 0.18) + ")";
    ctx.lineWidth = (6 + life * 4) * inkDpr * sc;
    ctx.shadowColor = "rgba(255, 60, 60, " + (alpha * 0.4) + ")";
    ctx.shadowBlur = 8 * inkDpr * life * sc;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(255, 180, 120, " + (alpha * 0.5) + ")";
    ctx.lineWidth = (2.5 + life * 2) * inkDpr * sc;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255, 255, 255, " + (alpha * 0.82) + ")";
    ctx.lineWidth = (1 + life * 1.2) * inkDpr * sc;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.restore();
  }

  function drawLaserTrailFrame() {
    if (!inkLaserCtx || !inkLaserCanvasEl) return;
    var now = performance.now();
    pruneLaserTrail(now);
    var w = inkLaserCanvasEl.width;
    var h = inkLaserCanvasEl.height;
    inkLaserCtx.setTransform(1, 0, 0, 1, 0, 0);
    inkLaserCtx.clearRect(0, 0, w, h);
    var pts = inkLaserTrail;
    if (!pts.length) return;
    if (pts.length === 1) {
      var loneLife = 1 - (now - pts[0].t) / inkLaserTrailMs;
      drawLaserHead(inkLaserCtx, pts[0], Math.max(0, loneLife), w, h);
      return;
    }
    for (var i = 1; i < pts.length; i++) {
      var life = 1 - (now - pts[i].t) / inkLaserTrailMs;
      drawLaserTrailSegment(inkLaserCtx, pts[i - 1], pts[i], Math.max(0, life), w, h);
    }
    var head = pts[pts.length - 1];
    var headLife = 1 - (now - head.t) / inkLaserTrailMs;
    drawLaserHead(inkLaserCtx, head, Math.max(0, headLife), w, h);
  }

  function tickLaserTrail() {
    inkLaserRaf = null;
    drawLaserTrailFrame();
    var now = performance.now();
    pruneLaserTrail(now);
    if (inkLaserTrail.length) {
      inkLaserRaf = window.requestAnimationFrame(tickLaserTrail);
    }
  }

  function ensureLaserLoop() {
    if (!inkLaserRaf) inkLaserRaf = window.requestAnimationFrame(tickLaserTrail);
  }

  function clearLaserTrail(immediate) {
    if (inkLaserRaf) {
      window.cancelAnimationFrame(inkLaserRaf);
      inkLaserRaf = null;
    }
    if (immediate) {
      inkLaserTrail = [];
      inkLaserPos = null;
      if (inkLaserCtx && inkLaserCanvasEl) {
        inkLaserCtx.clearRect(0, 0, inkLaserCanvasEl.width, inkLaserCanvasEl.height);
      }
      return;
    }
    ensureLaserLoop();
  }

  function scheduleLaserPublish(active) {
    if (!classroomInkApi || !classroomSlideApi || !classroomSession) return;
    if (inkLaserSaveTimer) window.clearTimeout(inkLaserSaveTimer);
    inkLaserSaveTimer = window.setTimeout(function () {
      publishLaserState(active);
    }, 28);
  }

  function publishLaserState(active) {
    if (!classroomInkApi || !classroomSession) return;
    var slide = slides[idx];
    if (!slide) return;
    fetch(classroomInkApi, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slide_index: parseInt(slide.index, 10),
        session_id:classroomSession.id,
        laser: {
          active: !!active,
          x: active && inkLaserPos ? inkLaserPos[0] : null,
          y: active && inkLaserPos ? inkLaserPos[1] : null,
          trail: active ? laserTrailForPublish() : [],
        },
      }),
    }).catch(function () {});
  }

  function ingestRemoteLaser(laser) {
    if (!laser) {
      clearLaserTrail(true);
      return;
    }
    var slide = slides[idx];
    if (!slide) return;
    var slideIndex = parseInt(slide.index, 10);
    if (!laser.active || parseInt(laser.slide_index, 10) !== slideIndex) {
      clearLaserTrail(true);
      return;
    }
    ensureInkLayer();
    var now = performance.now();
    var trail = Array.isArray(laser.trail) ? laser.trail : [];
    if (trail.length >= 2) {
      inkLaserTrail = trail.map(function (p, i) {
        return {
          x: Number(p[0]),
          y: Number(p[1]),
          t: now - (trail.length - 1 - i) * 24,
        };
      });
      inkLaserPos = [inkLaserTrail[inkLaserTrail.length - 1].x, inkLaserTrail[inkLaserTrail.length - 1].y];
      ensureLaserLoop();
      return;
    }
    if (laser.x != null && laser.y != null) {
      pushLaserTrailPoint([Number(laser.x), Number(laser.y)]);
    }
  }

  function syncRemoteLaser(force) {
    if (!classroomSession || classroomSlideApi) return;
    var laser = classroomSession.laser || null;
    if (!force && laser && laser.updated_at && laser.updated_at === inkRemoteLaserAt && !laser.active) {
      clearLaserTrail(true);
      return;
    }
    inkRemoteLaserAt = laser ? laser.updated_at || null : null;
    ingestRemoteLaser(laser);
  }

  function startLaserPoll() {
    if (inkLaserPollTimer || classroomSlideApi || !classroomInkApi) return;
    inkLaserPollTimer = window.setInterval(pollRemoteLaser, 100);
  }

  function stopLaserPoll() {
    if (inkLaserPollTimer) window.clearInterval(inkLaserPollTimer);
    inkLaserPollTimer = null;
  }

  function pollRemoteLaser() {
    if (!classroomInkApi || !classroomSession || classroomSlideApi) return;
    var slide = slides[idx];
    if (!slide) return;
    fetch(
      classroomInkApi + "?slide_index=" + encodeURIComponent(slide.index) + "&fields=laser",
      { credentials: "same-origin" }
    )
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || !data.ok || !data.laser) return;
        classroomSession.laser = data.laser;
        syncRemoteLaser(false);
      })
      .catch(function () {});
  }

  function moveEraserRing(pt) {
    ensureEraserRing();
    if (!inkEraserRingEl || !pt) return;
    var radiusPx = Math.max(8, inkEraserRadius() * (slideEl ? slideEl.offsetWidth : 400));
    inkEraserRingEl.hidden = false;
    inkEraserRingEl.style.setProperty("--eraser-x", String(pt[0] * 100) + "%");
    inkEraserRingEl.style.setProperty("--eraser-y", String(pt[1] * 100) + "%");
    inkEraserRingEl.style.setProperty("--eraser-r", String(radiusPx) + "px");
  }

  function hideEraserRing() {
    if (inkEraserRingEl) inkEraserRingEl.hidden = true;
  }

  function buildInkDockHtml() {
    var smart = inkSmart();
    var mathBtns = "";
    if (smart && smart.MATH_STAMPS) {
      smart.MATH_STAMPS.forEach(function (item) {
        mathBtns +=
          '<button type="button" class="np-cm-ink-math-btn" data-ink-stamp="' +
          item.t.replace(/"/g, "&quot;") +
          '" title="' +
          item.label +
          '">' +
          item.t +
          "</button>";
      });
    }
    return (
      '<div class="np-cm-ink-rail-wrap">' +
      '<div class="np-cm-ink-rail">' +
      '<div class="np-cm-ink-rail-group np-cm-ink-rail-group--tools">' +
      '<button type="button" class="np-cm-ink-chip is-active" data-ink-tool="pen" title="Pro pen (smooth ink)">' + INK_ICON_PEN + "</button>" +
      '<button type="button" class="np-cm-ink-chip np-cm-ink-chip--smart" data-ink-tool="smart" title="Smart shapes (M) — circle, triangle, line">' + INK_ICON_SMART + "</button>" +
      '<button type="button" class="np-cm-ink-chip np-cm-ink-chip--math" data-ink-tool="math" title="Math ink (G) — symbols &amp; fraction bars">' + INK_ICON_MATH + "</button>" +
      '<button type="button" class="np-cm-ink-chip" data-ink-tool="highlighter" title="Highlighter">' + INK_ICON_HIGHLIGHTER + "</button>" +
      '<button type="button" class="np-cm-ink-chip np-cm-ink-chip--laser" data-ink-tool="laser" title="Laser (L) — hover to aim, drag for beam">' + INK_ICON_LASER + "</button>" +
      '<button type="button" class="np-cm-ink-chip" data-ink-tool="eraser" title="Eraser (E)">' + INK_ICON_ERASER + "</button>" +
      "</div>" +
      '<span class="np-cm-ink-rail-vsep" aria-hidden="true"></span>' +
      '<div class="np-cm-ink-rail-group np-cm-ink-rail-group--colors">' +
      '<button type="button" class="np-cm-ink-swatch is-active" data-ink-color="#5b3df5" aria-label="Purple"></button>' +
      '<button type="button" class="np-cm-ink-swatch" data-ink-color="#ef4444" aria-label="Red"></button>' +
      '<button type="button" class="np-cm-ink-swatch" data-ink-color="#2563eb" aria-label="Blue"></button>' +
      '<button type="button" class="np-cm-ink-swatch" data-ink-color="#059669" aria-label="Green"></button>' +
      '<button type="button" class="np-cm-ink-swatch" data-ink-color="#1e293b" aria-label="Black"></button>' +
      "</div>" +
      '<span class="np-cm-ink-rail-vsep" aria-hidden="true"></span>' +
      '<div class="np-cm-ink-rail-group np-cm-ink-rail-group--sizes">' +
      '<button type="button" class="np-cm-ink-size-btn" data-ink-size="xs" title="Extra fine"><i></i></button>' +
      '<button type="button" class="np-cm-ink-size-btn is-active" data-ink-size="s" title="Fine"><i></i></button>' +
      '<button type="button" class="np-cm-ink-size-btn" data-ink-size="m" title="Medium"><i></i></button>' +
      '<button type="button" class="np-cm-ink-size-btn" data-ink-size="l" title="Bold"><i></i></button>' +
      "</div>" +
      '<span class="np-cm-ink-rail-hint" data-ink-hint aria-live="polite">Pen · Fine</span>' +
      '<span class="np-cm-ink-rail-vsep" aria-hidden="true"></span>' +
      '<div class="np-cm-ink-rail-group np-cm-ink-rail-group--edit">' +
      '<button type="button" class="np-cm-ink-chip" data-ink-undo title="Undo (U)" disabled>' + INK_ICON_UNDO + "</button>" +
      '<button type="button" class="np-cm-ink-chip np-cm-ink-chip--clear" data-ink-clear title="Clear slide">Clear</button>' +
      "</div>" +
      '<span class="np-cm-ink-sync is-synced" data-ink-status title="Ready">' +
      '<span class="np-cm-ink-sync-dot"></span></span>' +
      '<button type="button" class="np-cm-ink-rail-close" data-ink-collapse title="Close (Shift+P)" aria-label="Close pen toolbar">×</button>' +
      "</div>" +
      '<div class="np-cm-ink-math-row" data-ink-math-row hidden>' +
      '<button type="button" class="np-cm-ink-formula-open" data-ink-formula-open title="Formula pad (F) — Desmos-style LaTeX">ƒx</button>' +
      mathBtns +
      "</div>" +
      "</div>"
    );
  }
  function ensureInkCompactButton() {
    if (!inkCompactSlot) return null;
    var btn = inkCompactSlot.querySelector("[data-ink-compact-toggle]");
    if (!btn) {
      btn = document.createElement("button");
      btn.type = "button";
      btn.className = "np-cm-ink-compact";
      btn.setAttribute("data-ink-compact-toggle", "true");
      btn.setAttribute("aria-pressed", "false");
      btn.title = "Open live pen (Shift+P) — works before Live Class starts";
      btn.innerHTML = INK_ICON_PEN;
      btn.addEventListener("click", function () {
        toggleInkToolbar();
      });
      inkCompactSlot.appendChild(btn);
    }
    return btn;
  }

  function bindInkDockEvents() {
    if (!inkDockEl || inkDockEl.getAttribute("data-cm-ink-bound") === "1") return;
    inkDockEl.setAttribute("data-cm-ink-bound", "1");

    var collapseBtn = inkDockEl.querySelector("[data-ink-collapse]");
    if (collapseBtn) {
      collapseBtn.addEventListener("click", function () {
        disarmInkClear(inkDockEl.querySelector("[data-ink-clear]"));
        inkExpanded = false;
        inkEnabled = false;
        cancelInkGesture();
        closeFormulaPad();
        redrawInkCanvas();
        publishLaserState(false);
        clearLaserTrail(true);
        hideLaserPreview();
        hideEraserRing();
        syncInkDockState();
      });
    }

    inkDockEl.querySelectorAll("[data-ink-tool]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if(inkDrawing) return;
        inkTool = btn.getAttribute("data-ink-tool") || "pen";
        if(inkTool!=="math")closeFormulaPad();
        inkPendingStamp = null;
        inkPendingLatex = null;
        inkFormulaPlaceMode = false;
        inkDockEl.querySelectorAll("[data-ink-stamp]").forEach(function (b) {
          b.classList.remove("is-active");
        });
        inkDockEl.querySelectorAll("[data-ink-tool]").forEach(function (b) {
          b.classList.toggle("is-active", b === btn);
        });
        if (inkTool === "laser") {
          inkEnabled = true;
          hideEraserRing();
          clearLaserTrail(true);
        } else {
          hideLaserPreview();
        }
        inkEnabled = inkTool!=="cursor";
        if (inkTool !== "laser") {
          publishLaserState(false);
          clearLaserTrail(true);
        }
        updateInkToolHint();
        syncInkDockState();
        saveInkPrefs();
      });
    });

    inkDockEl.querySelectorAll("[data-ink-stamp]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var sym = btn.getAttribute("data-ink-stamp") || "";
        if (inkPendingStamp === sym) {
          inkPendingStamp = null;
          btn.classList.remove("is-active");
        } else {
          inkPendingStamp = sym;
          inkPendingLatex = null;
          inkFormulaPlaceMode = false;
          inkDockEl.querySelectorAll("[data-ink-stamp]").forEach(function (b) {
            b.classList.toggle("is-active", b === btn);
          });
          inkTool = "math";
          inkEnabled = true;
          inkDockEl.querySelectorAll("[data-ink-tool]").forEach(function (b) {
            b.classList.toggle("is-active", b.getAttribute("data-ink-tool") === "math");
          });
        }
        updateInkToolHint();
        syncInkDockState();
      });
    });

    var formulaOpenBtn = inkDockEl.querySelector("[data-ink-formula-open]");
    if (formulaOpenBtn) {
      formulaOpenBtn.addEventListener("click", function () {
        inkTool = "math";
        inkEnabled = true;
        inkDockEl.querySelectorAll("[data-ink-tool]").forEach(function (b) {
          b.classList.toggle("is-active", b.getAttribute("data-ink-tool") === "math");
        });
        openFormulaPad();
        updateInkToolHint();
        syncInkDockState();
      });
    }

    inkDockEl.querySelectorAll("[data-ink-color]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        inkColor = btn.getAttribute("data-ink-color") || "#ef4444";
        inkDockEl.querySelectorAll("[data-ink-color]").forEach(function (b) {
          b.classList.toggle("is-active", b === btn);
        });
        if (inkTool === "eraser" || inkTool === "laser") {
          inkTool = "pen";
          inkDockEl.querySelectorAll("[data-ink-tool]").forEach(function (b) {
            b.classList.toggle("is-active", b.getAttribute("data-ink-tool") === "pen");
          });
          updateInkToolHint();
        }
        syncInkDockState();
        saveInkPrefs();
      });
    });

    inkDockEl.querySelectorAll("[data-ink-size]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        inkSizeKey = btn.getAttribute("data-ink-size") || "m";
        inkDockEl.querySelectorAll("[data-ink-size]").forEach(function (b) {
          b.classList.toggle("is-active", b === btn);
        });
        syncInkDockState();
        saveInkPrefs();
        if (inkTool === "eraser" && inkEraserRingEl && !inkEraserRingEl.hidden) {
          var ex = parseFloat(inkEraserRingEl.style.getPropertyValue("--eraser-x")) / 100;
          var ey = parseFloat(inkEraserRingEl.style.getPropertyValue("--eraser-y")) / 100;
          if (!isNaN(ex) && !isNaN(ey)) moveEraserRing([ex, ey]);
        }
      });
    });

    var undoBtn = inkDockEl.querySelector("[data-ink-undo]");
    if (undoBtn) {
      undoBtn.addEventListener("click", function () {
        inkJournal.undo(false);
      });
    }

    var clearBtn = inkDockEl.querySelector("[data-ink-clear]");
    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        if (!inkStrokes.length) return;
        if (!inkClearArmed) {
          armInkClear(clearBtn);
          return;
        }
        disarmInkClear(clearBtn);
        inkStrokes = [];
        inkCurrentStroke = null;
        redrawInkCanvas();
        scheduleInkSave();
        updateInkActionButtons();
      });
    }
  }

  function updateInkActionButtons() {
    if (!inkDockEl) return;
    var undoBtn = inkDockEl.querySelector("[data-ink-undo]");
    var clearBtn = inkDockEl.querySelector("[data-ink-clear]");
    var hasStrokes = inkStrokes.length > 0;
    if (undoBtn) undoBtn.disabled = !inkJournal.canUndo();
    var redoBtn=inkDockEl.querySelector("[data-ink-redo]");
    if(redoBtn)redoBtn.disabled=!inkJournal.canRedo();
    if (clearBtn) clearBtn.disabled = !hasStrokes;
  }

  function setInkStatus(kind, text) {
    if (!inkDockEl) return;
    var statusEl = inkDockEl.querySelector("[data-ink-status]");
    if (!statusEl) return;
    statusEl.classList.remove("is-synced", "is-pending", "is-drawing","is-error");
    if (kind) statusEl.classList.add(kind);
    if (text) {
      statusEl.setAttribute("title", text);
      statusEl.setAttribute("aria-label",text);
      statusEl.dataset.caption=text;
    }
  }

  function syncInkDockState() {
    if (inkCompactSlot) {
      var compactBtn = ensureInkCompactButton();
      if (compactBtn) {
        compactBtn.classList.toggle("is-active", !!inkExpanded);
        compactBtn.setAttribute("aria-pressed", inkExpanded ? "true" : "false");
      }
    }
    var chromeTools = root.querySelector("[data-cm-chrome-tools]");
    if (chromeTools) {
      chromeTools.hidden = !inkExpanded;
      chromeTools.classList.toggle("is-ink-open", !!inkExpanded);
    }
    if (!inkExpanded) hideLaserPreview();
    if (!inkDockEl) return;
    if (inkExpanded) inkEnabled = inkTool!=="cursor";
    var railEl = inkDockEl.querySelector(".np-cm-ink-rail");
    if (railEl) {
      railEl.classList.toggle("is-laser-tool", inkTool === "laser");
    }
    if (inkTool !== "laser") hideLaserPreview();
    root.classList.toggle("is-pen-active", !!(inkExpanded && inkEnabled && isInkTeacher() && inkTool !== "laser"));
    root.classList.toggle("is-laser-active", !!(inkExpanded && inkEnabled && isInkTeacher() && inkTool === "laser"));
    if (inkCanvasEl) {
      var laserMode = inkTool === "laser" && inkEnabled && inkExpanded;
      var drawable = !!(inkCanDraw && inkEnabled && isInkTeacher() && inkTool !== "eraser" && inkTool !== "laser");
      inkCanvasEl.classList.toggle(
        "is-drawable",
        (inkCanDraw && inkExpanded && isInkTeacher() && inkEnabled) &&
          (drawable || inkTool === "eraser" || inkTool === "laser")
      );
      inkCanvasEl.classList.toggle("is-eraser", inkTool === "eraser" && inkEnabled);
      inkCanvasEl.classList.toggle("is-highlighter", inkTool === "highlighter" && inkEnabled);
      inkCanvasEl.classList.toggle("is-laser", laserMode);
      inkCanvasEl.classList.toggle("is-smart-tool", (inkTool === "smart" || inkTool === "math") && inkEnabled);
      inkCanvasEl.classList.toggle("is-stamp-pending", !!(inkTool === "math" && (inkPendingStamp || inkPendingLatex || inkFormulaPlaceMode) && inkEnabled));
    }
    updateInkActionButtons();
    updateInkToolHint();
  }

  function updateInkReaderBadge() {
    var showReader = !!(classroomSession && !classroomSlideApi);
    if (!showReader) {
      if (inkReaderEl) inkReaderEl.hidden = true;
      return;
    }
    if (!inkReaderEl) {
      inkReaderEl = document.createElement("span");
      inkReaderEl.className = "np-cm-ink-reader";
      inkReaderEl.setAttribute("data-cm-ink-reader", "true");
      inkReaderEl.innerHTML = '<span class="np-cm-ink-reader-dot"></span><span>Teacher notes</span>';
      if (inkChromeHost) inkChromeHost.appendChild(inkReaderEl);
    }
    inkReaderEl.hidden = !(inkStrokes.length > 0 || (classroomSession && classroomSession.ink_updated_at));
  }

  function updateInkDock() {
    updateInkReaderBadge();
    if (!isInkTeacher()) {
      if (inkDockEl) {
        inkDockEl.innerHTML = "";
        inkDockEl.removeAttribute("data-cm-ink-bound");
        inkDockEl.removeAttribute("data-cm-ink-version");
      }
      if (inkRailHost) inkRailHost.hidden = true;
      if (inkCompactSlot) inkCompactSlot.hidden = true;
      inkExpanded = false;
      inkCanDraw = false;
      stopLaserPoll();
      syncInkDockState();
      return;
    }
    inkCanDraw = true;
    if (inkCompactSlot) {
      inkCompactSlot.hidden = false;
      ensureInkCompactButton();
    }
    if (!inkRailHost) return;
    inkRailHost.hidden = false;
    if (!inkDockEl) {
      inkDockEl = document.createElement("div");
      inkDockEl.setAttribute("data-cm-ink-toolbar", "true");
      inkRailHost.appendChild(inkDockEl);
    }
    if (!inkDockEl.innerHTML || inkDockEl.getAttribute("data-cm-ink-version") !== INK_DOCK_VERSION) {
      inkDockEl.innerHTML = buildInkDockHtml();
      window.NpTeach.prepare(inkDockEl,{
        shape:function(value){inkShape=value;updateInkToolHint();},
        redo:function(){inkJournal.undo(true);}
      });
      inkDockEl.setAttribute("data-cm-ink-version", INK_DOCK_VERSION);
      inkDockEl.removeAttribute("data-cm-ink-bound");
      bindInkDockEvents();
      inkJournal.notify();
    }
    inkDockEl.querySelectorAll("[data-ink-tool]").forEach(function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-ink-tool") === inkTool);
    });
    inkDockEl.querySelectorAll("[data-ink-color]").forEach(function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-ink-color") === inkColor);
    });
    inkDockEl.querySelectorAll("[data-ink-size]").forEach(function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-ink-size") === inkSizeKey);
    });
    syncInkDockState();
    updateInkActionButtons();
  }

  function resizeInkCanvas() {
    if (!inkCanvasEl || !slideEl || !inkCtx) return;
    inkDpr = window.devicePixelRatio || 1;
    var cssW = slideEl.offsetWidth;
    var cssH = slideEl.offsetHeight;
    if (!cssW || !cssH) return;
    var bufW = Math.max(1, Math.round(cssW * inkDpr));
    var bufH = Math.max(1, Math.round(cssH * inkDpr));
    inkCanvasEl.style.width = cssW + "px";
    inkCanvasEl.style.height = cssH + "px";
    if (inkCanvasEl.width !== bufW || inkCanvasEl.height !== bufH) {
      inkCanvasEl.width = bufW;
      inkCanvasEl.height = bufH;
      redrawInkCanvas();
    }
    resizeLaserCanvas();
  }

  function redrawInkCanvas() {
    if (!inkCtx || !inkCanvasEl) return;
    inkCtx.setTransform(1, 0, 0, 1, 0, 0);
    inkCtx.clearRect(0, 0, inkCanvasEl.width, inkCanvasEl.height);
    if (inkBase && inkDrawing && inkCurrentStroke && inkBase.width===inkCanvasEl.width && inkBase.height===inkCanvasEl.height){
      inkCtx.drawImage(inkBase,0,0);
    } else {
      inkStrokes.forEach(function (stroke) { drawInkStroke(stroke); });
    }
    if (inkCurrentStroke) drawInkStroke(inkCurrentStroke);
    renderLatexOverlays();
  }

  function drawInkStroke(stroke) {
    if (!inkCtx || !inkCanvasEl) return;
    var bw = inkCanvasEl.width;
    var bh = inkCanvasEl.height;
    var smart = inkSmart();
    if (smart && smart.drawStroke) {
      smart.drawStroke(inkCtx, stroke, bw, bh, inkDpr, { pro: true });
      return;
    }
    if (!stroke || !stroke.points || stroke.points.length < 2) return;
    var lw = (stroke.width || 4) * (inkDpr || 1);
    inkCtx.save();
    inkCtx.strokeStyle = stroke.color || "#ef4444";
    inkCtx.lineWidth = lw;
    inkCtx.globalAlpha = stroke.alpha == null ? 1 : stroke.alpha;
    inkCtx.lineCap = "round";
    inkCtx.lineJoin = "round";
    var points = stroke.points;
    inkCtx.beginPath();
    inkCtx.moveTo(points[0][0] * bw, points[0][1] * bh);
    for (var i = 1; i < points.length - 1; i++) {
      var mx = (points[i][0] + points[i + 1][0]) * 0.5 * bw;
      var my = (points[i][1] + points[i + 1][1]) * 0.5 * bh;
      inkCtx.quadraticCurveTo(points[i][0] * bw, points[i][1] * bh, mx, my);
    }
    var last = points[points.length - 1];
    inkCtx.lineTo(last[0] * bw, last[1] * bh);
    inkCtx.stroke();
    inkCtx.restore();
  }

  function strokeHitPoints(stroke) {
    var smart = inkSmart();
    if (smart && smart.sampleStrokePoints) return smart.sampleStrokePoints(stroke);
    return stroke && stroke.points ? stroke.points : [];
  }

  function eraseStrokesNearPoint(pt) {
    const w=slideEl.offsetWidth,h=slideEl.offsetHeight;
    const x=pt[0]*w,y=pt[1]*h,r=Math.max(8,inkEraserRadius()*w);
    const before=inkStrokes.length;
    const formulas=inkLatexLayerEl.querySelectorAll("[data-latex-idx]");
    let index=0;
    inkStrokes=inkStrokes.filter(function(stroke){
      if(stroke.kind==="latex"){
        const el=formulas[index++];
        if(el){
          const a=el.getBoundingClientRect(),b=inkCanvasEl.getBoundingClientRect();
          if(x+b.x+r>=a.left&&x+b.x-r<=a.right&&y+b.y+r>=a.top&&y+b.y-r<=a.bottom)return false;
        }
      }
      const pts=strokeHitPoints(stroke);
      const radius=r+(stroke.kind==="stamp"?h*stroke.size*.55:stroke.width*.5||0);
      return !pts.some(function(p,i){
        const prev=pts[i-1]||p;
        const a=p[0]*w-x,b=p[1]*h-y;
        const dx=prev[0]*w-x-a,dy=prev[1]*h-y-b;
        const t=Math.max(0,Math.min(1,-(a*dx+b*dy)/(dx*dx+dy*dy||1)));
        return (a+t*dx)**2+(b+t*dy)**2<=radius**2;
      });
    });
    if(before!==inkStrokes.length){
      inkErased=true;
      redrawInkCanvas();
    }
  }

  function updateStrokePosition(e) {
    const stroke=inkCurrentStroke;
    if(!stroke)return;
    const a=stroke.origin||stroke.points[0],w=slideEl.offsetWidth,h=slideEl.offsetHeight;
    const events=e.getCoalescedEvents?.();
    const samples=events?.length ? events : [e];
    for(const sample of samples){
      const p=inkPointFromEvent(sample);
      if(!p)continue;
      const last=stroke.points[stroke.points.length-1];
      if(Math.hypot((last[0]-p[0])*w,(last[1]-p[1])*h)<.65)continue;
      if(inkTool==="smart" && inkShape!=="auto"){
        const shape=window.NpInkSmart.geometry(inkShape,a,p,w,h,e.shiftKey);
        stroke.origin=a;
        Object.assign(stroke,shape);
      }else{
        p.push(Math.round(sample.timeStamp));
        if(sample.pointerType==="pen"&&sample.pressure>0)p.push(+sample.pressure.toFixed(3));
        stroke.points.push(p);
      }
    }
    if(!inkFrame)inkFrame=requestAnimationFrame(function(){inkFrame=0;redrawInkCanvas();});
  }

  function inkPointFromEvent(e) {
    var rect = inkCanvasEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return [
      Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    ];
  }

  function bindInkPointerEvents() {
    if (!inkCanvasEl) return;
    inkCanvasEl.addEventListener("pointerenter", function () {
      if (inkTool === "laser" && inkEnabled && inkExpanded) {
        inkCanvasEl.classList.add("is-laser-hover");
      }
    });
    inkCanvasEl.addEventListener("pointerleave", function () {
      inkCanvasEl.classList.remove("is-laser-hover");
      if (!inkLaserDragging) hideLaserPreview();
    });
    inkCanvasEl.addEventListener("pointerdown", function (e) {
      if (!inkCanDraw || !isInkTeacher() || !inkEnabled || !inkExpanded || inkPointer!==null || !e.isPrimary || e.button!==0) return;
      e.preventDefault();
      var pt = inkPointFromEvent(e);
      if (!pt) return;
      if (inkTool === "math" && inkPendingLatex) {
        placeLatexStamp(pt, inkPendingLatex);
        return;
      }
      if (inkTool === "math" && inkPendingStamp) {
        var smart = inkSmart();
        if (smart && smart.createStamp) {
          inkStrokes.push(smart.createStamp(inkPendingStamp, pt[0], pt[1], inkColor, 0.034));
          inkPendingStamp = null;
          if (inkDockEl) {
            inkDockEl.querySelectorAll("[data-ink-stamp]").forEach(function (b) {
              b.classList.remove("is-active");
            });
          }
          redrawInkCanvas();
          scheduleInkSave();
          updateInkActionButtons();
          updateInkToolHint();
          syncInkDockState();
        }
        return;
      }
      inkPointer=e.pointerId;
      inkCanvasEl.setPointerCapture(e.pointerId);
      if(inkTool==="laser"){
        inkLaserDragging=true;
        pushLaserTrailPoint(pt);
        moveLaserPreview(pt);
        scheduleLaserPublish(true);
        return;
      }
      inkDrawing = true;
      if(inkTool==="eraser"){
        moveEraserRing(pt);
        eraseStrokesNearPoint(pt);
        return;
      }
      hideEraserRing();
      if(inkStrokes.length){
        inkBase=document.createElement("canvas");
        inkBase.width=inkCanvasEl.width;inkBase.height=inkCanvasEl.height;
        inkBase.getContext("2d").drawImage(inkCanvasEl,0,0);
      }
      var style = inkStrokeStyle(inkColor, inkTool);
      inkCurrentStroke = {
        points: [[pt[0],pt[1],Math.round(e.timeStamp),e.pointerType==="pen"&&e.pressure>0?+e.pressure.toFixed(3):0]],
        color: style.color,
        width: style.width,
        alpha: style.alpha,
        tool: style.tool,
      };
      setInkStatus("is-drawing", "Drawing…");
      redrawInkCanvas();
    });
    inkCanvasEl.addEventListener("pointermove", function (e) {
      if (!inkEnabled || !inkExpanded || !e.isPrimary || (inkPointer!==null && inkPointer!==e.pointerId)) return;
      var pt = inkPointFromEvent(e);
      if (inkTool === "laser") {
        if (!pt) return;
        moveLaserPreview(pt);
        if (inkLaserDragging) {
          e.preventDefault();
          pushLaserTrailPoint(pt);
          scheduleLaserPublish(true);
        }
        return;
      }
      hideLaserPreview();
      if (inkTool === "eraser" && pt) {
        moveEraserRing(pt);
      }
      if (!inkDrawing) return;
      e.preventDefault();
      if (!pt) return;
      if(inkTool==="eraser") eraseStrokesNearPoint(pt);
      else updateStrokePosition(e);
    });
    function finishStroke(e) {
      if(inkPointer!==e.pointerId)return;
      inkPointer=null;
      if(e.type==="pointerup" && inkCurrentStroke)updateStrokePosition(e);
      if(inkFrame)cancelAnimationFrame(inkFrame);
      inkFrame=0;
      inkBase=null;
      if (inkTool === "laser") {
        inkLaserDragging = false;
        if (inkLaserPreviewEl) inkLaserPreviewEl.classList.remove("is-drawing");
        try { inkCanvasEl.releasePointerCapture(e.pointerId); } catch (err) {}
        scheduleLaserPublish(false);
        return;
      }
      if (inkTool === "eraser") {
        hideEraserRing();
      }
      if (!inkDrawing) return;
      inkDrawing = false;
      if(inkErased){
        inkErased=false;
        scheduleInkSave();
        updateInkActionButtons();
      }
      if(inkTool!=="eraser" && inkCurrentStroke){
        if(inkCurrentStroke.points.length===1)inkCurrentStroke.points.push(inkCurrentStroke.points[0].slice());
        if(inkCurrentStroke.points.length>800){
          const all=inkCurrentStroke.points;
          inkCurrentStroke.points=Array.from({length:800},(_,i)=>all[Math.round(i*(all.length-1)/799)]);
        }
        var smart = inkSmart();
        var finalized = inkCurrentStroke;
        if (smart && smart.finalizeStroke && inkTool === "smart" && inkShape==="auto") {
          finalized = smart.finalizeStroke(inkCurrentStroke, inkTool) || inkCurrentStroke;
          var toast = shapeToastLabel(finalized);
          if (toast) showInkShapeToast(toast);
        }
        delete finalized.origin;
        inkStrokes.push(finalized);
        scheduleInkSave();
        updateInkActionButtons();
      }
      inkCurrentStroke = null;
      try { inkCanvasEl.releasePointerCapture(e.pointerId); } catch (err) {}
      redrawInkCanvas();
      updateInkReaderBadge();
      inkJournal.notify();
    }
    inkCanvasEl.addEventListener("pointerup", finishStroke);
    inkCanvasEl.addEventListener("pointercancel", finishStroke);
    inkCanvasEl.addEventListener("lostpointercapture", finishStroke);
  }

  function scheduleInkSave() {
    inkJournal.change(inkStrokes);
  }

  function syncInkFromSession(force) {
    selectInkPage();
    if (!classroomSession) {
      if (!isInkTeacher()) {
        inkStrokes = [];
        if (inkLayerEl) inkLayerEl.hidden = true;
        clearLaserTrail(true);
        hideEraserRing();
        stopLaserPoll();
        return;
      }
      ensureInkLayer();
      if (inkLayerEl) inkLayerEl.hidden = false;
      updateInkDock();
      return;
    }
    ensureInkLayer();
    if (inkLayerEl) inkLayerEl.hidden = false;
    inkJournal.refresh(force,classroomSession.ink_updated_at || null);
    syncRemoteLaser(force);
    if (classroomSlideApi) {
      stopLaserPoll();
    } else {
      startLaserPoll();
    }
  }
  function loadClassroomSession() {
    if (!classroomActiveApi || classroomPollInFlight) return;
    classroomPollInFlight = true;
    fetch(classroomActiveApi, { credentials: "same-origin" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || !data.ok) {
          classroomPollFailures += 1;
          if (classroomPollFailures >= 10) setClassroomSession(null);
          return;
        }
        classroomPollFailures = 0;
        setClassroomSession(data.active ? (data.session || null) : null);
        if (data.active && data.my_responses) {
          applyClassroomLockedResponses(data.my_responses);
        }
      })
      .catch(function () {
        classroomPollFailures += 1;
        if (classroomPollFailures >= 10) setClassroomSession(null);
      })
      .finally(function () {
        classroomPollInFlight = false;
      });
  }

  function publishCurrentClassroomSlide(attempt) {
    attempt = attempt || 0;
    if (!classroomSession || !classroomSlideApi || !slides[idx]) return;
    var slideIndex = parseInt(slides[idx].index, 10) || 1;
    if (lastPublishedClassroomSlide === slideIndex && attempt === 0) return;
    window.clearTimeout(classroomSlidePublishTimer);
    classroomSlidePublishTimer = window.setTimeout(function () {
      fetch(classroomSlideApi, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ slide_index: slideIndex }),
      })
        .then(function (r) {
          return r.json().catch(function () { return null; }).then(function (data) {
            if (!r.ok || !data || !data.ok) {
              throw new Error((data && data.error) || "Could not sync the class slide.");
            }
            lastPublishedClassroomSlide = slideIndex;
            if (data.slide_updated_at) {
              classroomSession.slide_updated_at = data.slide_updated_at;
              lastKnownSlideUpdatedAt = data.slide_updated_at;
            }
          });
        })
        .catch(function (err) {
          if (attempt < 2) {
            window.setTimeout(function () { publishCurrentClassroomSlide(attempt + 1); }, 400 * (attempt + 1));
            return;
          }
          showClassroomResponseNotice((err && err.message) || "Could not sync the class slide.", true);
        });
    }, attempt > 0 ? 0 : 220);
  }

  function submitClassroomResponse(payload, attempt) {
    attempt = attempt || 0;
    if (!classroomSession || !classroomResponseApi) return;
    fetch(classroomResponseApi, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify(payload),
    })
      .then(function (r) {
        return r.json().catch(function () { return null; }).then(function (data) {
          if (!r.ok || !data || !data.ok) {
            throw new Error((data && data.error) || "Live response was not saved.");
          }
          if (data.already_submitted) {
            applyClassroomLockedResponses([{
              slide_index: payload.slide_index,
              selected_answer: data.selected_answer || payload.selected_answer,
              correct_answer: data.correct_answer || payload.correct_answer,
              is_correct: data.is_correct,
            }]);
            showClassroomResponseNotice("Answer already locked for this class.", false);
            return;
          }
          showClassroomResponseNotice("Saved to live classroom — answer locked.", false);
        });
      })
      .catch(function (err) {
        if (attempt < 1) {
          window.setTimeout(function () { submitClassroomResponse(payload, attempt + 1); }, 500);
          return;
        }
        showClassroomResponseNotice((err && err.message) || "Live response was not saved. Ask the teacher to refresh the class.", true);
      });
  }

  function showClassroomResponseNotice(message, isError) {
    var notice = root.querySelector("[data-cm-classroom-notice]");
    if (!notice) {
      notice = document.createElement("div");
      notice.setAttribute("data-cm-classroom-notice", "true");
      notice.className = "cm-classroom-notice";
      root.appendChild(notice);
    }
    notice.textContent = message;
    notice.classList.toggle("is-error", !!isError);
    notice.classList.add("is-visible");
    window.clearTimeout(notice._hideTimer);
    notice._hideTimer = window.setTimeout(function () {
      notice.classList.remove("is-visible");
    }, isError ? 7000 : 2200);
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  var livePopoverOpen = false;
  var studioLiveButton = null;
  if (classroomMenu && classroomSummaryApi && liveResultsEl) {
    studioLiveButton = document.createElement("button");
    studioLiveButton.type = "button";
    studioLiveButton.className = "nt-live-results";
    studioLiveButton.hidden = true;
    studioLiveButton.onclick = function () {
      liveResultsEl.querySelector("[data-cm-live-open]")?.click();
    };
    classroomMenu.prepend(studioLiveButton);
  }
  var liveSections = { dist: true, students: true, overview: false, missing: true };

  function liveSection(key, title, badge, inner) {
    var open = !!liveSections[key];
    return (
      '<section class="np-cm-live-sec' + (open ? " is-open" : "") + '">' +
      '<button type="button" class="np-cm-live-sec-head" data-cm-live-sec="' + key + '">' +
      '<span class="np-cm-live-sec-title">' + title + '</span>' +
      (badge ? '<span class="np-cm-live-sec-badge">' + badge + '</span>' : "") +
      '<span class="np-cm-live-sec-chev" aria-hidden="true"></span>' +
      '</button>' +
      '<div class="np-cm-live-sec-body"' + (open ? "" : " hidden") + '>' + inner + '</div>' +
      '</section>'
    );
  }

  function renderLiveResults(slide) {
    if (!liveResultsEl || !classroomSummaryApi || !slide) return;
    if (studioLiveButton) studioLiveButton.hidden = true;
    var isQuestion = slide.kind === "question" || slide.kind === "practice" || slide.kind === "example";
    if (!isQuestion) {
      liveResultsEl.hidden = true;
      return;
    }
    var summary = classroomSummary || {};
    var session = summary.session || null;
    if (!session) {
      liveResultsEl.hidden = false;
      liveResultsEl.innerHTML =
        '<button type="button" class="np-cm-live-chip" data-cm-live-open><span>Live</span><strong>Start</strong></button>' +
        '<div class="np-cm-live-popover" data-cm-live-popover' + (livePopoverOpen ? "" : " hidden") + '>' +
        '<div class="np-cm-live-popover-head"><strong>Live Results</strong><button type="button" data-cm-live-close>×</button></div>' +
        "<p>Start a live class to see this slide's accuracy here while students answer.</p>" +
        (classroomStartApi ? '<button type="button" class="np-cm-live-btn" data-cm-start-live>Start live class</button>' : "") +
        '</div>';
      bindLivePopover();
      var startBtn = liveResultsEl.querySelector("[data-cm-start-live]");
      if (startBtn) {
        startBtn.onclick = function () {
          fetch(classroomStartApi, { method: "POST", credentials: "same-origin" })
            .then(function () {
              loadClassroomSession();
              return loadClassroomSummary();
            })
            .catch(function () {});
        };
      }
      return;
    }
    var q = null;
    (summary.questions || []).some(function (item) {
      if (parseInt(item.slide_index, 10) === parseInt(slide.index, 10)) {
        q = item;
        return true;
      }
      return false;
    });
    if (!q) {
      liveResultsEl.hidden = true;
      return;
    }
    var submitted = q.submitted || 0;
    var accuracy = q.accuracy == null ? "—" : q.accuracy + "%";
    var rosterCount = summary.roster_count || 0;
    var completionPct = q.completion == null ? 0 : q.completion;
    var completion = q.completion == null ? "—" : q.completion + "%";
    var missingList = q.missing_students || [];
    var missingCount = missingList.length;
    var readyText = q.teach_ready ? "Ready to teach" : (q.almost_ready ? "Almost ready" : "Keep working");
    var readyClass = q.teach_ready ? "is-ready" : (q.almost_ready ? "is-almost" : "is-waiting");

    var correctAnswer = "";
    (q.responses || []).some(function (r) {
      if (r.correct_answer) { correctAnswer = String(r.correct_answer).trim(); return true; }
      return false;
    });

    var choiceCounts = q.choice_counts || {};
    var choiceBars = Object.keys(choiceCounts).sort().map(function (choice) {
      var count = choiceCounts[choice] || 0;
      var pct = submitted ? Math.round(100 * count / submitted) : 0;
      var isAns = correctAnswer && choice.trim() === correctAnswer;
      return '<li class="' + (isAns ? "is-correct-bar" : "") + '">' +
        '<span>' + escapeHtml(choice) + (isAns ? ' <i>✓</i>' : '') + '</span>' +
        '<b style="width:' + pct + '%"></b><em>' + escapeHtml(count) + '</em></li>';
    }).join("");
    if (!choiceBars) choiceBars = '<li class="is-empty"><span>No choices yet</span></li>';

    var rows = (q.responses || []).slice().sort(function (a, b) {
      if (!!a.is_correct !== !!b.is_correct) return a.is_correct ? 1 : -1;
      return String(a.username).toLowerCase() < String(b.username).toLowerCase() ? -1 : 1;
    }).map(function (r) {
      return '<li class="' + (r.is_correct ? "is-correct" : "is-wrong") + '">' +
        '<span class="np-cm-live-row-name">' + escapeHtml(r.username) + '</span>' +
        '<strong>' + escapeHtml(r.selected_answer || "—") + '</strong>' +
        '<i>' + (r.is_correct ? "✓" : "✗") + '</i>' +
        '</li>';
    }).join("");
    if (!rows) rows = '<li class="is-empty"><span>Waiting for students...</span></li>';

    var breakdown = (summary.report && summary.report.student_breakdown) || [];
    var overviewRows = breakdown.map(function (st) {
      var acc = st.accuracy == null ? null : st.accuracy;
      var tone = !st.submitted ? "is-idle" : acc >= 80 ? "is-good" : acc >= 50 ? "is-warn" : "is-risk";
      var accText = acc == null ? "—" : acc + "%";
      var wrongCount = (st.wrong_questions || []).length;
      return '<li class="' + tone + '">' +
        '<span class="np-cm-live-row-name">' + escapeHtml(st.username) + '</span>' +
        '<span class="np-cm-live-ov-meta">' + escapeHtml(st.submitted || 0) + ' done' +
        (wrongCount ? ' · ' + escapeHtml(wrongCount) + ' wrong' : '') + '</span>' +
        '<strong>' + escapeHtml(accText) + '</strong>' +
        '</li>';
    }).join("");
    if (!overviewRows) overviewRows = '<li class="is-empty"><span>No students yet</span></li>';

    var missing = missingList.slice(0, 16).map(function (r) {
      return '<span>' + escapeHtml(r.username) + '</span>';
    }).join("");
    if (missingList.length > 16) {
      missing += '<span>+' + escapeHtml(missingList.length - 16) + ' more</span>';
    }
    if (!missing) missing = '<span class="is-none">Everyone submitted 🎉</span>';

    liveResultsEl.hidden = false;
    liveResultsEl.innerHTML =
      '<button type="button" class="np-cm-live-chip" data-cm-live-open>' +
      '<i class="np-cm-live-dot" aria-hidden="true"></i>' +
      '<span>Live</span><strong>' + escapeHtml(accuracy) + '</strong><em>' + escapeHtml(submitted) + '/' + escapeHtml(rosterCount || submitted) + '</em>' +
      '</button>' +
      '<div class="np-cm-live-popover" data-cm-live-popover' + (livePopoverOpen ? "" : " hidden") + '>' +
      '<div class="np-cm-live-popover-head">' +
      '<div class="np-cm-live-head-copy"><i class="np-cm-live-dot" aria-hidden="true"></i>' +
      '<strong>Slide ' + escapeHtml(slide.index) + '</strong><span>Live Results</span></div>' +
      '<button type="button" data-cm-live-close>×</button></div>' +
      '<div class="np-cm-live-readiness ' + readyClass + '">' +
      '<div class="np-cm-live-readiness-copy"><strong>' + escapeHtml(readyText) + '</strong>' +
      '<span>' + escapeHtml(missingCount) + ' not submitted · ' + escapeHtml(completion) + ' complete</span></div>' +
      '<div class="np-cm-live-progress"><b style="width:' + completionPct + '%"></b></div>' +
      '</div>' +
      '<div class="np-cm-live-stats">' +
      '<div><b>' + escapeHtml(accuracy) + '</b><span>accuracy</span></div>' +
      '<div><b>' + escapeHtml(q.correct || 0) + '/' + escapeHtml(submitted) + '</b><span>correct</span></div>' +
      '<div><b>' + escapeHtml(submitted) + '/' + escapeHtml(rosterCount || submitted) + '</b><span>submitted</span></div>' +
      '<div><b>' + escapeHtml(missingCount) + '</b><span>missing</span></div>' +
      '</div>' +
      liveSection("dist", "Choice distribution", correctAnswer ? "Answer " + escapeHtml(correctAnswer) : "", '<ul class="np-cm-live-bars">' + choiceBars + '</ul>') +
      liveSection("students", "This question", escapeHtml(submitted) + " response" + (submitted === 1 ? "" : "s"), '<ul class="np-cm-live-list">' + rows + '</ul>') +
      liveSection("overview", "Class overview", escapeHtml(breakdown.length) + " student" + (breakdown.length === 1 ? "" : "s"), '<ul class="np-cm-live-list np-cm-live-overview">' + overviewRows + '</ul>') +
      liveSection("missing", "Not submitted", escapeHtml(missingCount) || "", '<div class="np-cm-live-missing-chips">' + missing + '</div>') +
      '</div>';
    bindLivePopover();
  }

  function bindLivePopover() {
    if (!liveResultsEl) return;
    var openBtn = liveResultsEl.querySelector("[data-cm-live-open]");
    var popover = liveResultsEl.querySelector("[data-cm-live-popover]");
    var closeBtn = liveResultsEl.querySelector("[data-cm-live-close]");
    if (!openBtn || !popover) return;
    if (studioLiveButton) {
      studioLiveButton.hidden = false;
      studioLiveButton.textContent = classroomSession ? "Live results" : "Live class controls";
      openBtn.hidden = true;
    }
    openBtn.onclick = function () {
      livePopoverOpen = popover.hidden;
      popover.hidden = !popover.hidden;
    };
    if (closeBtn) {
      closeBtn.onclick = function () {
        livePopoverOpen = false;
        popover.hidden = true;
      };
    }
    liveResultsEl.querySelectorAll("[data-cm-live-sec]").forEach(function (btn) {
      btn.onclick = function () {
        var key = btn.getAttribute("data-cm-live-sec");
        liveSections[key] = !liveSections[key];
        var sec = btn.closest(".np-cm-live-sec");
        var body = sec ? sec.querySelector(".np-cm-live-sec-body") : null;
        if (sec) sec.classList.toggle("is-open", liveSections[key]);
        if (body) body.hidden = !liveSections[key];
      };
    });
  }

  function loadClassroomSummary() {
    if (!classroomSummaryApi) return Promise.resolve();
    return fetch(classroomSummaryApi, { credentials: "same-origin" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        classroomSummary = data && data.ok ? data : null;
        renderLiveResults(slides[idx]);
        if (slides[idx] && slides[idx].kind === "score") {
          renderSupervisorScoreSlide(classroomSummary);
        }
      })
      .catch(function () {});
  }

  function mergeApCalcLabEvent(detail) {
    if (!detail || !detail.eventType || !root.classList.contains("np-cm-viewer--ap-calc")) return;
    progress.lab = progress.lab || { events: [], objectives: {} };
    var events = progress.lab.events || [];
    events.push({
      eventType: detail.eventType,
      lessonId: detail.lessonId,
      labId: detail.labId,
      caseId: detail.caseId,
      correct: detail.correct,
      misconceptionTags: detail.misconceptionTags || [],
      timestamp: detail.timestamp || Date.now()
    });
    if (events.length > 120) events = events.slice(-120);
    progress.lab.events = events;
    var objId = String(detail.lessonId || "lab") + "-" + String(detail.caseId || detail.labId || "main");
    var obj = progress.lab.objectives[objId] || {};
    if (detail.eventType === "prediction_submitted") {
      obj.exposure = Math.min(10, (obj.exposure || 0) + 3);
    }
    if (detail.eventType === "tracer_moved") {
      obj.interaction = Math.min(20, (obj.interaction || 0) + 1);
    }
    if (detail.correct) {
      if (detail.eventType && detail.eventType.indexOf("locked") !== -1) {
        obj.guidedSuccess = Math.min(20, (obj.guidedSuccess || 0) + 5);
      }
      if (detail.eventType === "answer_checked") {
        obj.independentSuccess = Math.min(30, (obj.independentSuccess || 0) + 6);
      }
      if (detail.eventType === "explanation_submitted") {
        obj.explanationQuality = Math.min(20, (obj.explanationQuality || 0) + 10);
      }
    }
    progress.lab.objectives[objId] = obj;
    saveProgress();
  }

  function saveProgress() {
    var slide = slides[idx];
    if (slide) {
      progress.last_slide_index = slide.index;
      progress.last_active_at = Date.now();
    }
    try {
      localStorage.setItem(storageKey, JSON.stringify(progress));
    } catch (e) {}
    saveGlobalLastVisit();
    updateStudyStat();
    updateMastery();
    syncOutlineDone();
    updateKnowledgeMap();
    scheduleProgressSync();
  }

  function saveCheckpointRecord(rec) {
    try {
      localStorage.setItem(checkpointKey, JSON.stringify(rec));
    } catch (e) {}
    updateMastery();
    updateKnowledgeMap();
    scheduleProgressSync();
  }

  function loadCheckpointRecord() {
    try {
      var raw = localStorage.getItem(checkpointKey);
      return raw ? JSON.parse(raw) : { best_score: 0, best_total: 0, last_run: null, missed: [] };
    } catch (e) {
      return { best_score: 0, best_total: 0, last_run: null, missed: [] };
    }
  }

  function lessonHref(slug) {
    if (!slug) return null;
    var path = window.location.pathname.replace(/\/[^/]+\/?$/, "/" + slug);
    return path;
  }

  function shuffleArray(arr) {
    var copy = arr.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function buildCheckpointMcqHtml(item) {
    var buttons = (item.choices || []).map(function (c) {
      return (
        '<button type="button" class="cm-mcq-choice" data-choice="' + c.letter + '">' +
        '<span class="cm-mcq-letter">' + c.letter + '</span>' +
        '<span class="cm-mcq-text">' + c.text + "</span></button>"
      );
    }).join("");
    return (
      '<div class="cm-mcq-interactive cm-mcq-interactive--checkpoint" data-cm-mcq data-cm-correct="' +
      item.correct +
      '">' +
      '<p class="cm-mcq-prompt">Select your answer, then check.</p>' +
      '<div class="cm-mcq-grid">' +
      buttons +
      "</div>" +
      '<div class="cm-mcq-actions">' +
      '<button type="button" class="cm-mcq-check" data-cm-check-mcq disabled>Check answer</button>' +
      "</div></div>"
    );
  }

  function initCheckpointMcq(mcq, onDone) {
    var selected = null;
    var choices = Array.prototype.slice.call(mcq.querySelectorAll(".cm-mcq-choice"));
    var checkBtn = mcq.querySelector("[data-cm-check-mcq]");
    choices.forEach(function (btn) {
      btn.onclick = function () {
        if (mcq.classList.contains("is-checked")) return;
        choices.forEach(function (c) { c.classList.remove("is-selected"); });
        btn.classList.add("is-selected");
        selected = btn.getAttribute("data-choice");
        if (checkBtn) checkBtn.disabled = false;
      };
    });
    if (checkBtn) {
      checkBtn.onclick = function () {
        if (!selected || mcq.classList.contains("is-checked")) return;
        var correct = mcq.getAttribute("data-cm-correct");
        var isCorrect = correct && selected === correct;
        choices.forEach(function (c) {
          c.classList.add("is-locked");
          if (!correct) return;
          var letter = c.getAttribute("data-choice");
          if (letter === correct) c.classList.add("is-correct");
          else if (letter === selected) c.classList.add("is-incorrect");
        });
        mcq.classList.add("is-checked");
        if (isCorrect) mcq.classList.add("is-correct-answer");
        else mcq.classList.add("is-wrong-answer");
        checkBtn.disabled = true;
        if (onDone) onDone(isCorrect, selected, correct);
      };
    }
  }

  function renderCheckpointQuestion() {
    if (!checkpointEl) return;
    var body = checkpointEl.querySelector("[data-cm-checkpoint-body]");
    var foot = checkpointEl.querySelector("[data-cm-checkpoint-foot]");
    var results = checkpointEl.querySelector("[data-cm-checkpoint-results]");
    var counter = checkpointEl.querySelector("[data-cm-checkpoint-counter]");
    var bar = checkpointEl.querySelector("[data-cm-checkpoint-bar]");
    var sub = checkpointEl.querySelector("[data-cm-checkpoint-sub]");
    var nextBtn = checkpointEl.querySelector("[data-cm-checkpoint-next]");
    if (results) results.hidden = true;
    if (foot) foot.hidden = false;
    if (nextBtn) nextBtn.hidden = true;

    var pos = checkpointState.cursor;
    var total = checkpointState.order.length;
    if (pos >= total) {
      showCheckpointResults();
      return;
    }
    var item = checkpointState.order[pos];
    if (!body || !item) return;

    body.innerHTML =
      '<p class="np-cm-checkpoint-section">' + (item.section || "Practice") + "</p>" +
      '<h3 class="np-cm-checkpoint-qtitle">' + item.title + "</h3>" +
      item.stem_html +
      buildCheckpointMcqHtml(item);

    if (counter) counter.textContent = (pos + 1) + " / " + total;
    if (bar) bar.style.width = String(Math.round((pos / total) * 100)) + "%";
    if (sub) {
      sub.textContent = window.NPRoute ? "Five fresh questions · Practice only" : "Drawn from this lesson — " + total + " questions from your slides.";
    }

    var mcq = body.querySelector("[data-cm-mcq]");
    initCheckpointMcq(mcq, function (isCorrect, selected) {
      checkpointState.results.push({
        slide_index: item.slide_index,
        title: item.title,
        correct: isCorrect,
        answer_index: item.answer_index
      });
      if (item.feedback) window.NPRoute.feedback(body, item, selected, isCorrect);
      if (!item.feedback && !window.UnitReader && isCorrect && progress.done.indexOf(item.slide_index) === -1) {
        markDone(item.slide_index);
      }
      if (nextBtn) {
        nextBtn.hidden = false;
        nextBtn.textContent = pos + 1 >= total ? "See results" : "Next question →";
      }
      if (window.MathJax && window.MathJax.typesetPromise) {
        window.MathJax.typesetPromise([body]).catch(function () {});
      }
    });

    if (window.MathJax && window.MathJax.typesetPromise) {
      window.MathJax.typesetPromise([body]).catch(function () {});
    }
    var dialog = checkpointEl.querySelector(".np-cm-checkpoint-dialog");
    if (dialog) dialog.scrollTop = 0;
  }

  function showCheckpointResults() {
    if (!checkpointEl) return;
    var body = checkpointEl.querySelector("[data-cm-checkpoint-body]");
    var foot = checkpointEl.querySelector("[data-cm-checkpoint-foot]");
    var results = checkpointEl.querySelector("[data-cm-checkpoint-results]");
    var bar = checkpointEl.querySelector("[data-cm-checkpoint-bar]");
    var counter = checkpointEl.querySelector("[data-cm-checkpoint-counter]");
    var total = checkpointState.results.length;
    var score = checkpointState.results.filter(function (r) { return r.correct; }).length;
    var pct = total ? Math.round(100 * score / total) : 0;
    if (body) body.innerHTML = "";
    if (foot) foot.hidden = true;
    if (bar) bar.style.width = "100%";
    if (counter) counter.textContent = window.NPRoute ? total + " / " + total : score + " / " + total;
    if (window.NPRoute) checkpointEl.querySelector(".np-cm-checkpoint-dialog").scrollTop = 0;

    var rec = loadCheckpointRecord();
    if (score > rec.best_score || !rec.best_total) {
      rec.best_score = score;
      rec.best_total = total;
    }
    rec.last_run = { score: score, total: total, pct: pct, at: Date.now() };
    rec.missed = checkpointState.results.filter(function (r) { return !r.correct; }).map(function (r) {
      return { slide_index: r.slide_index, title: r.title, answer_index: r.answer_index };
    });
    saveCheckpointRecord(rec);

    var missedHtml = rec.missed.length
      ? rec.missed.map(function (m) {
          return (
            '<li><button type="button" class="np-cm-checkpoint-miss" data-cm-goto="' +
            m.slide_index +
            '">' +
            m.title +
            " · review slide</button></li>"
          );
        }).join("")
      : "<li>Perfect — every concept checked out.</li>";

    var nextLesson = lessonMeta.next_lesson_slug;
    var nextHtml = nextLesson
      ? '<a class="np-cm-checkpoint-btn np-cm-checkpoint-btn--accent" href="' +
        lessonHref(nextLesson) +
        '">Next lesson →</a>'
      : "";

    if (results) {
      results.hidden = false;
      results.innerHTML =
        '<div class="np-cm-checkpoint-score">' +
        '<span class="np-cm-checkpoint-score-num">' +
        pct +
        "%</span>" +
        "<p>" +
        score +
        " of " +
        total +
        " correct on this run.</p>" +
        (window.NPRoute
          ? '<p class="np-cm-checkpoint-best">Practice only. Check your independent progress in My plan.</p>'
          : rec.best_score > score
          ? "<p class=\"np-cm-checkpoint-best\">Best: " + rec.best_score + "/" + rec.best_total + "</p>"
          : "<p class=\"np-cm-checkpoint-best\">New personal best!</p>") +
        "</div>" +
        '<div class="np-cm-checkpoint-review">' +
        "<strong>Review if needed</strong><ul>" +
        missedHtml +
        "</ul></div>" +
        '<div class="np-cm-checkpoint-actions">' +
        '<button type="button" class="np-cm-checkpoint-btn np-cm-checkpoint-btn--ghost" data-cm-checkpoint-retry>Try again</button>' +
        '<button type="button" class="np-cm-checkpoint-btn" data-cm-checkpoint-close>Back to slides</button>' +
        nextHtml +
        "</div>";
      results.querySelectorAll("[data-cm-goto]").forEach(function (btn) {
        btn.onclick = function () {
          closeCheckpoint();
          goToSlideNumber(parseInt(btn.getAttribute("data-cm-goto"), 10));
        };
      });
      var retryBtn = results.querySelector("[data-cm-checkpoint-retry]");
      if (retryBtn) retryBtn.onclick = function () { openCheckpoint(); };
      results.querySelectorAll("[data-cm-checkpoint-close]").forEach(function (btn) {
        btn.onclick = closeCheckpoint;
      });
    }
  }

  function closeCheckpoint() {
    if (!checkpointEl) return;
    checkpointState.active = false;
    checkpointState.cursor = 0;
    checkpointState.results = [];
    checkpointEl.hidden = true;
    checkpointEl.setAttribute("aria-hidden", "true");
    checkpointEl.classList.remove("is-open");
    document.body.classList.remove("np-cm-checkpoint-open");
    var results = checkpointEl.querySelector("[data-cm-checkpoint-results]");
    var body = checkpointEl.querySelector("[data-cm-checkpoint-body]");
    var foot = checkpointEl.querySelector("[data-cm-checkpoint-foot]");
    if (results) {
      results.hidden = true;
      results.innerHTML = "";
    }
    if (body) body.innerHTML = "";
    if (foot) foot.hidden = false;
  }

  function openCheckpoint() {
    if (!checkpointEl || !checkpointItems.length) return;
    if ((window.NPRoute || window.UnitReader) && classroomSession) return;
    checkpointState.order = window.NPRoute ? window.NPRoute.review() : shuffleArray(checkpointItems);
    checkpointState.cursor = 0;
    checkpointState.results = [];
    checkpointState.active = true;
    checkpointEl.hidden = false;
    checkpointEl.setAttribute("aria-hidden", "false");
    checkpointEl.classList.add("is-open");
    document.body.classList.add("np-cm-checkpoint-open");
    var results = checkpointEl.querySelector("[data-cm-checkpoint-results]");
    if (results) {
      results.hidden = true;
      results.innerHTML = "";
    }
    renderCheckpointQuestion();
  }

  function sectionMastery(section) {
    var items = section.items || [];
    if (!items.length) return 0;
    var done = 0;
    items.forEach(function (item) {
      if (progress.done.indexOf(item.index) !== -1) done += 1;
    });
    return Math.round(100 * done / items.length);
  }

  function apCalcProgressPct() {
    var challenges = slides.filter(function (s) {
      return s.interactive || s.kind === "question" || s.kind === "practice" || s.kind === "example";
    });
    var total = challenges.length || slides.filter(function (s) { return s.kind !== "section"; }).length;
    if (!total) return 0;
    var done = progress.done.filter(function (n) {
      var s = slideByIndex(n);
      return s && (s.interactive || s.kind === "question" || s.kind === "practice" || s.kind === "example");
    }).length;
    return Math.min(100, Math.round(100 * done / total));
  }

  function updateKnowledgeMap() {
    if (!knowledgeListEl || !knowledgeMap.length) return;
    knowledgeListEl.innerHTML = knowledgeMap.map(function (section) {
      var pct = sectionMastery(section);
      return (
        '<li class="np-cm-knowledge-item">' +
        '<button type="button" class="np-cm-knowledge-btn" data-cm-goto-section="' +
        section.start_index +
        '">' +
        '<span class="np-cm-knowledge-name">' +
        section.title +
        "</span>" +
        '<span class="np-cm-knowledge-pct">' +
        pct +
        "%</span>" +
        '<span class="np-cm-knowledge-bar"><i style="width:' +
        pct +
        '%"></i></span>' +
        "</button></li>"
      );
    }).join("");
    knowledgeListEl.querySelectorAll("[data-cm-goto-section]").forEach(function (btn) {
      btn.onclick = function () {
        goToSlideNumber(parseInt(btn.getAttribute("data-cm-goto-section"), 10));
        if (window.Sat11Studio || (window.matchMedia && window.matchMedia("(max-width: 1100px)").matches)) {
          setOutlineOpen(false);
        }
      };
    });
  }

  function injectClosingCheckpointCta() {
    injectClosingNextLesson();
    if (!checkpointItems.length || bodyEl.querySelector("[data-cm-lesson-check-cta]")) return;
    var wrap = document.createElement("div");
    wrap.className = "cm-lesson-check-cta";
    wrap.setAttribute("data-cm-lesson-check-cta", "");
    wrap.innerHTML =
      '<div class="cm-lesson-check-cta-copy">' +
      "<strong>Ready to lock in this lesson?</strong>" +
      "<span>Take a " +
      checkpointItems.length +
      "-question check built from today's slides.</span></div>" +
      '<button type="button" class="cm-lesson-check-cta-btn" data-cm-open-checkpoint-inline>Start lesson check</button>';
    bodyEl.appendChild(wrap);
    var btn = wrap.querySelector("[data-cm-open-checkpoint-inline]");
    if (btn) btn.onclick = openCheckpoint;
  }

  function injectClosingNextLesson() {
    var nextSlug = lessonMeta.next_lesson_slug;
    if (!nextSlug || bodyEl.querySelector("[data-cm-next-lesson-cta]")) return;
    var wrap = document.createElement("div");
    wrap.className = "cm-next-lesson-cta";
    wrap.setAttribute("data-cm-next-lesson-cta", "");
    wrap.innerHTML =
      '<div class="cm-next-lesson-cta-copy">' +
      "<strong>Finished this lesson?</strong>" +
      "<span>Continue to the next deck in your unit path.</span></div>" +
      '<a class="cm-next-lesson-cta-btn" href="' +
      lessonHref(nextSlug) +
      '">Next lesson →</a>';
    bodyEl.appendChild(wrap);
  }

  function injectIntroOverview() {
    if (bodyEl.querySelector("[data-cm-intro-overview]")) return;
    var sectionCount = knowledgeMap.length;
    var challengeCount = lessonMeta.interactive_count || checkpointItems.length || lessonMeta.checkpoint_count || 0;
    var checkCount = checkpointItems.length || lessonMeta.checkpoint_count || 0;
    var wrap = document.createElement("div");
    wrap.className = "cm-intro-overview";
    wrap.setAttribute("data-cm-intro-overview", "");
    wrap.innerHTML =
      '<p class="cm-intro-overview-kicker">Lesson overview</p>' +
      '<ul class="cm-intro-overview-stats">' +
      (sectionCount ? "<li><strong>" + sectionCount + "</strong> sections</li>" : "") +
      (challengeCount ? "<li><strong>" + challengeCount + "</strong> challenges</li>" : "") +
      (checkCount ? "<li><strong>" + checkCount + "</strong> lesson-check questions</li>" : "") +
      "<li><strong>" + (lessonMeta.slide_count || slides.length) + "</strong> slides</li>" +
      "</ul>" +
      (checkCount
        ? '<button type="button" class="cm-intro-overview-check" data-cm-open-checkpoint-inline>Preview lesson check</button>'
        : "");
    bodyEl.appendChild(wrap);
    var checkBtn = wrap.querySelector("[data-cm-open-checkpoint-inline]");
    if (checkBtn && checkpointItems.length) checkBtn.onclick = openCheckpoint;
  }

  function loadStudyMode() {
    try {
      return localStorage.getItem(studyKey) !== "off";
    } catch (e) {
      return true;
    }
  }

  function saveStudyMode() {
    try {
      localStorage.setItem(studyKey, studyMode ? "on" : "off");
    } catch (e) {}
    root.classList.toggle("is-study-off", !studyMode);
    if (studyToggle) {
      studyToggle.setAttribute("aria-pressed", studyMode ? "true" : "false");
      studyToggle.classList.toggle("is-active", studyMode);
    }
    scheduleProgressSync();
  }

  function markViewed(slideIndex) {
    if (!progress.viewed) progress.viewed = [];
    if (progress.viewed.indexOf(slideIndex) === -1) {
      progress.viewed.push(slideIndex);
      saveProgress();
    }
  }

  function markDone(slideIndex) {
    if (progress.done.indexOf(slideIndex) === -1) {
      progress.done.push(slideIndex);
      saveProgress();
    }
  }

  function slideByIndex(n) {
    for (var i = 0; i < slides.length; i++) {
      if (slides[i].index === n) return slides[i];
    }
    return null;
  }

  function goToIndex(targetIdx, options) {
    if (targetIdx >= 0 && targetIdx < slides.length) {
      if (resumeOffered || (resumeEl && !resumeEl.hidden)) {
        consumeResumeBanner();
      }
      if(idx!==targetIdx)cancelInkGesture();
      idx = targetIdx;
      if (root.classList.contains("np-cm-viewer--ap-calc") && window.ApCalcLessonUI) {
        window.ApCalcLessonUI.markLessonStarted();
      }
      render();
    }
  }

  function goToSlideNumber(num, options) {
    for (var i = 0; i < slides.length; i++) {
      if (slides[i].index === num) {
        goToIndex(i, options);
        return;
      }
    }
  }

  function findNextChallenge(fromIdx) {
    for (var i = fromIdx + 1; i < slides.length; i++) {
      if (window.NPRoute?.optional(slides[i].index)) continue;
      var k = slides[i].kind;
      if (k === "question" || k === "practice" || k === "example") return slides[i];
    }
    return null;
  }

  function setOutlineOpen(open) {
    if (root.classList.contains("np-cm-viewer--ap-calc")) {
      if (open && root.classList.contains("is-path-hidden") && window.ApCalcLessonUI && window.ApCalcLessonUI.setPathMode) {
        window.ApCalcLessonUI.setPathMode("compact");
      }
      var mobilePath = window.matchMedia("(max-width: 1099px)").matches;
      if (mobilePath) {
        root.classList.toggle("is-path-drawer-open", open);
        root.classList.toggle("is-km-mobile-open", open);
        var kmBackdrop = root.querySelector("[data-cm-km-drawer-backdrop]");
        if (kmBackdrop) kmBackdrop.hidden = !open;
      }
    }
    root.classList.toggle("is-path-open", open);
    outlineToggles.forEach(function (btn) {
      btn.setAttribute("aria-pressed", open ? "true" : "false");
    });
  }

  function applyFilter(filter) {
    activeFilter = filter;
    filterBtns.forEach(function (btn) {
      var on = btn.getAttribute("data-cm-filter") === filter;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-selected", on ? "true" : "false");
    });
    outlineItems.forEach(function (item) {
      var group = item.getAttribute("data-cm-group") || "learn";
      var kind = item.getAttribute("data-cm-kind") || "";
      var show = filter === "all";
      if (!show && filter === "learn") {
        show = group === "learn" && kind !== "section";
      }
      if (!show && filter === "practice") {
        show = group === "practice";
      }
      item.classList.toggle("is-filtered-out", !show);
    });
  }

  function updateStudyStat() {
    if (!studyStatEl) return;
    var total = slides.filter(function (s) {
      return s.interactive || s.kind === "question" || s.kind === "practice" || s.kind === "example";
    }).length;
    var done = progress.done.filter(function (n) {
      var s = slideByIndex(n);
      return s && (s.interactive || s.kind === "question" || s.kind === "practice" || s.kind === "example");
    }).length;
    studyStatEl.textContent = done + " / " + total + " challenges";
  }

  function apCalcMasteryPct() {
    var cpRec = loadCheckpointRecord();
    if (cpRec.last_run && cpRec.last_run.pct != null) {
      return Math.min(100, Math.round(cpRec.last_run.pct));
    }
    if (cpRec.best_total) {
      return Math.min(100, Math.round(100 * cpRec.best_score / cpRec.best_total));
    }
    var challenges = slides.filter(function (s) {
      return s.interactive || s.kind === "question" || s.kind === "practice" || s.kind === "example";
    });
    var done = progress.done.filter(function (n) {
      var s = slideByIndex(n);
      return s && (s.interactive || s.kind === "question" || s.kind === "practice" || s.kind === "example");
    }).length;
    if (challenges.length && done === 0) return null;
    return 0;
  }

  function updateMastery() {
    var total = slides.filter(function (s) { return s.kind !== "section"; }).length;
    if (!total) return;
    var viewed = (progress.viewed || []).filter(function (n) {
      var s = slideByIndex(n);
      return s && s.kind !== "section";
    }).length;
    var done = progress.done.length;
    var slidePct = Math.min(100, Math.round(100 * (viewed * 0.35 + done * 0.45) / total));
    var cpRec = loadCheckpointRecord();
    var cpPct = cpRec.last_run ? cpRec.last_run.pct : (cpRec.best_total ? Math.round(100 * cpRec.best_score / cpRec.best_total) : 0);
    var isApCalc = root.classList.contains("np-cm-viewer--ap-calc");
    var pct = isApCalc ? apCalcMasteryPct() : (checkpointItems.length
      ? Math.min(100, Math.round(slidePct * 0.65 + cpPct * 0.35))
      : slidePct);
    var progressPct = isApCalc ? apCalcProgressPct() : slidePct;
    if (masteryPctEl) {
      masteryPctEl.textContent = pct == null ? "Not yet assessed" : (pct + "%");
    }
    if (masteryRingEl) {
      var ringPct = pct == null ? 0 : pct;
      var circ = 2 * Math.PI * 18;
      masteryRingEl.style.strokeDasharray = circ;
      masteryRingEl.style.strokeDashoffset = circ - (ringPct / 100) * circ;
    }
    if (sectionLabelEl && isApCalc) {
      sectionLabelEl.textContent = progressPct + "% progress · " + total + " slides";
    }
  }

  function syncOutlineDone() {
    outlineBtns.forEach(function (btn) {
      var n = parseInt(btn.getAttribute("data-cm-index"), 10);
      var done = progress.done.indexOf(n) !== -1;
      var viewed = (progress.viewed || []).indexOf(n) !== -1;
      btn.classList.toggle("is-done", done);
      btn.classList.toggle("is-viewed", viewed && !done);
    });
  }

  function loadFocusMode() {
    try {
      return sessionStorage.getItem(focusKey) === "1";
    } catch (e) {
      return false;
    }
  }

  function saveFocusMode(on) {
    try {
      sessionStorage.setItem(focusKey, on ? "1" : "0");
    } catch (e) {}
  }

  function getFullscreenElement() {
    return document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement || null;
  }

  function requestProjectionFullscreen() {
    var target = document.documentElement || root;
    var request =
      target.requestFullscreen ||
      target.webkitRequestFullscreen ||
      target.msRequestFullscreen;
    if (!request) return;
    try {
      var result = request.call(target);
      if (result && result.catch) result.catch(function () {});
    } catch (e) {}
  }

  function exitProjectionFullscreen() {
    if (!getFullscreenElement()) return;
    var exit =
      document.exitFullscreen ||
      document.webkitExitFullscreen ||
      document.msExitFullscreen;
    if (!exit) return;
    try {
      var result = exit.call(document);
      if (result && result.catch) result.catch(function () {});
    } catch (e) {}
  }

  function setFocusMode(on, options) {
    options = options || {};
    if (on) {
      pathOpenBeforeFocus = root.classList.contains("is-path-open");
      setOutlineOpen(false);
    } else if (pathOpenBeforeFocus) {
      setOutlineOpen(true);
    }
    root.classList.toggle("is-focus-mode", on);
    document.documentElement.classList.toggle("is-cm-projector", on);
    document.body.classList.toggle("is-cm-projector", on);
    if (focusToggle) {
      focusToggle.classList.toggle("is-active", on);
      focusToggle.setAttribute("aria-pressed", on ? "true" : "false");
      var label = focusToggle.querySelector(".np-cm-btn-label");
      if (label) label.textContent = on ? "Exit projector" : "Projector";
    }
    if (focusInlineExit) {
      focusInlineExit.hidden = !on;
    }
    if (coachEl && on) {
      coachEl.hidden = true;
    } else if (!on && slides[idx]) {
      updateCoach(slides[idx]);
    }
    if (options.fullscreen !== false) {
      if (on) requestProjectionFullscreen();
      else exitProjectionFullscreen();
    }
    saveFocusMode(on);
    document.dispatchEvent(new CustomEvent("np-cm-focus-mode", { detail: { on: on } }));
    // Projected algebra controls need pointer input. Keep an already open
    // pen as-is, and let the teacher choose when to start drawing.
    if (on && isInkTeacher() && !root.hasAttribute("data-algebra")) {
      openInkForTeaching({ tool: "pen", sizeKey: "s" });
    }
    if (on) window.requestAnimationFrame(resizeInkCanvas);
  }

  function exitFocusMode() {
    if (root.classList.contains("is-focus-mode")) {
      setFocusMode(false);
    }
  }

  function toggleFocusMode() {
    setFocusMode(!root.classList.contains("is-focus-mode"));
  }

  function isCanvasSlide(slide) {
    var kind = slide.kind || "lesson";
    return kind === "section" || kind === "closing" || kind === "intro" || kind === "content" || kind === "advice" || kind === "score";
  }

  function updateCoach(slide) {
    var kind = slide.kind || "lesson";
    var isApCalc = root.classList.contains("np-cm-viewer--ap-calc");
    var hideCoach = isCanvasSlide(slide) || (isApCalc && !slide.study_tip);
    if (coachEl) {
      coachEl.hidden = hideCoach;
    }
    if (coachTipEl) {
      coachTipEl.textContent = slide.study_tip || (isApCalc ? "" : "Work through each slide at your own pace.");
    }
    if (hintBtn) {
      if (slide.strategy_hint && studyMode && (kind === "question" || kind === "practice" || kind === "example")) {
        hintBtn.hidden = false;
        hintBtn.setAttribute("data-hint", slide.strategy_hint);
      } else {
        hintBtn.hidden = true;
      }
    }
    if (hintPanel) {
      hintPanel.hidden = true;
      hintPanel.textContent = "";
    }
    if (nextChallengeBtn) {
      var next = findNextChallenge(idx);
      if (next && !isCanvasSlide(slide) && (kind === "answer" || kind === "solution" || progress.done.indexOf(slide.index) !== -1)) {
        nextChallengeBtn.hidden = false;
        nextChallengeBtn.setAttribute("data-target", String(next.index));
      } else {
        nextChallengeBtn.hidden = true;
      }
    }
    if (reflectEl) {
      var showReflect = studyMode && (kind === "answer" || kind === "solution") && slide.question_index;
      reflectEl.hidden = !showReflect;
    }
  }

  function initSolutionPanel(panel) {
    if (!studyMode) {
      panel.classList.remove("cm-is-collapsed");
      return;
    }
    panel.classList.add("cm-is-collapsed");
  }

  function initStepBlocks(toolbar) {
    if (!studyMode) {
      root.querySelectorAll(".cm-step-block").forEach(function (b) {
        b.classList.remove("cm-step--hidden");
      });
      if (toolbar) toolbar.style.display = "none";
      return;
    }
    if (toolbar) toolbar.style.display = "";
    var blocks = Array.prototype.slice.call(root.querySelectorAll(".cm-step-block"));
    blocks.forEach(function (b, i) {
      b.classList.toggle("cm-step--hidden", i > 0);
    });
    var nextBtn = toolbar.querySelector("[data-cm-next-step]");
    var allBtn = toolbar.querySelector("[data-cm-show-all-steps]");

    function refresh() {
      var visible = blocks.filter(function (b) { return !b.classList.contains("cm-step--hidden"); }).length;
      if (nextBtn) {
        nextBtn.disabled = visible >= blocks.length;
        nextBtn.textContent = visible >= blocks.length
          ? "All steps shown"
          : "Next step (" + (visible + 1) + "/" + blocks.length + ")";
      }
    }

    if (nextBtn) {
      nextBtn.onclick = function () {
        for (var i = 0; i < blocks.length; i++) {
          if (blocks[i].classList.contains("cm-step--hidden")) {
            blocks[i].classList.remove("cm-step--hidden");
            blocks[i].classList.add("cm-step--revealing");
            window.setTimeout(function (el) {
              return function () { el.classList.remove("cm-step--revealing"); };
            }(blocks[i]), 320);
            if (window.MathJax && window.MathJax.typesetPromise) {
              window.MathJax.typesetPromise([blocks[i]]).catch(function () {});
            }
            break;
          }
        }
        refresh();
      };
    }
    if (allBtn) {
      allBtn.onclick = function () {
        blocks.forEach(function (b) { b.classList.remove("cm-step--hidden"); });
        if (window.MathJax && window.MathJax.typesetPromise) {
          window.MathJax.typesetPromise([bodyEl]).catch(function () {});
        }
        refresh();
      };
    }
    refresh();
  }

  function normalizeGridInValue(raw) {
    if (!raw) return "";
    return String(raw)
      .trim()
      .toLowerCase()
      .replace(/[\u2212\u2013\u2014]/g, "-")
      .replace(/\s+/g, "")
      .replace(/^=+/, "")
      .replace(/\\dfrac\{([^{}]+)\}\{([^{}]+)\}/g, "$1/$2")
      .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, "$1/$2")
      .replace(/\\cdot/g, "*")
      .replace(/\\times/g, "*")
      .replace(/[{}]/g, "");
  }

  function gridInMatches(input, acceptList) {
    var val = normalizeGridInValue(input);
    if (!val) return false;
    var normalized = (acceptList || []).map(normalizeGridInValue);
    if (normalized.indexOf(val) !== -1) return true;
    if (window.Sat11Studio) return window.Sat11Studio.matches(val, normalized);
    if (/^-?\d+\.?\d*$/.test(val)) {
      var num = parseFloat(val);
      for (var i = 0; i < normalized.length; i++) {
        if (/^-?\d+\.?\d*$/.test(normalized[i])) {
          if (Math.abs(parseFloat(normalized[i]) - num) < 0.001) return true;
        }
      }
    }
    return false;
  }

  function initGridIn(widget) {
    var slide = slides[idx];
    var locked = slide ? getLockedAnswer(slide.index) : null;
    if (locked) {
      applyLockedGridInState(widget, locked);
      return;
    }
    var input = widget.querySelector(".cm-grid-in-input");
    var checkBtn = widget.querySelector("[data-cm-check-grid-in]");
    var feedback = widget.querySelector(".cm-grid-in-feedback");
    var accept = [];
    try {
      accept = JSON.parse(widget.getAttribute("data-cm-accept") || "[]");
    } catch (e) {
      accept = [];
    }

    function refreshBtn() {
      if (!checkBtn) return;
      checkBtn.disabled = !input || !input.value.trim() || widget.classList.contains("is-checked");
    }

    if (input) {
      input.addEventListener("input", refreshBtn);
      input.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter" && checkBtn && !checkBtn.disabled) {
          ev.preventDefault();
          checkBtn.click();
        }
      });
    }

    if (checkBtn) {
      checkBtn.onclick = function () {
        if (!input || widget.classList.contains("is-checked")) return;
        if (getLockedAnswer(slides[idx].index)) {
          applyLockedGridInState(widget, getLockedAnswer(slides[idx].index));
          return;
        }
        var isCorrect = gridInMatches(input.value, accept);
        var selectedValue = input.value || "";
        var correctValue = (accept && accept.length ? accept[0] : "");
        markDone(slides[idx].index);
        recordPhase3Answer(slides[idx].index, selectedValue, correctValue, !!isCorrect);
        applyLockedGridInState(widget, {
          selected: selectedValue,
          correct: correctValue,
          is_correct: !!isCorrect,
          locked: true,
        });
        submitClassroomResponse({
          slide_index: slides[idx].index,
          question_title: slides[idx].title || "",
          selected_answer: selectedValue,
          correct_answer: correctValue,
          is_correct: !!isCorrect,
        });
        maybeRevealPhase3ScoreAfterLastQuestion(slides[idx]);
      };
    }
    refreshBtn();
  }

  function initMcq(mcq) {
    var slide = slides[idx];
    var locked = slide ? getLockedAnswer(slide.index) : null;
    if (locked) {
      applyLockedMcqState(mcq, locked);
      return;
    }
    var selected = null;
    var choices = Array.prototype.slice.call(mcq.querySelectorAll(".cm-mcq-choice"));
    var checkBtn = mcq.querySelector("[data-cm-check-mcq]");
    var skipBtn = mcq.querySelector("[data-cm-go-answer]");

    choices.forEach(function (btn) {
      btn.onclick = function () {
        if (mcq.classList.contains("is-checked") || getLockedAnswer(slides[idx].index)) return;
        choices.forEach(function (c) { c.classList.remove("is-selected"); });
        btn.classList.add("is-selected");
        selected = btn.getAttribute("data-choice");
        if (checkBtn) checkBtn.disabled = false;
      };
    });

    if (checkBtn) {
      checkBtn.onclick = function () {
        if (!selected || mcq.classList.contains("is-checked")) return;
        if (getLockedAnswer(slides[idx].index)) {
          applyLockedMcqState(mcq, getLockedAnswer(slides[idx].index));
          return;
        }
        var correct = mcq.getAttribute("data-cm-correct");
        var isCorrect = !!(correct && selected === correct);
        markDone(slides[idx].index);
        recordPhase3Answer(slides[idx].index, selected, correct || "", isCorrect);
        applyLockedMcqState(mcq, {
          edition: window.UnitReader ? "algebra-1" : undefined,
          selected: selected,
          correct: correct || "",
          is_correct: isCorrect,
          locked: true,
        });
        submitClassroomResponse({
          slide_index: slides[idx].index,
          question_title: slides[idx].title || "",
          selected_answer: selected,
          correct_answer: correct || "",
          is_correct: !!isCorrect,
        });
        maybeRevealPhase3ScoreAfterLastQuestion(slides[idx]);
      };
    }

    if (skipBtn) {
      skipBtn.onclick = function () {
        var current = slides[idx];
        if (current && getLockedAnswer(current.index)) return;
        if (current && current.answer_index) {
          markDone(current.index);
          goToSlideNumber(current.answer_index);
        }
      };
    }
  }

  function bindInteractivity(slide) {
    bodyEl.querySelectorAll("[data-cm-jump-section]").forEach(function (btn) {
      btn.onclick = function () {
        var target = parseInt(btn.getAttribute("data-cm-jump-section"), 10);
        if (target) goToSlideNumber(target);
      };
    });
    bodyEl.querySelectorAll("[data-cm-solution-panel]").forEach(initSolutionPanel);
    bodyEl.querySelectorAll("[data-cm-reveal-solution]").forEach(function (btn) {
      btn.onclick = function () {
        var panel = bodyEl.querySelector("[data-cm-solution-panel]");
        if (panel) {
          panel.classList.remove("cm-is-collapsed");
          panel.classList.add("cm-is-revealing");
          if (window.MathJax && window.MathJax.typesetPromise) {
            window.MathJax.typesetPromise([panel]).catch(function () {});
          }
        }
        var banner = bodyEl.querySelector("[data-cm-try-banner]");
        if (banner) banner.classList.add("is-dismissed");
        markDone(slide.index);
        updateCoach(slide);
      };
    });
    bodyEl.querySelectorAll("[data-cm-go-answer]").forEach(function (btn) {
      if (btn.closest(".cm-mcq-interactive")) return;
      btn.onclick = function () {
        if (slide.answer_index) {
          markDone(slide.index);
          goToSlideNumber(slide.answer_index);
        }
      };
    });
    var stepsToolbar = bodyEl.querySelector("[data-cm-steps-toolbar]");
    if (stepsToolbar) initStepBlocks(stepsToolbar);
    bodyEl.querySelectorAll("[data-cm-mcq]").forEach(initMcq);
    bodyEl.querySelectorAll("[data-cm-strategy-details]").forEach(function (details) {
      if (details._cmStrategyBound) return;
      details._cmStrategyBound = true;
      details.addEventListener("toggle", function () {
        if (!details.open || !studyMode) return;
        details.setAttribute("data-cm-strategy-used", "1");
      });
    });
    bodyEl.querySelectorAll("[data-cm-grid-in]").forEach(initGridIn);
    restoreLockedAnswerOnSlide(slide);
    if (root.classList.contains("np-cm-viewer--ap-calc") && window.ApCalcLessonUI) {
      window.ApCalcLessonUI.markLessonStarted();
    }
    if (window.Sat11Studio) {
      window.Sat11Studio.mount(slide, bodyEl, progress.answers || {}, guardedGoToSlideNumber);
    }
    document.dispatchEvent(new CustomEvent("np-cm-slide-rendered", { detail: { index: slide.index } }));
    if (typeof window.initApCalcLesson === "function") {
      window.initApCalcLesson(bodyEl);
    }
    bodyEl.addEventListener("ap-math-lab-state", function (ev) {
      mergeApCalcLabEvent(ev.detail || {});
    });

    if ((slide.kind === "question" || slide.kind === "practice") && studyMode && !getLockedAnswer(slide.index)) {
      var focusInput = bodyEl.querySelector(".cm-grid-in-input:not(.is-locked)");
      if (focusInput) {
        window.setTimeout(function () {
          try {
            focusInput.focus({ preventScroll: true });
          } catch (e) {
            focusInput.focus();
          }
        }, 280);
      }
    }
  }

  function render() {
    if (window.NPTurn && slides[idx]) return window.NPTurn.route(slides[idx].index, renderContent);
    return renderContent();
  }

  function renderContent() {
    var slide = slides[idx];
    if (!slide) return;
    var kind = slide.kind || "lesson";
    var canvas = isCanvasSlide(slide);

    var template = slide.template || "";
    slideEl.className = "np-cm-slide np-cm-slide--" + kind
      + (template ? " np-cm-slide--" + template : "")
      + (canvas ? " np-cm-slide--canvas" : "") + " is-entering";
    if (deckEl) {
      deckEl.classList.toggle("is-canvas-mode", canvas);
    }
    if (slideHeadEl) {
      slideHeadEl.hidden = canvas;
    }
    window.setTimeout(function () { slideEl.classList.remove("is-entering"); }, 420);

    bodyEl.innerHTML = slide.html || "";
    titleEl.textContent = slide.title || ("Slide " + slide.index);
    if (sectionEl) {
      sectionEl.textContent = slide.section ? slide.section : "";
    }
    badgeEl.textContent = String(slide.index).padStart(2, "0");
    counterEl.textContent = slide.index + " / " + slides.length;
    if (railCounterEl) railCounterEl.textContent = slide.index + " / " + slides.length;
    if (kindPill) {
      kindPill.textContent = kindLabels[kind] || "Lesson";
      kindPill.className = "np-cm-kind-pill np-cm-kind-pill--" + kind;
    }
    if (progressEl) {
      progressEl.style.width = String(Math.round(100 * slide.index / slides.length)) + "%";
    }
    if (pathCurrentEl && slide.section) {
      pathCurrentEl.textContent = slide.section;
    }
    if (sectionLabelEl && slide.section) {
      sectionLabelEl.textContent = slide.section + " · " + slides.length + " slides";
    }
    if (stageEl) stageEl.scrollTop = 0;

    markViewed(slide.index);
    if (idx > 0 && resumeEl && !resumeEl.hidden) {
      consumeResumeBanner();
    }

    outlineBtns.forEach(function (btn) {
      var active = String(btn.getAttribute("data-cm-index")) === String(slide.index);
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-current", active ? "true" : "false");
      if (active) btn.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });

    bindInteractivity(slide);
    renderLiveResults(slide);
    updateCoach(slide);
    syncPaceTimer(slide);
    updateClassroomPaceBadge();
    publishCurrentClassroomSlide();
    ensureInkLayer();
    selectInkPage();
    if(classroomSession)inkJournal.refresh(true);
    if (kind === "intro" && !root.classList.contains("np-cm-viewer--ap-calc")) injectIntroOverview();
    if (kind === "closing" && !window.UnitReader) injectClosingCheckpointCta();
    if (kind === "score") {
      if (isSupervisorScoreView()) {
        // Supervisor SCORE page = everyone, not the teacher's personal score.
        var paintClass = function () {
          if (!slides[idx] || slides[idx].kind !== "score") return;
          renderSupervisorScoreSlide(classroomSummary);
        };
        paintClass();
        loadClassroomSummary().then(paintClass);
      } else {
        fetchPhase3SatScore(function (data) {
          if (!slides[idx] || slides[idx].kind !== "score") return;
          var html = buildPhase3ScoreHtml(data, { showContinue: false, forcePersonal: true });
          slides[idx].html = html;
          bodyEl.innerHTML = html;
          animatePhase3ScoreNumber(bodyEl, data.sat_math_score);
          // Student Next after Q22 also gets the cinematic pop once.
          if (!phase3ScoreOverlayShown && !root.classList.contains("is-sat-score-reveal")) {
            showPhase3ScoreReveal(data);
          }
        });
      }
    }

    if (window.MathJax) {
      if (window.MathJax.typesetClear) window.MathJax.typesetClear([bodyEl, titleEl]);
      if (window.MathJax.typesetPromise) return window.MathJax.typesetPromise([bodyEl, titleEl]).catch(function () {});
    }
  }

  function guardedNavigate(delta) {
    if (isClassroomFollower()) {
      loadClassroomSession();
      return;
    }
    // Only sequential moves follow the course route. Direct links and live
    // classroom messages keep their original slide IDs, including extensions.
    if (window.NPRoute && window.NPRoute.move(slides[idx].index, delta)) return;
    go(delta);
  }

  function guardedGoToSlideNumber(num) {
    if (isClassroomFollower()) {
      loadClassroomSession();
      return;
    }
    goToSlideNumber(num);
  }

  function go(delta) {
    if (window.Sat11Edition && (idx + delta < 0 || idx + delta >= slides.length)) {
      if (delta > 0) root.querySelector("[data-cm-next]").click();
      return;
    }
    if (resumeOffered || (resumeEl && !resumeEl.hidden)) {
      consumeResumeBanner();
    }
    cancelInkGesture();
    idx = (idx + delta + slides.length) % slides.length;
    if (root.classList.contains("np-cm-viewer--ap-calc") && window.ApCalcLessonUI) {
      window.ApCalcLessonUI.markLessonStarted();
    }
    render();
  }

  outlineToggles.forEach(function (btn) {
    btn.addEventListener("click", function () {
      setOutlineOpen(!root.classList.contains("is-path-open"));
    });
  });

  filterBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      applyFilter(btn.getAttribute("data-cm-filter") || "all");
    });
  });

  if (studyToggle) {
    studyToggle.addEventListener("click", function () {
      studyMode = !studyMode;
      saveStudyMode();
      render();
    });
  }

  if (focusToggle) {
    focusToggle.addEventListener("click", toggleFocusMode);
  }
  focusExitBtns.forEach(function (btn) {
    btn.addEventListener("click", exitFocusMode);
  });
  ["fullscreenchange", "webkitfullscreenchange", "MSFullscreenChange"].forEach(function (eventName) {
    document.addEventListener(eventName, function () {
      if (getFullscreenElement() && root.classList.contains("is-focus-mode")) {
        window.requestAnimationFrame(resizeInkCanvas);
      }
      if (!getFullscreenElement() && root.classList.contains("is-focus-mode")) {
        setFocusMode(false, { fullscreen: false });
      }
    });
  });

  if (hintBtn && hintPanel) {
    hintBtn.addEventListener("click", function () {
      var hint = hintBtn.getAttribute("data-hint") || "";
      hintPanel.textContent = hint;
      hintPanel.hidden = !hintPanel.hidden;
    });
  }

  if (resumeGoBtn) {
    resumeGoBtn.addEventListener("click", function () {
      var target = parseInt(progress.last_slide_index, 10) || 1;
      consumeResumeBanner();
      goToSlideNumber(target);
    });
  }
  if (resumeDismissBtn) {
    resumeDismissBtn.addEventListener("click", function () {
      consumeResumeBanner();
    });
  }

  if (nextChallengeBtn) {
    nextChallengeBtn.addEventListener("click", function () {
      var target = parseInt(nextChallengeBtn.getAttribute("data-target"), 10);
      if (target) goToSlideNumber(target);
    });
  }

  var gotItBtn = root.querySelector("[data-cm-got-it]");
  var reviewBtn = root.querySelector("[data-cm-review-again]");
  if (gotItBtn) {
    gotItBtn.addEventListener("click", function () {
      markDone(slides[idx].index);
      if (reflectEl) reflectEl.hidden = true;
      var next = findNextChallenge(idx);
      if (next) goToSlideNumber(next.index);
    });
  }
  if (reviewBtn) {
    reviewBtn.addEventListener("click", function () {
      if (stageEl) stageEl.scrollTop = 0;
      var toolbar = bodyEl.querySelector("[data-cm-steps-toolbar]");
      if (toolbar) {
        root.querySelectorAll(".cm-step-block").forEach(function (b) { b.classList.remove("cm-step--hidden"); });
      }
    });
  }

  root.querySelector("[data-cm-prev]").addEventListener("click", function () { guardedNavigate(-1); });
  root.querySelector("[data-cm-next]").addEventListener("click", function () { guardedNavigate(1); });

  document.querySelectorAll("[data-cm-open-checkpoint]").forEach(function (btn) {
    btn.addEventListener("click", openCheckpoint);
  });
  if (checkpointEl) {
    checkpointEl.addEventListener("click", function (e) {
      if (e.target.closest("[data-cm-checkpoint-close]")) {
        e.preventDefault();
        e.stopPropagation();
        closeCheckpoint();
      }
    });
    var cpNext = checkpointEl.querySelector("[data-cm-checkpoint-next]");
    if (cpNext) {
      cpNext.addEventListener("click", function () {
        checkpointState.cursor += 1;
        renderCheckpointQuestion();
      });
    }
  }

  outlineBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var target = parseInt(btn.getAttribute("data-cm-index"), 10);
      if (target > 0) {
        guardedGoToSlideNumber(target);
        if (window.Sat11Studio || (window.matchMedia && window.matchMedia("(max-width: 1100px)").matches)) {
          setOutlineOpen(false);
        }
      }
    });
  });

  document.addEventListener("keydown", function (e) {
    var tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || tag === "MATH-FIELD") return;
    if (e.target && e.target.isContentEditable) return;
    if (e.target && e.target.closest && e.target.closest("#s11-dialog")) return;
    if(e.defaultPrevented||e.isComposing||e.target?.closest?.("#np-board-panel,#np-desmos-panel,math-field,[contenteditable=true],dialog,.np-cm-formula-pad"))return;
    if(window.NpBoard?.isOpen()||window.NpDesmos?.isOpen())return;
    if(e.metaKey||e.ctrlKey||e.altKey){
      if(isInkTeacher()&&inkExpanded&&!e.altKey&&(e.metaKey||e.ctrlKey)&&/^[zy]$/i.test(e.key)){
        e.preventDefault();
        inkJournal.undo(e.shiftKey||e.key.toLowerCase()==="y");
      }
      return;
    }
    if (document.documentElement.classList.contains("np-board-is-open")) {
      // Board owns keyboard while open (typing formulas / pen undo).
      if (e.key !== "Escape") return;
    }
    if (e.key === "Escape" && checkpointEl && checkpointEl.classList.contains("is-open")) {
      e.preventDefault();
      closeCheckpoint();
      return;
    }
    if (checkpointState.active && (window.NPRoute || window.UnitReader)) return;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); guardedNavigate(1); }
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); guardedNavigate(-1); }
    if ((e.key === "p" || e.key === "P") && e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey && isInkTeacher() && !window.NpBoard) {
      e.preventDefault();
      toggleInkToolbar();
      return;
    }
    if(isInkTeacher() && inkExpanded && !e.shiftKey){
      if(e.key==="Escape"&&(inkPendingStamp||inkPendingLatex)){
        e.preventDefault();inkDockEl.querySelector('[data-ink-tool="math"]').click();return;
      }
      var letter=e.key.toLowerCase();
      if(letter==="u"){e.preventDefault();inkJournal.undo(false);return;}
      var tool={p:"pen",v:"cursor",m:"smart",g:"math",h:"highlighter",e:"eraser",l:"laser",f:"math"}[letter];
      if(tool){
        e.preventDefault();
        inkDockEl.querySelector('[data-ink-tool="'+tool+'"]').click();
        if(letter==="f")openFormulaPad();
        return;
      }
    }
    if ((e.key === "[" || e.key === "]") && isInkTeacher() && inkExpanded) {
      e.preventDefault();
      stepInkSize(e.key === "]" ? 1 : -1);
      return;
    }
    if (e.key === "f" || e.key === "F") { e.preventDefault(); toggleFocusMode(); }
    if (e.key === "Escape" && root.classList.contains("is-focus-mode")) {
      e.preventDefault();
      exitFocusMode();
    }
  });

  saveStudyMode();
  applyFilter("all");
  syncOutlineDone();
  updateStudyStat();
  updateMastery();
  updateKnowledgeMap();
  loadClassroomSession();
  if (classroomActiveApi) {
    var pollJitter = 0;
    try {
      pollJitter = parseInt(sessionStorage.getItem("cmPollJitter") || "0", 10);
      if (!pollJitter) {
        pollJitter = Math.floor(Math.random() * 800);
        sessionStorage.setItem("cmPollJitter", String(pollJitter));
      }
    } catch (e) {
      pollJitter = Math.floor(Math.random() * 800);
    }
    window.setTimeout(function () {
      loadClassroomSession();
      window.setInterval(loadClassroomSession, 2500);
    }, pollJitter);
    // Background tabs throttle timers; resync immediately when the student
    // comes back so they land on the teacher's current slide right away.
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) loadClassroomSession();
    });
    window.addEventListener("focus", loadClassroomSession);
    window.addEventListener("pageshow", function () { loadClassroomSession(); });
  }
  if (classroomSummaryApi) {
    loadClassroomSummary();
    classroomSummaryTimer = window.setInterval(loadClassroomSummary, 4000);
    window.addEventListener("beforeunload", function () {
      if (classroomSummaryTimer) window.clearInterval(classroomSummaryTimer);
    });
  }
  if (window.matchMedia && window.matchMedia("(min-width: 1101px)").matches) {
    if (!window.Sat11Studio && !loadFocusMode() && !root.classList.contains("np-cm-viewer--ap-calc")) {
      setOutlineOpen(true);
    }
  }
  if (isInkTeacher()) {
    loadInkPrefs();
    updateInkDock();
  }
  window.NpInk = {
    available: function () { return isInkTeacher(); },
    toggle: function () { toggleInkToolbar(); },
    isOpen: function () { return !!inkExpanded && inkTool!=="cursor"; },
    isExpanded: function(){return inkExpanded;},
    placeFormula:beginFormulaPlacement
  };
  window.NpTeach.mount(root);
  setFocusMode(loadFocusMode(), { fullscreen: false });
  ensurePhase3ScoreSlide();
  if (!progress.answers) progress.answers = {};
  var initialSlide = parseInitialSlide();
  if (initialSlide > 0) {
    goToSlideNumber(initialSlide);
  }
  loadRemoteProgress().then(function () {
    if (!progress.answers) progress.answers = {};
    if (initialSlide <= 0 && progress.last_slide_index > 1) {
      showResumeBanner();
    }
    render();
  });
})();
