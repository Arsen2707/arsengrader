(() => {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const authScreen = document.getElementById("auth-screen");
  const gameWrap = document.getElementById("game-wrap");
  const userLabel = document.getElementById("user-label");

  const BG = "#1a0f2e";
  const TEXT = "#f0e6ff";
  const PURPLE = "#bb86fc";
  const INPUT_BG = "#2d1e46";
  const BTN_SPIN = "#e056fd";
  const GREEN = "#28c864";
  const RED = "#dc3c46";
  const ARROW = "#ffffff";
  const CLICKER_COLOR = "#78dc96";
  const TAB_ACTIVE = "#bb86fc";
  const TAB_INACTIVE = "#3c2d5a";
  const TAB_TEXT_ACTIVE = "#140a23";
  const TAB_TEXT_INACTIVE = "#b4aac8";
  const GOLD = "#ffd700";
  const EXIT_BTN = "#c8323c";
  const SCALE_COLOR = "#dcdce6";
  const OUTLINE_COLOR = "#c864ff";

  const RARITY_COLORS = {
    common: "#9696a0",
    uncommon: "#50b4ff",
    rare: "#b464ff",
    epic: "#ff64c8",
    legendary: "#ffc832",
  };

  const SPEED_PRESETS = { normal: 5.5, fast: 3.2 };
  const CLICKER_REWARD = 50;
  const OUTLINE_THICKNESS = 22;
  const SAVE_KEY_GUEST = "arsengrader_guest_save";

  const CASES = [
    {
      name: "СТАРТОВЫЙ",
      price: 100,
      color: "#5082c8",
      icon: "[S]",
      items: [
        { name: "50", value: 50, chance: 40, rarity: "common" },
        { name: "150", value: 150, chance: 30, rarity: "uncommon" },
        { name: "300", value: 300, chance: 20, rarity: "rare" },
        { name: "1000", value: 1000, chance: 10, rarity: "epic" },
      ],
    },
    {
      name: "ЛУННЫЙ",
      price: 500,
      color: "#6450b4",
      icon: "[M]",
      items: [
        { name: "200", value: 200, chance: 40, rarity: "common" },
        { name: "600", value: 600, chance: 30, rarity: "uncommon" },
        { name: "1500", value: 1500, chance: 20, rarity: "rare" },
        { name: "5000", value: 5000, chance: 10, rarity: "epic" },
      ],
    },
    {
      name: "ОГНЕННЫЙ",
      price: 2000,
      color: "#dc5a3c",
      icon: "[F]",
      items: [
        { name: "800", value: 800, chance: 40, rarity: "common" },
        { name: "2500", value: 2500, chance: 30, rarity: "uncommon" },
        { name: "6000", value: 6000, chance: 20, rarity: "rare" },
        { name: "20000", value: 20000, chance: 10, rarity: "epic" },
      ],
    },
    {
      name: "ЛЕГЕНДАРНЫЙ",
      price: 10000,
      color: "#c89632",
      icon: "[L]",
      items: [
        { name: "3000", value: 3000, chance: 40, rarity: "uncommon" },
        { name: "10000", value: 10000, chance: 30, rarity: "rare" },
        { name: "30000", value: 30000, chance: 20, rarity: "epic" },
        { name: "100000", value: 100000, chance: 10, rarity: "legendary" },
      ],
    },
  ];

  let WIDTH = 0;
  let HEIGHT = 0;
  let WHEEL_RADIUS = 0;
  let CENTER = { x: 0, y: 0 };
  let dpr = 1;
  let contentTop = 130;
  let layout = "wide";

  let balance = 1000;
  let betStr = "100";
  let chanceStr = "50";
  let activeInput = null;
  let resultText = "";
  let resultColor = TEXT;
  let resultAlpha = 0;

  let arrowAngle = 90;
  let spinning = false;
  let spinStart = 0;
  let spinDuration = SPEED_PRESETS.normal;
  let startAngle = 0;
  let finalAngle = 0;
  let spinBet = 0;
  let spinMultiplier = 0;
  let spinWin = false;

  let currentTab = "game";
  let wheelSpeed = "normal";
  let clickFloatingTexts = [];
  let clickerPulse = 0;
  let totalClicks = 0;
  let maxWin = 0;
  let totalSpins = 0;
  let totalWins = 0;
  let totalLosses = 0;
  let totalWagered = 0;
  let totalWon = 0;

  let caseOpening = false;
  let caseCurrent = null;
  let caseStrip = [];
  let caseStripOffset = 0;
  let caseTargetOffset = 0;
  let caseStartTime = 0;
  let caseWinnerIdx = 0;
  let caseResultShown = false;
  let caseDuration = 4.2;

  let currentUser = null; // { username, email, mode: 'server'|'local'|'guest' }
  let saveTimer = null;
  let saveStatus = "";
  let running = false;

  const hitAreas = {
    tabs: {},
    bet: null,
    chance: null,
    spin: null,
    clicker: null,
    speedNormal: null,
    speedFast: null,
    cases: [],
    caseClose: null,
    logout: null,
  };

  // Smooth ease: slow start deceleration at end
  function easeOutQuint(t) {
    return 1 - Math.pow(1 - t, 5);
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    WIDTH = Math.max(1, window.innerWidth);
    HEIGHT = Math.max(1, window.innerHeight);
    canvas.width = Math.floor(WIDTH * dpr);
    canvas.height = Math.floor(HEIGHT * dpr);
    canvas.style.width = WIDTH + "px";
    canvas.style.height = HEIGHT + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const phone = WIDTH < 720 || (WIDTH < 900 && HEIGHT < 700);
    layout = phone ? "narrow" : "wide";
    contentTop = phone ? 120 : 125;

    if (phone) {
      // Leave room below for bet/chance/spin
      const availH = HEIGHT - contentTop - 170;
      WHEEL_RADIUS = Math.max(68, Math.min(WIDTH * 0.36, availH * 0.42, 150));
      CENTER = { x: WIDTH / 2, y: contentTop + WHEEL_RADIUS + 8 };
    } else {
      WHEEL_RADIUS = Math.max(90, Math.min(WIDTH * 0.22, HEIGHT * 0.28, 220));
      CENTER = { x: WIDTH / 2, y: HEIGHT * 0.52 };
    }
  }

  window.addEventListener("resize", resize);

  function roundRect(x, y, w, h, r, fill, stroke) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = stroke.width || 2;
      ctx.stroke();
    }
  }

  function roundRectTop(x, y, w, h, r, fill) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function text(str, x, y, size, color, bold, align) {
    ctx.font = `${bold ? "bold " : ""}${size}px "Segoe UI", system-ui, sans-serif`;
    ctx.fillStyle = color;
    ctx.textAlign = align || "left";
    ctx.textBaseline = "top";
    ctx.fillText(str, x, y);
  }

  function measure(str, size, bold) {
    ctx.font = `${bold ? "bold " : ""}${size}px "Segoe UI", system-ui, sans-serif`;
    return ctx.measureText(str).width;
  }

  function pointInRect(px, py, r) {
    return r && px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
  }

  function randInt(a, b) {
    return Math.floor(Math.random() * (b - a + 1)) + a;
  }

  function randUniform(a, b) {
    return a + Math.random() * (b - a);
  }

  function getChanceVal() {
    const n = parseInt(chanceStr, 10);
    if (Number.isNaN(n)) return 50;
    return Math.max(1, Math.min(99, n));
  }

  function getSavePayload() {
    return {
      balance,
      totalClicks,
      maxWin,
      totalSpins,
      totalWins,
      totalLosses,
      totalWagered,
      totalWon,
      wheelSpeed,
    };
  }

  function applySave(save) {
    if (!save) return;
    balance = Math.max(0, Number(save.balance) || 1000);
    totalClicks = Math.max(0, Number(save.totalClicks) || 0);
    maxWin = Math.max(0, Number(save.maxWin) || 0);
    totalSpins = Math.max(0, Number(save.totalSpins) || 0);
    totalWins = Math.max(0, Number(save.totalWins) || 0);
    totalLosses = Math.max(0, Number(save.totalLosses) || 0);
    totalWagered = Math.max(0, Number(save.totalWagered) || 0);
    totalWon = Math.max(0, Number(save.totalWon) || 0);
    wheelSpeed = save.wheelSpeed === "fast" ? "fast" : "normal";
    spinDuration = SPEED_PRESETS[wheelSpeed];
  }

  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => saveProgress(false), 600);
  }

  async function saveProgress(manual) {
    const payload = getSavePayload();
    try {
      if (!currentUser || currentUser.mode === "guest") {
        localStorage.setItem(SAVE_KEY_GUEST, JSON.stringify(payload));
        if (manual) flashSave("Сохранено локально");
        return;
      }

      if (currentUser.mode === "server" && typeof API !== "undefined") {
        try {
          if (await API.probe()) {
            await API.saveArsengrader(payload);
            GameAuth.updateSave(currentUser.username, payload);
            if (manual) flashSave("Сохранено");
            return;
          }
        } catch {
          /* fall through to local */
        }
      }

      GameAuth.updateSave(currentUser.username || currentUser.id, payload);
      if (manual) flashSave("Сохранено");
    } catch (err) {
      if (manual) flashSave(err.message || "Ошибка сохранения");
    }
  }

  function flashSave(msg) {
    saveStatus = msg;
    setTimeout(() => {
      if (saveStatus === msg) saveStatus = "";
    }, 1800);
  }

  async function loadProgressForUser() {
    try {
      if (!currentUser || currentUser.mode === "guest") {
        const raw = localStorage.getItem(SAVE_KEY_GUEST);
        if (raw) applySave(JSON.parse(raw));
        return;
      }

      if (currentUser.mode === "server" && typeof API !== "undefined") {
        try {
          if (await API.probe()) {
            const data = await API.getArsengrader();
            applySave(data.save);
            return;
          }
        } catch {
          /* fall through */
        }
      }

      const localSave = GameAuth.getSave(currentUser.username || currentUser.id);
      if (localSave) applySave(localSave);
    } catch {
      /* keep defaults */
    }
  }

  // === DRAW ===
  function drawArrow(angle, wheelContentRadius) {
    const rad = (angle * Math.PI) / 180;
    const tipX = CENTER.x + wheelContentRadius * Math.cos(rad);
    const tipY = CENTER.y - wheelContentRadius * Math.sin(rad);
    const baseRad = rad + Math.PI;
    const baseCx = CENTER.x + 18 * Math.cos(baseRad);
    const baseCy = CENTER.y - 18 * Math.sin(baseRad);
    const blX = baseCx + 9 * Math.cos(rad + Math.PI / 2);
    const blY = baseCy - 9 * Math.sin(rad + Math.PI / 2);
    const brX = baseCx + 9 * Math.cos(rad - Math.PI / 2);
    const brY = baseCy - 9 * Math.sin(rad - Math.PI / 2);

    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(blX, blY);
    ctx.lineTo(brX, brY);
    ctx.closePath();
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = ARROW;
    ctx.fill();
  }

  function drawScale() {
    const tickOuter = WHEEL_RADIUS - OUTLINE_THICKNESS + 2;
    const tickInner = tickOuter - 10;
    const textRadius = tickInner - 12;
    const fontSize = WHEEL_RADIUS < 110 ? 11 : 14;

    function ticks(vals, angleFn) {
      for (const val of vals) {
        let angleDeg = angleFn(val);
        if (angleDeg >= 360) angleDeg -= 360;
        const rad = (angleDeg * Math.PI) / 180;
        const major = val % 10 === 0;
        const inner = major ? tickInner - 3 : tickInner;
        ctx.beginPath();
        ctx.moveTo(CENTER.x + tickOuter * Math.cos(rad), CENTER.y - tickOuter * Math.sin(rad));
        ctx.lineTo(CENTER.x + inner * Math.cos(rad), CENTER.y - inner * Math.sin(rad));
        ctx.strokeStyle = SCALE_COLOR;
        ctx.lineWidth = major ? 3 : 2;
        ctx.stroke();
        if (major) {
          const tx = CENTER.x + textRadius * Math.cos(rad);
          const ty = CENTER.y - textRadius * Math.sin(rad);
          ctx.font = `bold ${fontSize}px "Segoe UI", system-ui, sans-serif`;
          ctx.fillStyle = SCALE_COLOR;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(String(val), tx, ty);
        }
      }
    }

    const right = [];
    for (let v = 0; v <= 100; v += 5) right.push(v);
    ticks(right, (v) => 270 + v * 1.8);
    const left = [];
    for (let v = 100; v >= 0; v -= 5) left.push(v);
    ticks(left, (v) => 90 + (100 - v) * 1.8);
  }

  function drawWheel(chance) {
    const greenDeg = chance * 3.6;
    const greenStart = 270 - greenDeg / 2;

    ctx.beginPath();
    ctx.arc(CENTER.x, CENTER.y, WHEEL_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = RED;
    ctx.fill();

    const sectorRadius = WHEEL_RADIUS - OUTLINE_THICKNESS / 2 - 1;
    const steps = Math.max(20, Math.floor(greenDeg));
    ctx.beginPath();
    ctx.moveTo(CENTER.x, CENTER.y);
    for (let i = 0; i <= steps; i++) {
      const a = greenStart + (i * greenDeg) / steps;
      const rad = (a * Math.PI) / 180;
      ctx.lineTo(CENTER.x + sectorRadius * Math.cos(rad), CENTER.y - sectorRadius * Math.sin(rad));
    }
    ctx.closePath();
    ctx.fillStyle = GREEN;
    ctx.fill();

    drawArrow(arrowAngle, sectorRadius);

    ctx.beginPath();
    ctx.arc(CENTER.x, CENTER.y, WHEEL_RADIUS, 0, Math.PI * 2);
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = OUTLINE_THICKNESS;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(CENTER.x, CENTER.y, WHEEL_RADIUS - OUTLINE_THICKNESS, 0, Math.PI * 2);
    ctx.strokeStyle = PURPLE;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(CENTER.x, CENTER.y, 30, 0, Math.PI * 2);
    ctx.fillStyle = OUTLINE_COLOR;
    ctx.fill();
    ctx.strokeStyle = PURPLE;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(CENTER.x, CENTER.y, 18, 0, Math.PI * 2);
    ctx.fillStyle = "#281941";
    ctx.fill();

    drawScale();
  }

  function drawInput(rect, label, value, active) {
    roundRect(rect.x, rect.y, rect.w, rect.h, 8, INPUT_BG, {
      color: active ? PURPLE : "#503c78",
      width: 2,
    });
    text(label, rect.x + 10, rect.y - 20, 15, TEXT, false);
    text(value, rect.x + 10, rect.y + 10, 22, active ? PURPLE : TEXT, false);
  }

  function drawButton(rect, label, color) {
    roundRect(rect.x, rect.y, rect.w, rect.h, 10, color, { color: "#fff", width: 2 });
    const tw = measure(label, 22, true);
    text(label, rect.x + rect.w / 2 - tw / 2, rect.y + rect.h / 2 - 11, 22, "#141414", true);
  }

  function drawTabs() {
    const tabsData = [
      ["game", "ИГРА"],
      ["clicker", "КЛИК"],
      ["cases", "КЕЙСЫ"],
      ["profile", "ПРОФИЛЬ"],
      ["settings", "НАСТР."],
    ];
    const gap = 5;
    const tabH = layout === "narrow" ? 32 : 36;
    const tabY = layout === "narrow" ? 52 : 58;
    const cols = layout === "narrow" && WIDTH < 420 ? 3 : tabsData.length;
    const rows = Math.ceil(tabsData.length / cols);
    const available = WIDTH - 24;
    const tabW = Math.min(layout === "narrow" ? 100 : 118, Math.floor((available - gap * (cols - 1)) / cols));
    const totalW = cols * tabW + (cols - 1) * gap;
    const startX = Math.max(12, (WIDTH - totalW) / 2);

    hitAreas.tabs = {};
    for (let i = 0; i < tabsData.length; i++) {
      const [id, label] = tabsData[i];
      const col = i % cols;
      const row = Math.floor(i / cols);
      const rect = {
        x: startX + col * (tabW + gap),
        y: tabY + row * (tabH + gap),
        w: tabW,
        h: tabH,
      };
      hitAreas.tabs[id] = rect;
      const on = currentTab === id;
      roundRect(rect.x, rect.y, rect.w, rect.h, 8, on ? TAB_ACTIVE : TAB_INACTIVE, {
        color: on ? PURPLE : "#503c78",
        width: 2,
      });
      const fs = tabW < 85 ? 11 : 14;
      text(label, rect.x + rect.w / 2 - measure(label, fs, false) / 2, rect.y + rect.h / 2 - fs / 2, fs, on ? TAB_TEXT_ACTIVE : TAB_TEXT_INACTIVE, false);
    }

    if (rows > 1) contentTop = Math.max(contentTop, tabY + rows * (tabH + gap) + 28);
  }

  function drawPageTitle(title) {
    const size = layout === "narrow" ? 28 : 36;
    const tw = measure(title, size, true);
    text(title, WIDTH / 2 - tw / 2, contentTop - 8, size, PURPLE, true);
  }

  function drawGameHeader(chanceVal) {
    drawPageTitle("ARSENGRADER");
    const mult = 100 / chanceVal;
    const multLabel = "МНОЖИТЕЛЬ";
    const multValue = `x${mult.toFixed(2)}`;
    const boxW = Math.max(measure(multLabel, 13, false), measure(multValue, 20, false)) + 20;
    const bx = WIDTH - boxW - 16;
    const by = contentTop - 4;
    // Keep away from exit button
    if (by > 50) {
      text(multLabel, bx + (boxW - measure(multLabel, 13, false)) / 2, by, 13, "#9682b4", false);
      text(multValue, bx + (boxW - measure(multValue, 20, false)) / 2, by + 18, 20, PURPLE, false);
    }
  }

  function drawBalanceHud() {
    const balText = String(balance);
    const balLabel = "БАЛАНС";
    const pad = 12;
    const w = Math.max(measure(balText, 26, true), measure(balLabel, 13, false)) + pad * 2;
    const h = 58;
    const x = WIDTH - w - 16;
    const y = HEIGHT - h - 14;
    roundRect(x, y, w, h, 10, "#281941", { color: PURPLE, width: 2 });
    text(balLabel, x + w / 2 - measure(balLabel, 13, false) / 2, y + 8, 13, PURPLE, false);
    text(balText, x + w / 2 - measure(balText, 26, true) / 2, y + 26, 26, GOLD, true);

    if (saveStatus) {
      const sw = measure(saveStatus, 13, false);
      text(saveStatus, WIDTH / 2 - sw / 2, HEIGHT - 28, 13, "#9682b4", false);
    }
  }

  function drawGameControls() {
    const inputW = layout === "narrow" ? Math.min(150, WIDTH * 0.38) : 180;
    const inputH = 44;
    const bw = layout === "narrow" ? Math.min(160, WIDTH * 0.4) : 170;
    const bh = 56;
    let br, chr, sr;

    if (layout === "wide") {
      const lx = Math.max(16, CENTER.x - WHEEL_RADIUS - inputW - 36);
      const rx = Math.min(WIDTH - bw - 16, CENTER.x + WHEEL_RADIUS + 36);
      br = { x: lx, y: CENTER.y - 64, w: inputW, h: inputH };
      chr = { x: lx, y: CENTER.y + 16, w: inputW, h: inputH };
      sr = { x: rx, y: CENTER.y - bh / 2, w: bw, h: bh };
    } else {
      const rowY = Math.min(HEIGHT - 160, CENTER.y + WHEEL_RADIUS + 28);
      const gap = 12;
      br = { x: WIDTH / 2 - inputW - gap / 2, y: rowY, w: inputW, h: inputH };
      chr = { x: WIDTH / 2 + gap / 2, y: rowY, w: inputW, h: inputH };
      sr = { x: WIDTH / 2 - bw / 2, y: rowY + 62, w: bw, h: bh };
    }

    hitAreas.bet = br;
    hitAreas.chance = chr;
    hitAreas.spin = sr;
    drawInput(br, "Ставка", betStr || "0", activeInput === "bet");
    drawInput(chr, "Шанс %", chanceStr || "0", activeInput === "chance");
    drawButton(sr, spinning ? "..." : "КРУТИТЬ", spinning ? "#64508c" : BTN_SPIN);

    if (resultText && resultAlpha > 0) {
      ctx.globalAlpha = Math.min(1, resultAlpha);
      const rw = measure(resultText, 22, true);
      const ry = layout === "narrow" ? Math.max(contentTop + 8, CENTER.y - WHEEL_RADIUS - 40) : HEIGHT - 120;
      text(resultText, WIDTH / 2 - rw / 2, ry, 22, resultColor, true);
      ctx.globalAlpha = 1;
    }
  }

  function drawClickerTab() {
    drawPageTitle("КЛИКЕР");
    const btnSize = Math.min(220, WIDTH * 0.45, HEIGHT * 0.35);
    const clickerRect = {
      x: WIDTH / 2 - btnSize / 2,
      y: Math.max(contentTop + 40, HEIGHT / 2 - btnSize / 2 - 10),
      w: btnSize,
      h: btnSize,
    };
    hitAreas.clicker = clickerRect;

    if (clickerPulse > 0) {
      const pulse = easeOutCubic(clickerPulse) * 24;
      ctx.globalAlpha = 0.35 * clickerPulse;
      roundRect(
        clickerRect.x - pulse / 2,
        clickerRect.y - pulse / 2,
        clickerRect.w + pulse,
        clickerRect.h + pulse,
        24,
        CLICKER_COLOR
      );
      ctx.globalAlpha = 1;
    }

    roundRect(clickerRect.x, clickerRect.y, clickerRect.w, clickerRect.h, 24, CLICKER_COLOR, {
      color: PURPLE,
      width: 4,
    });
    const label = "КЛИК";
    text(label, clickerRect.x + clickerRect.w / 2 - measure(label, 40, true) / 2, clickerRect.y + clickerRect.h / 2 - 28, 40, "#141414", true);
    const sub = `+${CLICKER_REWARD} за клик`;
    text(sub, WIDTH / 2 - measure(sub, 15, false) / 2, clickerRect.y + clickerRect.h + 16, 15, TEXT, false);
    const stats = `Кликов: ${totalClicks}  ·  Заработано: ${totalClicks * CLICKER_REWARD}`;
    text(stats, WIDTH / 2 - measure(stats, 14, false) / 2, clickerRect.y + clickerRect.h + 40, 14, "#9682b4", false);

    for (const ft of clickFloatingTexts) {
      ctx.globalAlpha = Math.max(0, ft[2]);
      const t = `+${CLICKER_REWARD}`;
      text(t, ft[0] - measure(t, 36, true) / 2, ft[1] - 18, 36, "#9dffb5", true);
      ctx.globalAlpha = 1;
    }
  }

  function drawProfileTab() {
    drawPageTitle("ПРОФИЛЬ");
    const panelW = Math.min(480, WIDTH - 32);
    const panelH = Math.min(420, HEIGHT - contentTop - 90);
    const panel = {
      x: WIDTH / 2 - panelW / 2,
      y: contentTop + 36,
      w: panelW,
      h: panelH,
    };
    roundRect(panel.x, panel.y, panel.w, panel.h, 14, INPUT_BG, { color: PURPLE, width: 3 });

    const name = currentUser ? currentUser.username : "Гость";
    const mode =
      !currentUser || currentUser.mode === "guest"
        ? "без аккаунта"
        : currentUser.mode === "server"
          ? "облако"
          : "локальный";
    text(`Игрок: ${name}`, panel.x + 24, panel.y + 18, 18, GOLD, true);
    text(`Сохранение: ${mode}`, panel.x + 24, panel.y + 44, 14, "#9682b4", false);

    let y = panel.y + 78;
    const lh = Math.min(40, (panelH - 140) / 7);
    function drawStat(labelTxt, valueTxt, color) {
      text(labelTxt, panel.x + 24, y, 18, TEXT, false);
      const vw = measure(String(valueTxt), 22, true);
      text(String(valueTxt), panel.x + panel.w - vw - 24, y, 22, color, true);
      y += lh;
    }

    drawStat("Макс. выигрыш:", maxWin, GOLD);
    drawStat("Баланс:", balance, PURPLE);
    ctx.beginPath();
    ctx.moveTo(panel.x + 20, y - 8);
    ctx.lineTo(panel.x + panel.w - 20, y - 8);
    ctx.strokeStyle = "#3c3250";
    ctx.lineWidth = 2;
    ctx.stroke();
    drawStat("Всего спинов:", totalSpins, TEXT);
    drawStat("Побед:", totalWins, GREEN);
    drawStat("Поражений:", totalLosses, RED);
    drawStat("Оборот ставок:", totalWagered, "#c8b4dc");
    drawStat("Всего выиграно:", totalWon, "#c8b4dc");

    if (currentUser && currentUser.mode !== "guest") {
      const btn = {
        x: panel.x + panel.w / 2 - 90,
        y: panel.y + panel.h - 52,
        w: 180,
        h: 38,
      };
      hitAreas.logout = btn;
      roundRect(btn.x, btn.y, btn.w, btn.h, 8, EXIT_BTN, { color: "#ff6464", width: 2 });
      text("Выйти из аккаунта", btn.x + btn.w / 2 - measure("Выйти из аккаунта", 14, false) / 2, btn.y + 11, 14, "#fff", false);
    } else {
      hitAreas.logout = null;
    }
  }

  function drawSettingsTab() {
    drawPageTitle("НАСТРОЙКИ РУЛЕТКИ");
    const panelW = Math.min(440, WIDTH - 32);
    const panelH = 190;
    const panel = {
      x: WIDTH / 2 - panelW / 2,
      y: contentTop + 40,
      w: panelW,
      h: panelH,
    };
    roundRect(panel.x, panel.y, panel.w, panel.h, 14, INPUT_BG, { color: PURPLE, width: 3 });

    const lbl = "Скорость вращения:";
    text(lbl, panel.x + panel.w / 2 - measure(lbl, 18, false) / 2, panel.y + 24, 18, TEXT, false);

    const bw = Math.min(170, (panelW - 40) / 2);
    const bh = 52;
    const by = panel.y + 70;
    const nr = { x: panel.x + panel.w / 2 - bw - 8, y: by, w: bw, h: bh };
    const fr = { x: panel.x + panel.w / 2 + 8, y: by, w: bw, h: bh };
    hitAreas.speedNormal = nr;
    hitAreas.speedFast = fr;

    const isN = wheelSpeed === "normal";
    roundRect(nr.x, nr.y, nr.w, nr.h, 10, isN ? TAB_ACTIVE : TAB_INACTIVE, {
      color: isN ? PURPLE : "#503c78",
      width: 2,
    });
    text("Стандартная", nr.x + nr.w / 2 - measure("Стандартная", 14, false) / 2, nr.y + 18, 14, isN ? TAB_TEXT_ACTIVE : TAB_TEXT_INACTIVE, false);

    const isF = wheelSpeed === "fast";
    roundRect(fr.x, fr.y, fr.w, fr.h, 10, isF ? TAB_ACTIVE : TAB_INACTIVE, {
      color: isF ? PURPLE : "#503c78",
      width: 2,
    });
    text("Быстрая", fr.x + fr.w / 2 - measure("Быстрая", 14, false) / 2, fr.y + 18, 14, isF ? TAB_TEXT_ACTIVE : TAB_TEXT_INACTIVE, false);

    const hint = `Время спина: ${spinDuration.toFixed(1)} сек`;
    text(hint, panel.x + panel.w / 2 - measure(hint, 14, false) / 2, panel.y + panel.h - 32, 14, "#9682b4", false);
  }

  function drawCasesGrid() {
    drawPageTitle("МАГАЗИН КЕЙСОВ");
    const cols = WIDTH < 700 ? 1 : 2;
    const gap = 14;
    const cw = cols === 1 ? Math.min(260, WIDTH - 40) : Math.min(220, (WIDTH - 40 - gap) / 2);
    const ch = Math.min(200, (HEIGHT - contentTop - 80 - gap) / 2);
    const totalW = cols * cw + (cols - 1) * gap;
    const sx = WIDTH / 2 - totalW / 2;
    const sy = contentTop + 36;

    hitAreas.cases = [];
    for (let i = 0; i < CASES.length; i++) {
      const caseItem = CASES[i];
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = sx + col * (cw + gap);
      const y = sy + row * (ch + gap);
      const r = { x, y, w: cw, h: ch };
      hitAreas.cases.push({ rect: r, caseItem });

      roundRect(x, y, cw, ch, 12, INPUT_BG);
      roundRectTop(x, y, cw, Math.min(56, ch * 0.32), 12, caseItem.color);
      roundRect(x, y, cw, ch, 12, null, { color: caseItem.color, width: 3 });

      text(caseItem.icon, r.x + cw / 2 - measure(caseItem.icon, 28, true) / 2, y + 12, 28, "#fff", true);
      text(caseItem.name, r.x + cw / 2 - measure(caseItem.name, 16, true) / 2, y + 62, 16, "#fff", true);
      text(String(caseItem.price), r.x + cw / 2 - measure(String(caseItem.price), 24, true) / 2, y + 92, 24, GOLD, true);

      let iy = y + 130;
      for (const item of caseItem.items.slice(0, 2)) {
        const t = `${item.name} (${item.chance}%)`;
        text(t, r.x + cw / 2 - measure(t, 12, false) / 2, iy, 12, RARITY_COLORS[item.rarity], false);
        iy += 16;
      }
    }

    if (resultText && resultAlpha > 0 && currentTab === "cases") {
      ctx.globalAlpha = Math.min(1, resultAlpha);
      text(resultText, WIDTH / 2 - measure(resultText, 18, true) / 2, HEIGHT - 90, 18, resultColor, true);
      ctx.globalAlpha = 1;
    }
  }

  function generateCaseStrip(caseItem) {
    const strip = [];
    const totalChance = caseItem.items.reduce((s, i) => s + i.chance, 0);
    let roll = randInt(1, totalChance);
    let cum = 0;
    let winner = caseItem.items[0];
    for (const item of caseItem.items) {
      cum += item.chance;
      if (roll <= cum) {
        winner = item;
        break;
      }
    }
    for (let i = 0; i < 60; i++) {
      if (i === 50) strip.push(winner);
      else {
        const r = randInt(1, totalChance);
        let c = 0;
        let picked = caseItem.items[0];
        for (const item of caseItem.items) {
          c += item.chance;
          if (r <= c) {
            picked = item;
            break;
          }
        }
        strip.push(picked);
      }
    }
    return { strip, winnerIdx: 50 };
  }

  function drawCaseOverlay() {
    const winW = Math.min(820, WIDTH - 24);
    const winH = Math.min(520, HEIGHT - 24);
    const winX = WIDTH / 2 - winW / 2;
    const winY = HEIGHT / 2 - winH / 2;

    ctx.fillStyle = "rgba(0,0,0,0.8)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    roundRect(winX, winY, winW, winH, 18, INPUT_BG, { color: caseCurrent.color, width: 4 });
    text(`ОТКРЫТИЕ: ${caseCurrent.name}`, winX + 20, winY + 18, 20, caseCurrent.color, true);

    const stripH = 130;
    const stripY = winY + 70;
    const clipX = winX + 16;
    const clipW = winW - 32;
    const itemW = 110;
    const centerX = WIDTH / 2;

    ctx.save();
    ctx.beginPath();
    ctx.rect(clipX, stripY, clipW, stripH);
    ctx.clip();

    for (let i = 0; i < caseStrip.length; i++) {
      const item = caseStrip[i];
      const posX = centerX + (i - 50) * itemW - caseStripOffset;
      if (posX + itemW < clipX || posX > clipX + clipW) continue;
      const rColor = RARITY_COLORS[item.rarity];
      const itemRect = { x: posX + 4, y: stripY + 10, w: itemW - 8, h: stripH - 20 };
      roundRect(itemRect.x, itemRect.y, itemRect.w, itemRect.h, 8, "#1e1432");
      roundRectTop(posX + 4, stripY + 10, itemW - 8, 6, 8, rColor);
      roundRect(itemRect.x, itemRect.y, itemRect.w, itemRect.h, 8, null, { color: rColor, width: 2 });
      text(item.name, itemRect.x + itemRect.w / 2 - measure(item.name, 26, true) / 2, itemRect.y + itemRect.h / 2 - 13, 26, rColor, true);
    }
    ctx.restore();

    ctx.beginPath();
    ctx.moveTo(centerX, stripY - 8);
    ctx.lineTo(centerX, stripY + stripH + 8);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 3;
    ctx.stroke();

    hitAreas.caseClose = null;
    if (caseResultShown) {
      const winner = caseStrip[caseWinnerIdx];
      const wColor = RARITY_COLORS[winner.rarity];
      const resBoxW = Math.min(400, winW - 40);
      const resBoxH = 150;
      const resBox = {
        x: winX + winW / 2 - resBoxW / 2,
        y: Math.min(stripY + stripH + 28, winY + winH - resBoxH - 16),
        w: resBoxW,
        h: resBoxH,
      };
      roundRect(resBox.x, resBox.y, resBox.w, resBox.h, 14, INPUT_BG, { color: wColor, width: 4 });
      text("ВЫПАЛО:", resBox.x + resBox.w / 2 - measure("ВЫПАЛО:", 18, false) / 2, resBox.y + 18, 18, TEXT, false);
      text(`+${winner.value}`, resBox.x + resBox.w / 2 - measure(`+${winner.value}`, 28, true) / 2, resBox.y + 48, 28, "#fff", true);

      const closeBtn = {
        x: resBox.x + resBox.w / 2 - 85,
        y: resBox.y + resBox.h - 52,
        w: 170,
        h: 38,
      };
      hitAreas.caseClose = closeBtn;
      roundRect(closeBtn.x, closeBtn.y, closeBtn.w, closeBtn.h, 8, GREEN, { color: "#fff", width: 2 });
      text("ЗАБРАТЬ", closeBtn.x + closeBtn.w / 2 - measure("ЗАБРАТЬ", 18, true) / 2, closeBtn.y + 9, 18, "#141414", true);
    }
  }

  function setResult(msg, color) {
    resultText = msg;
    resultColor = color;
    resultAlpha = 1.2;
  }

  function startSpin() {
    const bet = parseInt(betStr, 10);
    const chance = parseInt(chanceStr, 10);
    if (Number.isNaN(bet) || Number.isNaN(chance)) {
      setResult("Ошибка ввода", RED);
      return;
    }
    if (!(chance >= 1 && chance <= 99)) {
      setResult("Шанс 1-99", RED);
      return;
    }
    if (bet <= 0 || bet > balance) {
      setResult("Мало денег", RED);
      return;
    }

    const mult = 100 / chance;
    const win = randInt(1, 100) <= chance;
    const gDeg = chance * 3.6;
    const gStart = 270 - gDeg / 2;
    const gEnd = 270 + gDeg / 2;

    let target;
    if (win) target = randUniform(gStart + 2, gEnd - 2);
    else {
      const tr = 360 - gDeg;
      const p = randUniform(0, tr);
      target = p < 360 - gEnd ? gEnd + p : p - (360 - gEnd);
    }

    const spins = randInt(6, 9);
    startAngle = arrowAngle;
    finalAngle = startAngle + spins * 360 + ((target - startAngle + 360) % 360);
    spinStart = performance.now() / 1000;
    spinning = true;
    resultText = "";
    resultAlpha = 0;
    spinBet = bet;
    spinMultiplier = mult;
    spinWin = win;
    totalSpins += 1;
    totalWagered += bet;
  }

  function canvasCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) * WIDTH) / (rect.width || 1),
      y: ((clientY - rect.top) * HEIGHT) / (rect.height || 1),
    };
  }

  function handleClick(mx, my) {
    if (caseOpening) {
      if (caseResultShown && pointInRect(mx, my, hitAreas.caseClose)) {
        const winner = caseStrip[caseWinnerIdx];
        balance += winner.value;
        totalWon += winner.value;
        if (winner.value > maxWin) maxWin = winner.value;
        caseOpening = false;
        caseResultShown = false;
        scheduleSave();
      }
      return;
    }

    for (const [tid, tr] of Object.entries(hitAreas.tabs)) {
      if (pointInRect(mx, my, tr)) {
        currentTab = tid;
        activeInput = null;
        resultText = "";
        return;
      }
    }

    if (currentTab === "clicker" && pointInRect(mx, my, hitAreas.clicker)) {
      balance += CLICKER_REWARD;
      totalClicks += 1;
      clickerPulse = 1;
      clickFloatingTexts.push([
        hitAreas.clicker.x + hitAreas.clicker.w / 2 + randInt(-40, 40),
        hitAreas.clicker.y + hitAreas.clicker.h / 2,
        1,
      ]);
      scheduleSave();
    } else if (currentTab === "settings") {
      if (pointInRect(mx, my, hitAreas.speedNormal)) {
        wheelSpeed = "normal";
        spinDuration = SPEED_PRESETS.normal;
        scheduleSave();
      } else if (pointInRect(mx, my, hitAreas.speedFast)) {
        wheelSpeed = "fast";
        spinDuration = SPEED_PRESETS.fast;
        scheduleSave();
      }
    } else if (currentTab === "cases") {
      for (const { rect, caseItem } of hitAreas.cases) {
        if (!pointInRect(mx, my, rect)) continue;
        if (balance >= caseItem.price) {
          balance -= caseItem.price;
          totalWagered += caseItem.price;
          caseCurrent = caseItem;
          const gen = generateCaseStrip(caseItem);
          caseStrip = gen.strip;
          caseWinnerIdx = gen.winnerIdx;
          caseStripOffset = -2500;
          caseTargetOffset = randUniform(-18, 18);
          caseStartTime = performance.now() / 1000;
          caseDuration = wheelSpeed === "fast" ? 2.8 : 4.2;
          caseOpening = true;
          caseResultShown = false;
          resultText = "";
          scheduleSave();
        } else {
          setResult("Недостаточно средств!", RED);
        }
        break;
      }
    } else if (currentTab === "profile") {
      if (pointInRect(mx, my, hitAreas.logout)) {
        logoutToAuth();
      }
    } else if (currentTab === "game") {
      if (pointInRect(mx, my, hitAreas.bet)) activeInput = "bet";
      else if (pointInRect(mx, my, hitAreas.chance)) activeInput = "chance";
      else if (pointInRect(mx, my, hitAreas.spin) && !spinning) startSpin();
      else activeInput = null;
    }
  }

  canvas.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    const { x, y } = canvasCoords(e.clientX, e.clientY);
    handleClick(x, y);
  });

  window.addEventListener("keydown", (e) => {
    if (!running) return;
    if (e.key === "Escape") {
      saveProgress(true).then(() => {
        if (confirm("Выйти из игры?")) showAuth();
      });
      return;
    }
    if (!activeInput) return;
    if (e.key === "Enter") {
      activeInput = null;
      return;
    }
    if (e.key === "Backspace") {
      e.preventDefault();
      if (activeInput === "bet") betStr = betStr.slice(0, -1);
      else chanceStr = chanceStr.slice(0, -1);
      return;
    }
    if (/^\d$/.test(e.key)) {
      if (activeInput === "bet" && betStr.length < 7) betStr += e.key;
      else if (activeInput === "chance" && chanceStr.length < 2) chanceStr += e.key;
    }
  });

  function frame(nowMs) {
    if (!running) return;
    const now = nowMs / 1000;
    const dt = Math.min((nowMs - (frame.last || nowMs)) / 1000, 0.05);
    frame.last = nowMs;

    if (clickerPulse > 0) clickerPulse = Math.max(0, clickerPulse - dt * 2.2);
    for (const ft of clickFloatingTexts) {
      ft[1] -= dt * 70;
      ft[2] -= dt * 0.7;
    }
    clickFloatingTexts = clickFloatingTexts.filter((ft) => ft[2] > 0);
    if (resultAlpha > 0) resultAlpha = Math.max(0, resultAlpha - dt * 0.35);

    if (caseOpening && !caseResultShown) {
      const t = Math.min((now - caseStartTime) / caseDuration, 1);
      const eased = easeOutQuint(t);
      caseStripOffset = -2500 + (caseTargetOffset + 2500) * eased;
      if (t >= 1) {
        caseStripOffset = caseTargetOffset;
        caseResultShown = true;
      }
    }

    if (spinning) {
      const t = Math.min((now - spinStart) / spinDuration, 1);
      const eased = easeOutQuint(t);
      arrowAngle = startAngle + (finalAngle - startAngle) * eased;
      if (t >= 1) {
        spinning = false;
        arrowAngle = ((finalAngle % 360) + 360) % 360;
        if (spinWin) {
          const wa = Math.floor(spinBet * spinMultiplier);
          balance += wa - spinBet;
          setResult(`ВЫИГРЫШ! +${wa - spinBet}`, GREEN);
          totalWins += 1;
          totalWon += wa;
          if (wa > maxWin) maxWin = wa;
        } else {
          balance -= spinBet;
          setResult(`ПРОИГРЫШ! -${spinBet}`, RED);
          totalLosses += 1;
        }
        scheduleSave();
      }
    }

    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    drawTabs();
    drawBalanceHud();

    hitAreas.bet = null;
    hitAreas.chance = null;
    hitAreas.spin = null;
    hitAreas.clicker = null;
    hitAreas.speedNormal = null;
    hitAreas.speedFast = null;
    hitAreas.cases = [];
    hitAreas.logout = null;
    hitAreas.caseClose = null;

    const chanceVal = getChanceVal();
    if (currentTab === "game") {
      drawGameHeader(chanceVal);
      drawWheel(chanceVal);
      drawGameControls();
    } else if (currentTab === "clicker") drawClickerTab();
    else if (currentTab === "profile") drawProfileTab();
    else if (currentTab === "settings") drawSettingsTab();
    else if (currentTab === "cases") drawCasesGrid();

    if (caseOpening) drawCaseOverlay();

    requestAnimationFrame(frame);
  }

  async function enterGame(user) {
    currentUser = user;
    userLabel.textContent = user.mode === "guest" ? "Гость" : user.username;
    authScreen.classList.add("hidden");
    gameWrap.classList.remove("hidden");
    resize();
    await loadProgressForUser();
    running = true;
    frame.last = performance.now();
    requestAnimationFrame(frame);
  }

  function showAuth() {
    running = false;
    spinning = false;
    caseOpening = false;
    gameWrap.classList.add("hidden");
    authScreen.classList.remove("hidden");
    currentUser = null;
  }

  async function logoutToAuth() {
    await saveProgress(true);
    if (typeof API !== "undefined") API.setToken(null);
    GameAuth.logout();
    showAuth();
  }

  // Local login/password auth (works even without server)
  const GameAuth = {
    USERS_KEY: "arsengrader_accounts_v2",
    SESSION_KEY: "arsengrader_session_v2",

    getUsers() {
      try {
        return JSON.parse(localStorage.getItem(this.USERS_KEY) || "{}");
      } catch {
        return {};
      }
    },

    saveUsers(users) {
      localStorage.setItem(this.USERS_KEY, JSON.stringify(users));
    },

    getSession() {
      try {
        return JSON.parse(localStorage.getItem(this.SESSION_KEY) || "null");
      } catch {
        return null;
      }
    },

    setSession(user) {
      if (user) localStorage.setItem(this.SESSION_KEY, JSON.stringify(user));
      else localStorage.removeItem(this.SESSION_KEY);
    },

    async hash(password) {
      const data = new TextEncoder().encode("arsengrader:" + password);
      const buf = await crypto.subtle.digest("SHA-256", data);
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    },

    normalize(login) {
      return String(login || "").trim().toLowerCase();
    },

    async register(login, password) {
      const key = this.normalize(login);
      const display = String(login || "").trim();
      if (!key || !password) throw new Error("Введите логин и пароль");
      if (display.length < 3) throw new Error("Логин минимум 3 символа");
      if (password.length < 4) throw new Error("Пароль минимум 4 символа");
      const users = this.getUsers();
      if (users[key]) throw new Error("Такой логин уже занят");
      const passHash = await this.hash(password);
      users[key] = { username: display, passHash, arsengrader: null };
      this.saveUsers(users);
      const user = { id: key, username: display, email: key, mode: "local" };
      this.setSession(user);
      return { user };
    },

    async login(login, password) {
      const key = this.normalize(login);
      const users = this.getUsers();
      const acc = users[key];
      if (!acc) throw new Error("Неверный логин или пароль");
      const passHash = await this.hash(password);
      if (passHash !== acc.passHash) throw new Error("Неверный логин или пароль");
      const user = { id: key, username: acc.username, email: key, mode: "local" };
      this.setSession(user);
      return { user, account: acc };
    },

    updateSave(login, save) {
      const key = this.normalize(login);
      const users = this.getUsers();
      if (!users[key]) return;
      users[key].arsengrader = save;
      this.saveUsers(users);
    },

    getSave(login) {
      const users = this.getUsers();
      return users[this.normalize(login)]?.arsengrader || null;
    },

    logout() {
      this.setSession(null);
    },
  };

  // === AUTH UI ===
  const tabLogin = document.getElementById("tab-login");
  const tabRegister = document.getElementById("tab-register");
  const loginForm = document.getElementById("login-form");
  const registerForm = document.getElementById("register-form");

  tabLogin.addEventListener("click", () => {
    tabLogin.classList.add("active");
    tabRegister.classList.remove("active");
    loginForm.classList.remove("hidden");
    registerForm.classList.add("hidden");
  });

  tabRegister.addEventListener("click", () => {
    tabRegister.classList.add("active");
    tabLogin.classList.remove("active");
    registerForm.classList.remove("hidden");
    loginForm.classList.add("hidden");
  });

  document.getElementById("guest-btn").addEventListener("click", () => {
    enterGame({ id: "guest", username: "Гость", email: null, mode: "guest" });
  });

  document.getElementById("btn-save").addEventListener("click", () => saveProgress(true));
  document.getElementById("btn-account").addEventListener("click", () => {
    if (!currentUser || currentUser.mode === "guest") {
      saveProgress(true).then(showAuth);
    } else {
      currentTab = "profile";
    }
  });

  async function tryServerRegister(login, password) {
    if (typeof API === "undefined") return null;
    try {
      if (!(await API.probe())) return null;
      const data = await API.registerLogin(login, password);
      API.setToken(data.token);
      return { ...data.user, mode: "server" };
    } catch {
      return null;
    }
  }

  async function tryServerLogin(login, password) {
    if (typeof API === "undefined") return null;
    try {
      if (!(await API.probe())) return null;
      const data = await API.loginByUsername(login, password);
      API.setToken(data.token);
      return { ...data.user, mode: "server" };
    } catch {
      return null;
    }
  }

  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const login = document.getElementById("login-user").value.trim();
    const password = document.getElementById("login-password").value;
    const errorEl = document.getElementById("login-error");
    errorEl.textContent = "";
    try {
      if (!login || !password) throw new Error("Введите логин и пароль");

      // Prefer server when available, otherwise local login/password store
      let user = await tryServerLogin(login, password);
      if (!user) {
        const data = await GameAuth.login(login, password);
        user = data.user;
      } else {
        // keep a local mirror of the session for offline saves
        GameAuth.setSession({
          id: String(user.username).toLowerCase(),
          username: user.username,
          email: user.email,
          mode: "local",
        });
      }
      await enterGame(user);
    } catch (err) {
      errorEl.textContent = err.message || "Ошибка входа";
    }
  });

  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const login = document.getElementById("reg-user").value.trim();
    const password = document.getElementById("reg-password").value;
    const errorEl = document.getElementById("reg-error");
    errorEl.textContent = "";
    try {
      if (!login || !password) throw new Error("Введите логин и пароль");

      // Always create local account (guaranteed to work)
      const local = await GameAuth.register(login, password);
      let user = local.user;

      // Also register on server if online
      const serverUser = await tryServerRegister(login, password);
      if (serverUser) user = serverUser;

      balance = 1000;
      totalClicks = 0;
      maxWin = 0;
      totalSpins = 0;
      totalWins = 0;
      totalLosses = 0;
      totalWagered = 0;
      totalWon = 0;
      wheelSpeed = "normal";
      spinDuration = SPEED_PRESETS.normal;

      await enterGame(user);
      await saveProgress(false);
    } catch (err) {
      errorEl.textContent = err.message || "Ошибка регистрации";
    }
  });

  (async function boot() {
    try {
      if (typeof API !== "undefined" && API.getToken() && (await API.probe())) {
        const profile = await API.getProfile();
        await enterGame({ ...profile.user, mode: "server" });
        return;
      }
      const session = GameAuth.getSession();
      if (session) {
        await enterGame(session);
      }
    } catch {
      if (typeof API !== "undefined") API.setToken(null);
      GameAuth.logout();
    }
  })();
})();
