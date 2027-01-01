"use strict";

(() => {
  const DENSITY_LABELS = {
    VERY_LOW: "VERY_LOW (15%)",
    LOW: "LOW (30%)",
    MEDIUM: "MEDIUM (55%)",
    HIGH: "HIGH (75%)",
    VERY_HIGH: "VERY_HIGH (95%)",
  };

  const SIZE_PRESET_LABELS = {
    XS: "XS (3%)",
    S: "S (4%)",
    M: "M (6%)",
    L: "L (9%)",
    XL: "XL (12%)",
    XXL: "XXL (15%)",
  };

  const DIR_BADGE = {
    RIGHT: "RIGHT →",
    LEFT: "← LEFT",
    BOTTOM: "↓ BOTTOM",
    TOP: "↑ TOP",
  };

  const state = {
    direction: "LEFT",
    patternType: "round",
    density: "HIGH",
    sizeMode: "preset", // "preset" | "px" | "pct"
    sizePreset: "S",
    sizePx: 10,
    sizePct: 4,
    gap: 1,
    maxNumberOfLines: 0, // 0 => auto (undefined)
    lineEndMode: "diagonal",
    color: "#f8a100",
    reuse: false,
    isBackgroundImage: false,
    showGuides: false,
    lightCanvas: false,
    animating: false,
    phase: 0,
  };

  let animTimer = null;

  // DOM references
  const container = document.getElementById("pattern-container");
  const overlaySvg = document.getElementById("geometry-overlay");
  const stageViewport = document.getElementById("stage-viewport");
  const canvasSizeSelect = document.getElementById("canvas-size-select");
  const badgeWidth = document.getElementById("badge-width");
  const badgeHeight = document.getElementById("badge-height");
  const badgeDirection = document.getElementById("badge-direction");

  const btnRegenerate = document.getElementById("btn-regenerate");
  const btnAnimate = document.getElementById("btn-animate");
  const btnGuides = document.getElementById("btn-guides");
  const btnCanvasTheme = document.getElementById("btn-canvas-theme");

  const valDirection = document.getElementById("val-direction");
  const valPatternType = document.getElementById("val-pattern-type");
  const valDensity = document.getElementById("val-density");
  const valSize = document.getElementById("val-size");
  const valGap = document.getElementById("val-gap");
  const valMaxLines = document.getElementById("val-max-lines");
  const valColor = document.getElementById("val-color");

  const inputSizePx = document.getElementById("input-size-px");
  const inputSizePct = document.getElementById("input-size-pct");
  const wrapSizePresets = document.getElementById("ctrl-size-presets");
  const wrapSizePx = document.getElementById("ctrl-size-px-wrap");
  const wrapSizePct = document.getElementById("ctrl-size-pct-wrap");

  const inputGap = document.getElementById("input-gap");
  const inputMaxLines = document.getElementById("input-max-lines");
  const selectLineEnd = document.getElementById("select-line-end");
  const inputColor = document.getElementById("input-color");
  const toggleReuse = document.getElementById("toggle-reuse");
  const toggleBgMode = document.getElementById("toggle-bg-mode");

  // Metrics DOM
  const statDotSize = document.getElementById("stat-dot-size");
  const statSizeMode = document.getElementById("stat-size-mode");
  const statLineGap = document.getElementById("stat-line-gap");
  const statPitch = document.getElementById("stat-pitch");
  const statLinesDots = document.getElementById("stat-lines-dots");
  const statRefs = document.getElementById("stat-refs");
  const statMarginGap = document.getElementById("stat-margin-gap");
  const statTotalSpan = document.getElementById("stat-total-span");
  const statRenderMode = document.getElementById("stat-render-mode");
  const centeringEquation = document.getElementById("centering-equation");
  const line0Code = document.getElementById("line0-code");

  // Main Patron instance + 4 symmetry preview instances
  const patron = new Patron();
  const symDirections = ["RIGHT", "LEFT", "BOTTOM", "TOP"];
  const symInstances = {};
  for (const dir of symDirections) {
    symInstances[dir] = new Patron({ direction: dir });
  }

  function getLineEndFunction(mode) {
    if (mode === "full") return undefined;
    if (mode === "diagonal") {
      return ({ referenceSize, i, stats }) => {
        const n = Math.max(1, stats.numberOfLines);
        return referenceSize * (1 - i / (n + 1));
      };
    }
    if (mode === "wave") {
      return ({ referenceSize, i }) => {
        const wave = Math.sin((i + state.phase) / 3.2);
        return referenceSize * (0.55 + 0.35 * wave);
      };
    }
    if (mode === "arch") {
      return ({ referenceSize, i, stats }) => {
        const n = Math.max(1, stats.numberOfLines - 1);
        const t = i / n; // 0..1
        return referenceSize * (0.2 + 0.78 * Math.sin(Math.PI * t));
      };
    }
    if (mode === "steps") {
      return ({ referenceSize, i }) => {
        const step = ((i + Math.floor(state.phase)) % 5) + 1;
        return referenceSize * (0.18 * step);
      };
    }
    return undefined;
  }

  function getEffectiveSizeInput() {
    if (state.sizeMode === "preset") return state.sizePreset;
    if (state.sizeMode === "px") return `${state.sizePx}px`;
    return `${state.sizePct}%`;
  }

  function applyConfigToInstance(instance, directionOverride) {
    instance.direction = directionOverride || state.direction;
    instance.patternType = state.patternType;
    instance.density = state.density;
    instance.size = getEffectiveSizeInput();
    instance.gap = state.gap;
    instance.maxNumberOfLines =
      state.maxNumberOfLines > 0 ? state.maxNumberOfLines : undefined;
    instance.color = state.color;
    instance.customLineEnd = getLineEndFunction(state.lineEndMode);
    instance.isReusingLastPattern = state.reuse;
    instance.isBackgroundImage =
      directionOverride ? false : state.isBackgroundImage;
  }

  function renderGuides(stats) {
    const w = container.offsetWidth;
    const h = container.offsetHeight;
    overlaySvg.setAttribute("width", String(w));
    overlaySvg.setAttribute("height", String(h));
    overlaySvg.setAttribute("viewBox", `0 0 ${w} ${h}`);

    if (!state.showGuides) {
      overlaySvg.classList.remove("visible");
      overlaySvg.innerHTML = "";
      return;
    }

    overlaySvg.classList.add("visible");
    const horizontal = state.direction === "RIGHT" || state.direction === "LEFT";
    const pitch = stats.dotSize + stats.lineGap;
    let markup = "";

    // Margin shaded bands
    if (stats.marginGap > 0) {
      if (horizontal) {
        markup += `<rect x="0" y="0" width="${w}" height="${stats.marginGap}" fill="rgba(217,93,36,0.2)" />`;
        markup += `<rect x="0" y="${h - stats.marginGap}" width="${w}" height="${stats.marginGap}" fill="rgba(217,93,36,0.2)" />`;
      } else {
        markup += `<rect x="0" y="0" width="${stats.marginGap}" height="${h}" fill="rgba(217,93,36,0.2)" />`;
        markup += `<rect x="${w - stats.marginGap}" y="0" width="${stats.marginGap}" height="${h}" fill="rgba(217,93,36,0.2)" />`;
      }
    }

    // Centerlines for every generated line
    for (let i = 0; i < stats.numberOfLines; i++) {
      const pos = stats.marginGap + stats.dotSize / 2 + i * pitch;
      if (horizontal) {
        markup += `<line x1="0" y1="${pos}" x2="${w}" y2="${pos}" stroke="rgba(217,93,36,0.55)" stroke-width="1" stroke-dasharray="3 3" />`;
      } else {
        markup += `<line x1="${pos}" y1="0" x2="${pos}" y2="${h}" stroke="rgba(217,93,36,0.55)" stroke-width="1" stroke-dasharray="3 3" />`;
      }
    }

    // Highlight anchor edge
    if (state.direction === "RIGHT") {
      markup += `<line x1="1.5" y1="0" x2="1.5" y2="${h}" stroke="#d95d24" stroke-width="3" />`;
    } else if (state.direction === "LEFT") {
      markup += `<line x1="${w - 1.5}" y1="0" x2="${w - 1.5}" y2="${h}" stroke="#d95d24" stroke-width="3" />`;
    } else if (state.direction === "BOTTOM") {
      markup += `<line x1="0" y1="1.5" x2="${w}" y2="1.5" stroke="#d95d24" stroke-width="3" />`;
    } else if (state.direction === "TOP") {
      markup += `<line x1="0" y1="${h - 1.5}" x2="${w}" y2="${h - 1.5}" stroke="#d95d24" stroke-width="3" />`;
    }

    overlaySvg.innerHTML = markup;
  }

  function updateMetrics(stats) {
    const w = container.offsetWidth;
    const h = container.offsetHeight;
    badgeWidth.textContent = `${w} px`;
    badgeHeight.textContent = `${h} px`;
    badgeDirection.textContent = DIR_BADGE[state.direction];

    statDotSize.textContent = `${stats.dotSize} px`;
    statSizeMode.textContent =
      state.sizeMode === "preset"
        ? `preset ${state.sizePreset} (${Math.round(patron.size * 100)}% of min)`
        : state.sizeMode === "pct"
          ? `${state.sizePct}% of min(${w}, ${h})`
          : `fixed ${state.sizePx}px`;

    const pitch = Math.round((stats.dotSize + stats.lineGap) * 100) / 100;
    statLineGap.textContent = `${stats.lineGap} px`;
    statPitch.textContent = `pitch: ${pitch} px`;

    statLinesDots.textContent = `${stats.numberOfLines} × ${stats.numberOfDots}`;
    statRefs.textContent = `len: ${stats.referenceSize}px · stack: ${stats.maxPatronSize}px`;

    statMarginGap.textContent = `${stats.marginGap} px`;
    statTotalSpan.textContent = `span: ${stats.totalPatronSize} px`;

    const sumCheck =
      Math.round((stats.totalPatronSize + stats.marginGap * 2) * 100) / 100;
    centeringEquation.textContent = `${stats.totalPatronSize} + 2×${stats.marginGap} = ${sumCheck} / ${stats.maxPatronSize} px`;

    statRenderMode.textContent = state.isBackgroundImage
      ? "CSS background-image (base64)"
      : "Inline <svg>";

    // Inspect first rendered SVG <line>
    let firstLine = null;
    if (!state.isBackgroundImage) {
      firstLine = container.querySelector(".patron-svg line");
    } else if (container.style.backgroundImage.includes("base64,")) {
      try {
        const b64 = container.style.backgroundImage
          .split("base64,")[1]
          .replace(/["')]+$/, "");
        const decoded = window.atob(b64);
        const doc = new DOMParser().parseFromString(decoded, "image/svg+xml");
        firstLine = doc.querySelector("line");
      } catch (_) {
        firstLine = null;
      }
    }

    if (firstLine) {
      const x1 = firstLine.getAttribute("x1");
      const y1 = firstLine.getAttribute("y1");
      const x2 = firstLine.getAttribute("x2");
      const y2 = firstLine.getAttribute("y2");
      const sw = firstLine.getAttribute("stroke-width");
      const cap = firstLine.getAttribute("stroke-linecap");
      const dash = firstLine.getAttribute("stroke-dasharray") || "";
      const dashPreview =
        dash.length > 96 ? `${dash.slice(0, 96)} …` : dash;
      line0Code.textContent = `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="${sw}" stroke-linecap="${cap}"\n      stroke-dasharray="${dashPreview}" />`;
    } else {
      line0Code.textContent = "(No visible lines rendered for current settings)";
    }
  }

  function renderSymmetryStrip() {
    for (const dir of symDirections) {
      const box = document.getElementById(`sym-${dir}`);
      if (!box) continue;
      const inst = symInstances[dir];
      applyConfigToInstance(inst, dir);
      // Keep symmetry strip readable even with huge fixed px
      if (state.sizeMode === "px" && state.sizePx > 14) {
        inst.size = "8px";
      }
      inst.createPatron(box);
    }
  }

  function syncMaxLinesControl(stats) {
    const maxFit = Math.max(1, stats.maxFittingLines || 1);
    inputMaxLines.max = String(maxFit);
    if (state.maxNumberOfLines > maxFit) {
      state.maxNumberOfLines = maxFit;
    }
    inputMaxLines.value = String(state.maxNumberOfLines);
    valMaxLines.textContent =
      state.maxNumberOfLines === 0
        ? `Auto (${stats.maxFittingLines})`
        : `${stats.numberOfLines} / ${stats.maxFittingLines}`;
  }

  function renderAll() {
    applyConfigToInstance(patron);
    patron.createPatron(container);
    const stats = patron.getStats();
    syncMaxLinesControl(stats);
    renderGuides(stats);
    updateMetrics(stats);
    renderSymmetryStrip();
  }

  function syncControlUI() {
    // Segmented helpers
    function setActive(groupId, value) {
      const el = document.getElementById(groupId);
      if (!el) return;
      el.querySelectorAll(".seg-btn").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.val === String(value));
      });
    }

    setActive("ctrl-direction", state.direction);
    setActive("ctrl-pattern-type", state.patternType);
    setActive("ctrl-density", state.density);
    setActive("ctrl-size-mode", state.sizeMode);
    setActive("ctrl-size-presets", state.sizePreset);

    valDirection.textContent = state.direction;
    valPatternType.textContent = state.patternType;
    valDensity.textContent = DENSITY_LABELS[state.density];

    wrapSizePresets.classList.toggle("hidden", state.sizeMode !== "preset");
    wrapSizePx.classList.toggle("hidden", state.sizeMode !== "px");
    wrapSizePct.classList.toggle("hidden", state.sizeMode !== "pct");

    if (state.sizeMode === "preset") {
      valSize.textContent = SIZE_PRESET_LABELS[state.sizePreset];
    } else if (state.sizeMode === "px") {
      valSize.textContent = `${state.sizePx}px`;
      inputSizePx.value = String(state.sizePx);
    } else {
      valSize.textContent = `${state.sizePct}%`;
      inputSizePct.value = String(state.sizePct);
    }

    inputGap.value = String(state.gap);
    valGap.textContent = `${state.gap.toFixed(2).replace(/\.00$/, ".0")}×`;

    inputMaxLines.value = String(state.maxNumberOfLines);
    valMaxLines.textContent =
      state.maxNumberOfLines === 0 ? "Auto" : String(state.maxNumberOfLines);

    selectLineEnd.value = state.lineEndMode;
    inputColor.value = state.color;
    valColor.textContent = state.color;

    document.querySelectorAll("#ctrl-swatches .swatch").forEach((sw) => {
      sw.classList.toggle(
        "active",
        sw.dataset.color.toLowerCase() === state.color.toLowerCase()
      );
    });

    toggleReuse.checked = state.reuse;
    toggleBgMode.checked = state.isBackgroundImage;
    btnGuides.classList.toggle("btn-active", state.showGuides);
    btnCanvasTheme.textContent = state.lightCanvas ? "Dark Canvas" : "Light Canvas";
    stageViewport.classList.toggle("light-theme", state.lightCanvas);
    document.querySelectorAll(".symmetry-canvas").forEach((el) => {
      el.classList.toggle("light-theme", state.lightCanvas);
    });
  }

  function bindSegmented(groupId, onSelect) {
    const group = document.getElementById(groupId);
    if (!group) return;
    group.addEventListener("click", (e) => {
      const btn = e.target.closest(".seg-btn");
      if (!btn) return;
      onSelect(btn.dataset.val);
      syncControlUI();
      renderAll();
    });
  }

  function setAnimation(enabled) {
    state.animating = enabled;
    btnAnimate.classList.toggle("btn-active", enabled);
    btnAnimate.textContent = enabled ? "Stop Animation" : "Animate Wave";
    if (animTimer !== null) {
      clearInterval(animTimer);
      animTimer = null;
    }
    if (enabled) {
      if (state.lineEndMode !== "wave" && state.lineEndMode !== "steps") {
        state.lineEndMode = "wave";
        syncControlUI();
      }
      animTimer = setInterval(() => {
        state.phase += 0.45;
        renderAll();
      }, 90);
    }
  }

  // Bind UI controls
  bindSegmented("ctrl-direction", (v) => (state.direction = v));
  bindSegmented("ctrl-pattern-type", (v) => (state.patternType = v));
  bindSegmented("ctrl-density", (v) => (state.density = v));
  bindSegmented("ctrl-size-mode", (v) => (state.sizeMode = v));
  bindSegmented("ctrl-size-presets", (v) => (state.sizePreset = v));

  inputSizePx.addEventListener("input", () => {
    state.sizePx = Number(inputSizePx.value);
    syncControlUI();
    renderAll();
  });

  inputSizePct.addEventListener("input", () => {
    state.sizePct = Number(inputSizePct.value);
    syncControlUI();
    renderAll();
  });

  inputGap.addEventListener("input", () => {
    state.gap = Number(inputGap.value);
    syncControlUI();
    renderAll();
  });

  inputMaxLines.addEventListener("input", () => {
    state.maxNumberOfLines = Number(inputMaxLines.value);
    syncControlUI();
    renderAll();
  });

  selectLineEnd.addEventListener("change", () => {
    state.lineEndMode = selectLineEnd.value;
    if (state.lineEndMode !== "wave" && state.lineEndMode !== "steps" && state.animating) {
      setAnimation(false);
    }
    syncControlUI();
    renderAll();
  });

  inputColor.addEventListener("input", () => {
    state.color = inputColor.value;
    syncControlUI();
    renderAll();
  });

  document.getElementById("ctrl-swatches").addEventListener("click", (e) => {
    const sw = e.target.closest(".swatch");
    if (!sw) return;
    state.color = sw.dataset.color;
    syncControlUI();
    renderAll();
  });

  toggleReuse.addEventListener("change", () => {
    state.reuse = toggleReuse.checked;
    renderAll();
  });

  toggleBgMode.addEventListener("change", () => {
    state.isBackgroundImage = toggleBgMode.checked;
    renderAll();
  });

  canvasSizeSelect.addEventListener("change", () => {
    const [w, h] = canvasSizeSelect.value.split("x").map(Number);
    container.style.width = `${w}px`;
    container.style.height = `${h}px`;
    renderAll();
  });

  btnRegenerate.addEventListener("click", () => {
    const wasReusing = state.reuse;
    state.reuse = false;
    patron.isReusingLastPattern = false;
    renderAll();
    if (wasReusing) {
      state.reuse = true;
      patron.isReusingLastPattern = true;
    }
  });

  btnAnimate.addEventListener("click", () => {
    setAnimation(!state.animating);
  });

  btnGuides.addEventListener("click", () => {
    state.showGuides = !state.showGuides;
    syncControlUI();
    renderAll();
  });

  btnCanvasTheme.addEventListener("click", () => {
    state.lightCanvas = !state.lightCanvas;
    syncControlUI();
  });

  // One-click verification presets for the 4 mathematical fixes
  const PRESETS = {
    "left-diagonal": () => {
      canvasSizeSelect.value = "640x320";
      container.style.width = "640px";
      container.style.height = "320px";
      Object.assign(state, {
        direction: "LEFT",
        patternType: "round",
        density: "HIGH",
        sizeMode: "preset",
        sizePreset: "S",
        gap: 1,
        maxNumberOfLines: 0,
        lineEndMode: "diagonal",
        showGuides: true,
      });
    },
    "xs-percent": () => {
      canvasSizeSelect.value = "640x320";
      container.style.width = "640px";
      container.style.height = "320px";
      Object.assign(state, {
        direction: "RIGHT",
        patternType: "butt",
        density: "MEDIUM",
        sizeMode: "preset",
        sizePreset: "XS",
        gap: 1,
        maxNumberOfLines: 0,
        lineEndMode: "full",
        showGuides: true,
      });
    },
    "round-caps": () => {
      canvasSizeSelect.value = "420x420";
      container.style.width = "420px";
      container.style.height = "420px";
      Object.assign(state, {
        direction: "RIGHT",
        patternType: "round",
        density: "MEDIUM",
        sizeMode: "px",
        sizePx: 20,
        gap: 1,
        maxNumberOfLines: 0,
        lineEndMode: "full",
        showGuides: true,
      });
    },
    "exact-fit": () => {
      canvasSizeSelect.value = "500x90";
      container.style.width = "500px";
      container.style.height = "90px";
      Object.assign(state, {
        direction: "RIGHT",
        patternType: "square",
        density: "HIGH",
        sizeMode: "px",
        sizePx: 10,
        gap: 1,
        maxNumberOfLines: 0,
        lineEndMode: "full",
        showGuides: true,
      });
    },
  };

  document.querySelectorAll("[data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const fn = PRESETS[btn.dataset.preset];
      if (!fn) return;
      setAnimation(false);
      fn();
      syncControlUI();
      renderAll();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });

  // Keep symmetry strip crisp on window resize
  let resizeTimer = null;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => renderSymmetryStrip(), 120);
  });

  // Initial render
  syncControlUI();
  renderAll();
})();
