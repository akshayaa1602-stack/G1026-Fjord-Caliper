(() => {
  'use strict';

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  // HUD elements
  const scoreVal = document.getElementById('scoreVal');
  const bestVal = document.getElementById('bestVal');
  const comboVal = document.getElementById('comboVal');
  const zoneVal = document.getElementById('zoneVal');
  const partWidthVal = document.getElementById('partWidthVal');
  const tolVal = document.getElementById('tolVal');
  const pressureVal = document.getElementById('pressureVal');
  const timeVal = document.getElementById('timeVal');
  const overTitle = document.getElementById('overTitle');
  const integrityPips = Array.from(document.querySelectorAll('#integrityPips .pip'));
  const pauseBtn = document.getElementById('pauseBtn');
  const pauseOverlay = document.getElementById('pauseOverlay');
  const resumeBtn = document.getElementById('resumeBtn');
  const pauseRestartBtn = document.getElementById('pauseRestartBtn');
  const pauseMenuBtn = document.getElementById('pauseMenuBtn');
  const menuHudBtn = document.getElementById('menuHudBtn');
  const soundBtn = document.getElementById('soundBtn');
  const soundIcon = document.getElementById('soundIcon');

  const startOverlay = document.getElementById('startOverlay');
  const mainMenuView = document.getElementById('mainMenuView');
  const instructionsView = document.getElementById('instructionsView');
  const levelsView = document.getElementById('levelsView');
  const selectedLevelPill = document.getElementById('selectedLevelPill');
  const levelCards = Array.from(document.querySelectorAll('.level-card'));

  const startBtn = document.getElementById('startBtn');
  const levelsBtn = document.getElementById('levelsBtn');
  const instructionsBtn = document.getElementById('instructionsBtn');
  const instructionsBackBtn = document.getElementById('instructionsBackBtn');
  const levelsBackBtn = document.getElementById('levelsBackBtn');
  const launchLevelBtn = document.getElementById('launchLevelBtn');

  const overOverlay = document.getElementById('overOverlay');
  const overMenuBtn = document.getElementById('overMenuBtn');
  const retryBtn = document.getElementById('retryBtn');
  const nextLevelBtn = document.getElementById('nextLevelBtn');

  const sortDock = document.getElementById('sortDock');
  const sortStatus = document.getElementById('sortStatus');
  const sortPerfectBtn = document.getElementById('sortPerfectBtn');
  const sortPassBtn = document.getElementById('sortPassBtn');
  const sortRejectBtn = document.getElementById('sortRejectBtn');

  const LEVELS = {
    1: { name: 'CALM SOUND (TUTORIAL)', baseSpeed: 125, drift: 0, perfectTol: 0.095, goodTol: 0.2, spawnBase: 2.9, tutorial: true, goal: 5, channelScale: 1.0 },
    2: { name: 'DRIFT ICE', baseSpeed: 235, drift: 0.048, perfectTol: 0.052, goodTol: 0.11, spawnBase: 1.55, goal: 8, channelScale: 0.84 },
    3: { name: 'SQUALL CHANNEL', baseSpeed: 225, drift: 0.045, perfectTol: 0.062, goodTol: 0.13, spawnBase: 1.8, goal: 10, channelScale: 0.82 },
    4: { name: 'GLACIAL TRENCH', baseSpeed: 255, drift: 0.065, perfectTol: 0.055, goodTol: 0.118, spawnBase: 1.6, goal: 12, channelScale: 0.78 },
  };
  let selectedLevel = 1;

  const finalScore = document.getElementById('finalScore');
  const finalBest = document.getElementById('finalBest');
  const finalGates = document.getElementById('finalGates');
  const finalPerfects = document.getElementById('finalPerfects');

  // Persistent best score
  const BEST_KEY = 'g1026_fjord_caliper_best';
  let bestScore = Number(localStorage.getItem(BEST_KEY) || 0);
  bestVal.textContent = bestScore;

  // Audio synthesizer (unlocked on user gesture)
  let audioCtx = null;
  let soundEnabled = true;

  function ensureAudio() {
    if (!audioCtx && soundEnabled) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
  }

  function playTone(freq, duration, type = 'sine', gainPeak = 0.08, endFreq = null) {
    if (!soundEnabled || !audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function sfxLockPerfect() {
    playTone(587.33, 0.22, 'triangle', 0.1);
    setTimeout(() => playTone(880, 0.3, 'sine', 0.08), 55);
  }

  function sfxLockGood() {
    playTone(440, 0.18, 'triangle', 0.08);
    setTimeout(() => playTone(554.37, 0.2, 'sine', 0.06), 45);
  }

  function sfxMiss() {
    playTone(170, 0.28, 'sawtooth', 0.07, 92);
  }

  function sfxVictory() {
    playTone(523.25, 0.16, 'triangle', 0.09);
    setTimeout(() => playTone(659.25, 0.16, 'triangle', 0.09), 110);
    setTimeout(() => playTone(783.99, 0.18, 'triangle', 0.09), 220);
    setTimeout(() => playTone(1046.5, 0.36, 'sine', 0.1), 340);
  }

  function sfxStart() {
    playTone(330, 0.16, 'triangle', 0.07);
    setTimeout(() => playTone(494, 0.24, 'sine', 0.07), 70);
  }

  soundBtn.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    soundBtn.classList.toggle('muted', !soundEnabled);
    soundIcon.textContent = soundEnabled ? '♪' : '✕';
    if (soundEnabled) ensureAudio();
  });

  // Canvas sizing
  let width = 1280;
  let height = 720;
  let dpr = 1;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  // Game state
  const state = {
    mode: 'title', // 'title' | 'playing' | 'gameover'
    time: 0,
    score: 0,
    combo: 1,
    sector: 1,
    integrity: 3,
    timeLeft: 60,
    gatesCleared: 0,
    sortedCorrect: 0,
    pendingSort: null, // { expected: 'perfect' | 'good' | 'miss', errorM, partType }
    perfectLocks: 0,
    caliperSpan: 0.42, // normalized fraction of channel half-height (0.14 .. 0.88)
    targetSpan: 0.42,
    prevCaliperSpan: 0.42,
    pressure: 0.16, // 0 .. 0.98 (redline at 0.82)
    pressureLockout: 0, // seconds remaining when venting from redline
    caliperVelocity: 0,
    shake: 0,
    lockFlash: 0,
    lockFlashColor: '#f7d99c',
    gates: [],
    particles: [],
    popups: [],
    rings: [],
    stars: [],
    mountains: [],
    mistBands: [],
    icebergs: [],
    snowflakes: [],
    glacierTop: [],
    glacierBot: [],
    calvingBergs: [],
    calveTimer: 4.5,
    spawnTimer: 0,
  };

  // Input tracking
  const keys = {
    widen: false,
    narrow: false,
  };
  let pointerActive = false;
  let draggingJaws = false;
  let dragStartY = 0;
  let dragMoved = false;
  let lastTickStep = -1;

  function playTickIfNeeded() {
    const step = Math.round(state.caliperSpan * 20); // every 5m
    if (step !== lastTickStep && lastTickStep !== -1 && state.mode === 'playing') {
      playTone(680 + step * 18, 0.028, 'sine', 0.02);
    }
    lastTickStep = step;
  }

  function setSpanFromClientY(clientY) {
    const centerY = getChannelCenterY();
    const maxHalf = getMaxHalfGap();
    const dist = Math.abs(clientY - centerY);
    state.targetSpan = clamp(dist / maxHalf, 0.14, 0.88);
  }

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function getChannelCenterY() {
    return height * 0.56;
  }

  function getMaxHalfGap() {
    const scale = state.mode === 'playing' ? ((LEVELS[selectedLevel] || LEVELS[1]).channelScale || 1) : 1;
    return Math.min(height * 0.34, 240) * scale;
  }

  function getCaliperX() {
    return Math.max(120, Math.min(width * 0.28, 300));
  }

  // Generate static ambient scenery
  function initScenery() {
    state.stars = [];
    for (let i = 0; i < 65; i++) {
      state.stars.push({
        x: Math.random(),
        y: Math.random() * 0.38,
        r: Math.random() * 1.4 + 0.4,
        twinkle: Math.random() * Math.PI * 2,
      });
    }

    state.mountains = [];
    const layers = 3;
    for (let l = 0; l < layers; l++) {
      const pts = [];
      const segments = 14;
      for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const base = 0.22 + l * 0.06;
        const peak = (Math.sin(t * Math.PI * (3 + l) + l * 1.9) * 0.5 + 0.5) * (0.09 - l * 0.018);
        pts.push({ t, y: base - peak });
      }
      state.mountains.push({ layer: l, pts });
    }

    state.mistBands = [];
    for (let i = 0; i < 5; i++) {
      state.mistBands.push({
        x: Math.random(),
        y: 0.34 + Math.random() * 0.45,
        w: 0.25 + Math.random() * 0.22,
        speed: 0.008 + Math.random() * 0.012,
        alpha: 0.04 + Math.random() * 0.06,
      });
    }

    // Floating icebergs drifting along the fjord
    state.icebergs = [];
    for (let i = 0; i < 6; i++) {
      const topSide = i % 2 === 0;
      state.icebergs.push({
        x: Math.random(),
        lane: topSide ? 0.08 + Math.random() * 0.14 : 0.78 + Math.random() * 0.14,
        w: 36 + Math.random() * 44,
        h: 16 + Math.random() * 14,
        speed: 0.014 + Math.random() * 0.018,
        bobPhase: Math.random() * Math.PI * 2,
        peakShift: (Math.random() - 0.5) * 0.3,
      });
    }

    // Falling snow particles
    state.snowflakes = [];
    for (let i = 0; i < 75; i++) {
      state.snowflakes.push({
        x: Math.random(),
        y: Math.random(),
        r: 0.8 + Math.random() * 1.9,
        vy: 0.03 + Math.random() * 0.055,
        vx: -0.012 - Math.random() * 0.015,
        sway: Math.random() * Math.PI * 2,
        alpha: 0.25 + Math.random() * 0.5,
      });
    }

    // Jagged glacier shelf profiles for top & bottom banks
    state.glacierTop = [];
    state.glacierBot = [];
    const shelfPts = 22;
    for (let i = 0; i <= shelfPts; i++) {
      const t = i / shelfPts;
      state.glacierTop.push({
        t,
        ridge: 10 + (Math.sin(t * Math.PI * 9 + 0.4) * 0.5 + 0.5) * 20,
      });
      state.glacierBot.push({
        t,
        ridge: 10 + (Math.sin(t * Math.PI * 8 + 1.8) * 0.5 + 0.5) * 22,
      });
    }
  }
  initScenery();

  function showMenuView(view) {
    mainMenuView.classList.toggle('hidden', view !== 'main');
    instructionsView.classList.toggle('hidden', view !== 'instructions');
    levelsView.classList.toggle('hidden', view !== 'levels');
  }

  function setSortDockState(text, mode = '') {
    sortStatus.textContent = text;
    sortStatus.className = `sort-status${mode ? ' ' + mode : ''}`;
    const enabled = Boolean(state.pendingSort && state.mode === 'playing');
    sortPerfectBtn.disabled = !enabled;
    sortPassBtn.disabled = !enabled;
    sortRejectBtn.disabled = !enabled;
  }

  function handleSortChoice(choice) {
    if (!state.pendingSort || state.mode !== 'playing') return;
    ensureAudio();
    const { expected, partType, errorM } = state.pendingSort;
    state.pendingSort = null;

    if (choice === expected) {
      state.sortedCorrect++;
      const bonus = 50 * state.combo;
      state.score += bonus;
      state.lockFlash = 0.45;
      state.lockFlashColor = '#8de6cb';
      sfxLockGood();
      addPopup(getCaliperX(), getChannelCenterY() - 56, `SORTED +${bonus}`, '#8de6cb');
      const goal = (LEVELS[selectedLevel] || LEVELS[1]).goal || 5;
      setSortDockState(`✓ Sorted ${partType} (${state.sortedCorrect}/${goal}) +${bonus}`, 'ok');
      if (state.sortedCorrect >= goal) {
        sfxVictory();
        updateHUD();
        endGame(`LEVEL ${String(selectedLevel).padStart(2, '0')} VICTORY`, true);
        return;
      }
    } else {
      state.integrity -= 1;
      state.combo = 1;
      state.shake = 8;
      state.lockFlash = 0.5;
      state.lockFlashColor = '#e26b5c';
      sfxMiss();
      addPopup(getCaliperX(), getChannelCenterY() - 56, 'WRONG BIN', '#e26b5c');
      setSortDockState(`✕ Mis-sorted ${partType}! Expected ${expected.toUpperCase()}`, 'err');
      if (state.integrity <= 0) {
        updateHUD();
        endGame('HULL BREACHED');
        return;
      }
    }
    updateHUD();
  }

  function togglePause() {
    if (state.mode === 'playing') {
      state.mode = 'paused';
      pauseOverlay.classList.remove('hidden');
    } else if (state.mode === 'paused') {
      state.mode = 'playing';
      pauseOverlay.classList.add('hidden');
    }
  }

  function openMainMenu() {
    state.mode = 'title';
    state.pendingSort = null;
    state.gates = [];
    state.calvingBergs = [];
    state.particles = [];
    state.rings = [];
    state.popups = [];
    sortDock.classList.add('hidden');
    pauseOverlay.classList.add('hidden');
    showMenuView('main');
    overOverlay.classList.add('hidden');
    startOverlay.classList.remove('hidden');
  }

  function selectLevel(levelNum) {
    selectedLevel = Number(levelNum) || 1;
    const cfg = LEVELS[selectedLevel];
    selectedLevelPill.textContent = `LEVEL ${String(selectedLevel).padStart(2, '0')} · ${cfg.name}`;
    levelCards.forEach((card) => {
      card.classList.toggle('selected', Number(card.dataset.level) === selectedLevel);
    });
    playTone(420 + selectedLevel * 55, 0.08, 'triangle', 0.05);
  }

  function spawnGate(offsetX = 0) {
    const cfg = LEVELS[selectedLevel] || LEVELS[1];
    const sectorSpeed = cfg.baseSpeed + (state.sector - 1) * 24;
    const prevGate = state.gates[state.gates.length - 1];
    let span = 0.18 + Math.random() * 0.64;
    if (prevGate) {
      let tries = 0;
      while (Math.abs(span - prevGate.span) < 0.12 && tries < 6) {
        span = 0.18 + Math.random() * 0.64;
        tries++;
      }
    }
    const x = width + 110 + offsetX;
    const partTypes = ['ICE BLOCK', 'FLOE SLAB', 'GLACIER CORE', 'RIDGE BEAM'];
    const partType = partTypes[Math.floor(Math.random() * partTypes.length)];
    state.gates.push({
      x,
      w: 38 + Math.round(Math.random() * 20), // horizontal thickness of the incoming part
      span,
      speed: sectorSpeed,
      partType,
      resolved: false,
      result: null,
      driftPhase: Math.random() * Math.PI * 2,
      driftAmp: Math.min(0.08, cfg.drift + (state.sector >= 3 ? (state.sector - 2) * 0.012 : 0)),
      buoyPulse: Math.random() * Math.PI * 2,
      alpha: 1,
    });
  }

  function updateHUD() {
    const cfg = LEVELS[selectedLevel] || LEVELS[1];
    scoreVal.textContent = state.score;
    bestVal.textContent = bestScore;
    comboVal.textContent = `×${state.combo}`;
    zoneVal.textContent = `${String(selectedLevel).padStart(2, '0')}·S${state.sector}`;
    tolVal.textContent = `±${(cfg.perfectTol * 100).toFixed(1)}m`;

    const secs = Math.max(0, Math.ceil(state.timeLeft));
    timeVal.textContent = `${secs}s`;
    timeVal.classList.toggle('warn', state.mode === 'playing' && secs <= 10);

    // Nearest unresolved gate width
    const nextGate = state.gates.find((g) => !g.resolved);
    if (nextGate) {
      partWidthVal.textContent = `${Math.round(getCurrentGateSpan(nextGate) * 100)}m`;
    } else {
      partWidthVal.textContent = '--m';
    }

    const kpa = Math.round(100 + state.pressure * 520);
    pressureVal.textContent = state.pressureLockout > 0 ? `VENT ${kpa}` : `${kpa} kPa`;
    pressureVal.classList.toggle('warn', state.pressure >= 0.82 || state.pressureLockout > 0);

    integrityPips.forEach((pip, idx) => {
      pip.classList.toggle('active', idx < state.integrity);
    });
  }

  function startGame() {
    ensureAudio();
    sfxStart();
    state.mode = 'playing';
    state.score = 0;
    state.combo = 1;
    state.sector = 1;
    state.integrity = 3;
    state.timeLeft = 60;
    state.gatesCleared = 0;
    state.sortedCorrect = 0;
    state.pendingSort = null;
    state.perfectLocks = 0;
    state.caliperSpan = 0.48;
    state.targetSpan = 0.48;
    state.prevCaliperSpan = 0.48;
    state.pressure = 0.16;
    state.pressureLockout = 0;
    state.shake = 0;
    state.lockFlash = 0;
    state.gates = [];
    state.calvingBergs = [];
    state.particles = [];
    state.rings = [];
    state.popups = [];
    state.calveTimer = 4.0;
    state.spawnTimer = 0.35;
    keys.widen = false;
    keys.narrow = false;
    draggingJaws = false;
    dragMoved = false;
    lastTickStep = -1;

    spawnGate(0);
    updateHUD();
    sortDock.classList.remove('hidden');
    pauseOverlay.classList.add('hidden');
    setSortDockState('Lock a part reading, then sort it into its tolerance bin');
    startOverlay.classList.add('hidden');
    overOverlay.classList.add('hidden');
  }

  function endGame(reason = 'HULL BREACHED', victory = false) {
    state.mode = 'gameover';
    state.pendingSort = null;
    sortDock.classList.add('hidden');
    if (state.score > bestScore) {
      bestScore = state.score;
      localStorage.setItem(BEST_KEY, String(bestScore));
    }
    overTitle.textContent = reason;
    overTitle.style.color = victory ? '#f7d99c' : '';
    nextLevelBtn.classList.toggle('hidden', !(victory && selectedLevel < 4));
    updateHUD();
    finalScore.textContent = state.score;
    finalBest.textContent = bestScore;
    finalGates.textContent = state.gatesCleared;
    finalPerfects.textContent = state.perfectLocks;
    overOverlay.classList.remove('hidden');
  }

  function spawnParticles(x, y, color, count = 14) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 60 + Math.random() * 140;
      state.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        r: 2 + Math.random() * 2.5,
        color,
      });
    }
  }

  function spawnRing(x, y, color) {
    state.rings.push({ x, y, r: 16, maxR: 92, life: 0.55, maxLife: 0.55, color });
  }

  function addPopup(x, y, text, color) {
    state.popups.push({
      x,
      y,
      text,
      color,
      life: 0.9,
      maxLife: 0.9,
    });
  }

  function getCurrentGateSpan(gate) {
    if (gate.driftAmp === 0) return gate.span;
    return clamp(gate.span + Math.sin(state.time * 1.9 + gate.driftPhase) * gate.driftAmp, 0.16, 0.86);
  }

  function attemptLock() {
    if (state.mode !== 'playing') return;
    ensureAudio();

    const caliperX = getCaliperX();
    // Find nearest unresolved gate within generous strike window
    let candidate = null;
    let bestDist = Infinity;
    for (const g of state.gates) {
      if (g.resolved) continue;
      const d = Math.abs(g.x - caliperX);
      if (d < 130 && d < bestDist) {
        bestDist = d;
        candidate = g;
      }
    }

    if (!candidate) {
      // Soft feedback pulse on empty lock
      state.lockFlash = 0.25;
      state.lockFlashColor = 'rgba(142, 167, 181, 0.5)';
      playTone(220, 0.08, 'sine', 0.03);
      return;
    }

    const actualSpan = getCurrentGateSpan(candidate);
    const spanError = Math.abs(state.caliperSpan - actualSpan);
    const centerY = getChannelCenterY();
    const maxHalf = getMaxHalfGap();
    const topY = centerY - actualSpan * maxHalf;
    const botY = centerY + actualSpan * maxHalf;

    candidate.resolved = true;

    const cfg = LEVELS[selectedLevel] || LEVELS[1];
    const measuredM = state.caliperSpan * 100;
    const targetM = actualSpan * 100;
    const errorM = Math.abs(measuredM - targetM);
    const perfectTolM = cfg.perfectTol * 100;
    const goodTolM = cfg.goodTol * 100;

    if (spanError <= cfg.perfectTol) {
      // PERFECT
      candidate.result = 'perfect';
      state.perfectLocks++;
      state.gatesCleared++;
      const pts = 150 * state.combo;
      state.score += pts;
      state.combo = Math.min(8, state.combo + 1);
      state.lockFlash = 0.65;
      state.lockFlashColor = '#f7d99c';
      sfxLockPerfect();
      spawnRing(candidate.x, centerY, '#f7d99c');
      spawnParticles(candidate.x, topY, '#f7d99c', 12);
      spawnParticles(candidate.x, botY, '#f7d99c', 12);
      addPopup(candidate.x, centerY - 30, `PERFECT +${pts} · Δ${errorM.toFixed(1)}m ≤ ±${perfectTolM.toFixed(1)}m`, '#f7d99c');
    } else if (spanError <= cfg.goodTol) {
      // GOOD
      candidate.result = 'good';
      state.gatesCleared++;
      const pts = 80 * state.combo;
      state.score += pts;
      state.lockFlash = 0.4;
      state.lockFlashColor = '#7fd8be';
      sfxLockGood();
      spawnRing(candidate.x, centerY, '#7fd8be');
      spawnParticles(candidate.x, topY, '#7fd8be', 8);
      spawnParticles(candidate.x, botY, '#7fd8be', 8);
      addPopup(candidate.x, centerY - 30, `PASS +${pts} · Δ${errorM.toFixed(1)}m ≤ ±${goodTolM.toFixed(1)}m`, '#7fd8be');
    } else {
      // MISS
      candidate.result = 'miss';
      state.combo = 1;
      state.integrity -= 1;
      state.shake = 10;
      state.lockFlash = 0.55;
      state.lockFlashColor = '#e26b5c';
      sfxMiss();
      spawnRing(candidate.x, centerY, '#e26b5c');
      spawnParticles(candidate.x, centerY, '#e26b5c', 14);
      addPopup(candidate.x, centerY - 30, `FAIL · Δ${errorM.toFixed(1)}m > ±${goodTolM.toFixed(1)}m`, '#e26b5c');
      if (state.integrity <= 0) {
        updateHUD();
        endGame();
        return;
      }
    }

    // Queue the locked part for sorting
    state.pendingSort = {
      expected: candidate.result,
      partType: candidate.partType || 'ICE BLOCK',
      errorM,
    };
    setSortDockState(`Sort ${state.pendingSort.partType} (Δ${errorM.toFixed(1)}m): press 1 PERFECT · 2 PASS · 3 REJECT`);

    // Level completion condition: measure & clear target number of parts
    const levelGoal = cfg.goal || 0;
    if (levelGoal > 0 && state.gatesCleared >= levelGoal) {
      sfxVictory();
      updateHUD();
      endGame(`LEVEL ${String(selectedLevel).padStart(2, '0')} VICTORY`, true);
      return;
    }

    // Advance sector every 5 cleared gates
    state.sector = 1 + Math.floor(state.gatesCleared / 5);
    if (state.score > bestScore) {
      bestScore = state.score;
      localStorage.setItem(BEST_KEY, String(bestScore));
    }
    updateHUD();
  }

  // Event listeners
  startBtn.addEventListener('click', startGame);
  retryBtn.addEventListener('click', startGame);
  launchLevelBtn.addEventListener('click', startGame);
  levelsBtn.addEventListener('click', () => { ensureAudio(); showMenuView('levels'); });
  instructionsBtn.addEventListener('click', () => { ensureAudio(); showMenuView('instructions'); });
  instructionsBackBtn.addEventListener('click', () => showMenuView('main'));
  levelsBackBtn.addEventListener('click', () => showMenuView('main'));
  pauseBtn.addEventListener('click', togglePause);
  resumeBtn.addEventListener('click', togglePause);
  pauseRestartBtn.addEventListener('click', startGame);
  pauseMenuBtn.addEventListener('click', openMainMenu);
  menuHudBtn.addEventListener('click', openMainMenu);
  overMenuBtn.addEventListener('click', openMainMenu);
  nextLevelBtn.addEventListener('click', () => {
    selectLevel(Math.min(4, selectedLevel + 1));
    startGame();
  });
  sortPerfectBtn.addEventListener('click', () => handleSortChoice('perfect'));
  sortPassBtn.addEventListener('click', () => handleSortChoice('good'));
  sortRejectBtn.addEventListener('click', () => handleSortChoice('miss'));
  levelCards.forEach((card) => {
    card.addEventListener('click', () => {
      ensureAudio();
      selectLevel(card.dataset.level);
    });
  });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyP' || e.code === 'Escape') {
      if (state.mode === 'playing' || state.mode === 'paused') {
        togglePause();
      }
    }
    if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'ArrowRight' || e.code === 'KeyD') {
      keys.widen = true;
    }
    if (e.code === 'ArrowDown' || e.code === 'KeyS' || e.code === 'ArrowLeft' || e.code === 'KeyA') {
      keys.narrow = true;
    }
    if (state.mode === 'playing' && state.pendingSort) {
      if (e.code === 'Digit1') handleSortChoice('perfect');
      if (e.code === 'Digit2') handleSortChoice('good');
      if (e.code === 'Digit3') handleSortChoice('miss');
    }
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      if (state.mode === 'playing') {
        attemptLock();
      } else if (state.mode === 'title' && e.code === 'Space') {
        startGame();
      } else if (state.mode === 'gameover' && e.code === 'Space') {
        startGame();
      }
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'KeyP' || e.code === 'Escape') {
      if (state.mode === 'playing' || state.mode === 'paused') {
        togglePause();
      }
    }
    if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'ArrowRight' || e.code === 'KeyD') {
      keys.widen = false;
    }
    if (e.code === 'ArrowDown' || e.code === 'KeyS' || e.code === 'ArrowLeft' || e.code === 'KeyA') {
      keys.narrow = false;
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (state.mode !== 'playing') return;
    pointerActive = true;
    setSpanFromClientY(e.clientY);
    if (draggingJaws && Math.abs(e.clientY - dragStartY) > 6) {
      dragMoved = true;
    }
  });

  canvas.addEventListener('pointerdown', (e) => {
    if (state.mode !== 'playing') return;
    ensureAudio();
    pointerActive = true;
    draggingJaws = true;
    dragStartY = e.clientY;
    dragMoved = false;
    setSpanFromClientY(e.clientY);
  });

  window.addEventListener('pointerup', () => {
    if (!draggingJaws) return;
    draggingJaws = false;
    if (state.mode === 'playing' && !dragMoved) {
      attemptLock();
    }
  });

  canvas.addEventListener('wheel', (e) => {
    if (state.mode !== 'playing') return;
    e.preventDefault();
    state.targetSpan = clamp(state.targetSpan - e.deltaY * 0.00055, 0.14, 0.88);
  }, { passive: false });

  // Update loop
  function update(dt) {
    state.time += dt;

    // Gentle idle animation on title screen
    if (state.mode !== 'playing') {
      state.caliperSpan = 0.42 + Math.sin(state.time * 0.9) * 0.14;
      state.targetSpan = state.caliperSpan;
    } else {
      if (state.pressureLockout > 0) {
        state.pressureLockout = Math.max(0, state.pressureLockout - dt);
        state.pressure = Math.max(0.28, state.pressure - dt * 0.55);
      } else {
        const kbSpeed = 0.85;
        if (keys.widen) {
          pointerActive = false;
          state.targetSpan = clamp(state.targetSpan + kbSpeed * dt, 0.14, 0.88);
        }
        if (keys.narrow) {
          pointerActive = false;
          state.targetSpan = clamp(state.targetSpan - kbSpeed * dt, 0.14, 0.88);
        }
        // Smooth caliper inertia
        const lerp = pointerActive ? 16 : 12;
        state.caliperSpan += (state.targetSpan - state.caliperSpan) * Math.min(1, dt * lerp);

        // Build pressure during caliper adjustments (higher sensitivity on harder levels)
        const deltaSpan = Math.abs(state.caliperSpan - state.prevCaliperSpan);
        const baseline = 0.14 + (1 - (state.caliperSpan - 0.14) / 0.74) * 0.22;
        const pressureGain = 1.85 + (selectedLevel - 1) * 0.35;
        if (deltaSpan > 0.001) {
          state.pressure += deltaSpan * pressureGain;
        } else {
          state.pressure += (baseline - state.pressure) * Math.min(1, dt * 1.85);
        }

        // Loss condition: pressure reaches critical redline
        if (state.pressure >= 0.96) {
          state.pressure = 0.96;
          state.shake = Math.max(state.shake, 10);
          sfxMiss();
          spawnParticles(getCaliperX(), getChannelCenterY(), '#e26b5c', 18);
          updateHUD();
          endGame('CRITICAL REDLINE EXCEEDED', false);
          return;
        }
        state.pressure = clamp(state.pressure, 0.08, 0.96);
        state.prevCaliperSpan = state.caliperSpan;
        playTickIfNeeded();
      }
    }

    // Decay feedback timers
    state.shake = Math.max(0, state.shake - dt * 28);
    state.lockFlash = Math.max(0, state.lockFlash - dt * 2.1);

    // Move mist
    for (const m of state.mistBands) {
      m.x -= m.speed * dt;
      if (m.x + m.w < 0) m.x = 1.05;
    }

    // Drift floating icebergs
    const iceBoost = state.mode === 'playing' ? 1 + (state.sector - 1) * 0.22 : 0.7;
    for (const berg of state.icebergs) {
      berg.x -= berg.speed * iceBoost * dt;
      if (berg.x < -0.14) berg.x = 1.12;
    }

    // Moving calving icebergs that encroach on the fjord route (skipped on Level 1 tutorial)
    const isTutorialLevel = Boolean((LEVELS[selectedLevel] || LEVELS[1]).tutorial);
    if (state.mode === 'playing' && !isTutorialLevel) {
      state.calveTimer -= dt;
      const calveInterval = Math.max(3.2, 6.4 - selectedLevel * 0.85);
      const maxBergs = selectedLevel >= 2 ? 3 : 2;
      if (state.calveTimer <= 0 && state.calvingBergs.length < maxBergs) {
        const fromTop = Math.random() < 0.5;
        state.calvingBergs.push({
          x: width + 90,
          fromTop,
          intrusion: 0.14 + Math.random() * 0.16, // grows into channel
          currentIntrusion: 0.02,
          w: 58 + Math.random() * 34,
          speed: 95 + selectedLevel * 18 + (state.sector - 1) * 10,
          scraped: false,
          phase: Math.random() * Math.PI * 2,
        });
        state.calveTimer = calveInterval;
        spawnParticles(width - 20, fromTop ? getChannelCenterY() - getMaxHalfGap() : getChannelCenterY() + getMaxHalfGap(), '#dff5ff', 10);
      }

      const calX = getCaliperX();
      const centerY = getChannelCenterY();
      const maxHalf = getMaxHalfGap();
      const jawTopY = centerY - state.caliperSpan * maxHalf;
      const jawBotY = centerY + state.caliperSpan * maxHalf;

      for (let i = state.calvingBergs.length - 1; i >= 0; i--) {
        const cb = state.calvingBergs[i];
        cb.x -= cb.speed * dt;
        // Gradually calve farther into the fjord route
        cb.currentIntrusion += (cb.intrusion - cb.currentIntrusion) * Math.min(1, dt * 1.1);

        // Check if an extended vernier jaw scrapes the calving iceberg
        if (!cb.scraped && Math.abs(cb.x - calX) < cb.w * 0.5 + 24) {
          const edgeY = cb.fromTop
            ? centerY - maxHalf + cb.currentIntrusion * maxHalf * 2
            : centerY + maxHalf - cb.currentIntrusion * maxHalf * 2;
          const hit = cb.fromTop ? jawTopY < edgeY : jawBotY > edgeY;
          if (hit) {
            cb.scraped = true;
            state.pressure = Math.min(0.96, state.pressure + 0.16);
            state.shake = Math.max(state.shake, 6);
            playTone(155, 0.2, 'sawtooth', 0.05, 90);
            spawnParticles(calX, edgeY, '#cceafa', 12);
            addPopup(calX, edgeY + (cb.fromTop ? 18 : -14), 'ICE SCRAPE! +PRESSURE', '#f7d99c');
          }
        }

        if (cb.x < -cb.w - 40) state.calvingBergs.splice(i, 1);
      }
    }

    // Update falling snow
    for (const f of state.snowflakes) {
      f.y += f.vy * dt;
      f.x += (f.vx + Math.sin(state.time * 1.4 + f.sway) * 0.006) * dt;
      if (f.y > 1.02) {
        f.y = -0.02;
        f.x = Math.random();
      }
      if (f.x < -0.02) f.x = 1.02;
    }

    if (state.mode === 'playing') {
      const calX = getCaliperX();
      const centerY = getChannelCenterY();
      const maxHalf = getMaxHalfGap();
      state.timeLeft = Math.max(0, state.timeLeft - dt);
      if (state.timeLeft <= 0) {
        endGame('TIME EXPIRED');
        return;
      }

      const caliperX = getCaliperX();
      const cfg = LEVELS[selectedLevel] || LEVELS[1];
      const spawnInterval = Math.max(1.25, cfg.spawnBase - (state.sector - 1) * 0.12);
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        spawnGate(0);
        state.spawnTimer = spawnInterval;
      }

      for (let i = state.gates.length - 1; i >= 0; i--) {
        const g = state.gates[i];
        g.x -= g.speed * dt;

        // Collision: incoming part <-> calving icebergs
        const partHalfW = (g.w || 46) * 0.5;
        const partSpan = getCurrentGateSpan(g);
        const partTopY = centerY - partSpan * maxHalf;
        const partBotY = centerY + partSpan * maxHalf;

        for (const cb of state.calvingBergs) {
          if (Math.abs(g.x - cb.x) < partHalfW + cb.w * 0.48) {
            const cbEdgeY = cb.fromTop
              ? centerY - maxHalf + cb.currentIntrusion * maxHalf * 2
              : centerY + maxHalf - cb.currentIntrusion * maxHalf * 2;
            const partHitsBerg = cb.fromTop ? partTopY < cbEdgeY : partBotY > cbEdgeY;
            if (partHitsBerg && !g.resolved) {
              // Compress part slightly away from the iceberg with ice chips
              g.span = clamp(g.span - dt * 0.14, 0.18, 0.84);
              if (Math.random() < 0.25) {
                spawnParticles(g.x, cbEdgeY, '#cceafa', 2);
              }
            }
          }
        }

        // Collision: incoming part <-> caliper jaws (when crossing caliper X)
        if (!g.resolved && !g.jawTouched && Math.abs(g.x - calX) < partHalfW + 18) {
          const spanDelta = Math.abs(state.caliperSpan - getCurrentGateSpan(g));
          if (spanDelta <= 0.08) {
            g.jawTouched = true;
            spawnParticles(calX, centerY - state.caliperSpan * maxHalf, '#f7d99c', 5);
            spawnParticles(calX, centerY + state.caliperSpan * maxHalf, '#f7d99c', 5);
          }
        }

        // If an unresolved gate passes completely behind the caliper line, count as miss
        if (!g.resolved && g.x < caliperX - 115) {
          g.resolved = true;
          g.result = 'miss';
          state.combo = 1;
          state.integrity -= 1;
          state.shake = 9;
          state.lockFlash = 0.5;
          state.lockFlashColor = '#e26b5c';
          sfxMiss();
          addPopup(caliperX, getChannelCenterY() - 26, 'MISSED GATE', '#e26b5c');
          updateHUD();
          if (state.integrity <= 0) {
            endGame();
            return;
          }
        }

        if (g.resolved) {
          g.alpha = Math.max(0, g.alpha - dt * 1.4);
        }
        if (g.x < -140) {
          state.gates.splice(i, 1);
        }
      }
    }

    // Update particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }

    // Update expanding measurement lock rings
    for (let i = state.rings.length - 1; i >= 0; i--) {
      const rg = state.rings[i];
      rg.life -= dt;
      rg.r = 16 + (1 - rg.life / rg.maxLife) * (rg.maxR - 16);
      if (rg.life <= 0) state.rings.splice(i, 1);
    }

    // Update popups
    for (let i = state.popups.length - 1; i >= 0; i--) {
      const pop = state.popups[i];
      pop.y -= dt * 36;
      pop.life -= dt;
      if (pop.life <= 0) state.popups.splice(i, 1);
    }
  }

  // Rendering helpers
  function drawSkyAndMountains() {
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#0a1620');
    sky.addColorStop(0.28, '#173242');
    sky.addColorStop(0.55, '#123142');
    sky.addColorStop(1, '#08161f');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    // Subtle stars in upper twilight sky
    for (const s of state.stars) {
      const twinkle = 0.45 + 0.55 * Math.sin(state.time * 1.6 + s.twinkle);
      ctx.fillStyle = `rgba(237, 243, 245, ${0.18 + twinkle * 0.45})`;
      ctx.beginPath();
      ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant snow-capped fjord peaks
    const colors = ['#0d2433', '#123144', '#0e2838'];
    for (const m of state.mountains) {
      ctx.fillStyle = colors[m.layer];
      ctx.beginPath();
      ctx.moveTo(0, height * 0.42);
      for (const p of m.pts) {
        ctx.lineTo(p.t * width, p.y * height);
      }
      ctx.lineTo(width, height * 0.42);
      ctx.closePath();
      ctx.fill();

      // Glacial snow cap highlight along the upper ridge
      ctx.strokeStyle = m.layer === 0 ? 'rgba(214, 240, 252, 0.22)' : 'rgba(186, 228, 246, 0.16)';
      ctx.lineWidth = m.layer === 0 ? 2.5 : 1.5;
      ctx.beginPath();
      m.pts.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(p.t * width, p.y * height);
        else ctx.lineTo(p.t * width, p.y * height);
      });
      ctx.stroke();
    }
  }

  function drawIceberg(x, y, w, h, peakShift) {
    const px = x + w * peakShift;

    // Underwater teal shadow reflection
    ctx.fillStyle = 'rgba(72, 168, 198, 0.22)';
    ctx.beginPath();
    ctx.ellipse(x, y + h * 0.45, w * 0.52, h * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();

    // Left sunlit snow face
    ctx.fillStyle = '#dff5ff';
    ctx.beginPath();
    ctx.moveTo(x - w * 0.5, y + h * 0.18);
    ctx.lineTo(px, y - h * 0.72);
    ctx.lineTo(x + w * 0.08, y + h * 0.24);
    ctx.closePath();
    ctx.fill();

    // Right glacial blue shaded face
    ctx.fillStyle = '#6db6d4';
    ctx.beginPath();
    ctx.moveTo(px, y - h * 0.72);
    ctx.lineTo(x + w * 0.5, y + h * 0.16);
    ctx.lineTo(x + w * 0.08, y + h * 0.24);
    ctx.closePath();
    ctx.fill();

    // Foam wake line
    ctx.strokeStyle = 'rgba(233, 249, 255, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.56, y + h * 0.2);
    ctx.quadraticCurveTo(x, y + h * 0.32, x + w * 0.56, y + h * 0.18);
    ctx.stroke();
  }

  function drawWaterChannel() {
    const centerY = getChannelCenterY();
    const maxHalf = getMaxHalfGap();
    const topBank = centerY - maxHalf - 18;
    const botBank = centerY + maxHalf + 18;
    const chH = botBank - topBank;

    // Deep arctic fjord water fill
    const waterGrad = ctx.createLinearGradient(0, topBank, 0, botBank);
    waterGrad.addColorStop(0, '#0a202d');
    waterGrad.addColorStop(0.28, '#133d52');
    waterGrad.addColorStop(0.5, '#1b536b');
    waterGrad.addColorStop(0.72, '#133d52');
    waterGrad.addColorStop(1, '#091d29');
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, topBank, width, chH);

    // Subtle glowing narrow navigation fairway in the center
    const fairwayGrad = ctx.createLinearGradient(0, centerY - maxHalf * 0.75, 0, centerY + maxHalf * 0.75);
    fairwayGrad.addColorStop(0, 'rgba(135, 218, 245, 0)');
    fairwayGrad.addColorStop(0.5, 'rgba(135, 218, 245, 0.09)');
    fairwayGrad.addColorStop(1, 'rgba(135, 218, 245, 0)');
    ctx.fillStyle = fairwayGrad;
    ctx.fillRect(0, centerY - maxHalf * 0.75, width, maxHalf * 1.5);

    // Animated flowing current ribbons
    for (let i = 0; i < 11; i++) {
      const y = topBank + 20 + (i / 10) * (chH - 40);
      const speed = 34 + (i % 4) * 14;
      const offset = (state.time * speed) % 200;
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(218, 245, 255, 0.14)' : 'rgba(148, 216, 238, 0.08)';
      ctx.lineWidth = i % 3 === 0 ? 1.8 : 1.1;
      ctx.beginPath();
      for (let x = -200; x < width + 200; x += 100) {
        const px = x - offset;
        const amp = 2.5 + Math.sin(state.time * 1.5 + i) * 1.5;
        ctx.moveTo(px, y);
        ctx.quadraticCurveTo(px + 25, y - amp, px + 50, y);
        ctx.quadraticCurveTo(px + 75, y + amp, px + 100, y);
      }
      ctx.stroke();
    }

    // Center datum line (brass cartographic dashed line)
    ctx.save();
    ctx.setLineDash([8, 10]);
    ctx.strokeStyle = 'rgba(224, 179, 106, 0.24)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, centerY);
    ctx.lineTo(width, centerY);
    ctx.stroke();
    ctx.restore();

    // Floating icebergs near the narrow channel edges
    for (const berg of state.icebergs) {
      const bx = berg.x * width;
      const by = topBank + berg.lane * chH + Math.sin(state.time * 1.8 + berg.bobPhase) * 3.5;
      drawIceberg(bx, by, berg.w, berg.h, berg.peakShift);
    }

    // Active calving icebergs encroaching from the glacier shelves
    for (const cb of state.calvingBergs) {
      const edgeY = cb.fromTop
        ? centerY - maxHalf + cb.currentIntrusion * maxHalf * 2
        : centerY + maxHalf - cb.currentIntrusion * maxHalf * 2;
      const baseY = cb.fromTop ? topBank : botBank;
      const near = Math.abs(cb.x - getCaliperX()) < cb.w * 0.5 + 80;
      ctx.save();
      ctx.fillStyle = cb.fromTop ? '#d4f0fc' : '#b2ddf0';
      ctx.strokeStyle = near ? '#f7d99c' : 'rgba(233, 249, 255, 0.7)';
      ctx.lineWidth = near ? 2.2 : 1.4;
      ctx.beginPath();
      ctx.moveTo(cb.x - cb.w * 0.52, baseY);
      ctx.lineTo(cb.x - cb.w * 0.36, edgeY + (cb.fromTop ? -6 : 6));
      ctx.lineTo(cb.x + cb.w * 0.08, edgeY);
      ctx.lineTo(cb.x + cb.w * 0.44, edgeY + (cb.fromTop ? -10 : 10));
      ctx.lineTo(cb.x + cb.w * 0.52, baseY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Top glacier cliff shelf & snowy overhang
    ctx.fillStyle = '#0b1c27';
    ctx.fillRect(0, topBank - 28, width, 30);

    ctx.fillStyle = '#cceafa';
    ctx.beginPath();
    ctx.moveTo(0, topBank);
    for (const p of state.glacierTop) {
      ctx.lineTo(p.t * width, topBank - p.ridge);
    }
    ctx.lineTo(width, topBank);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#79bdd8';
    ctx.fillRect(0, topBank - 3, width, 4);

    // Bottom glacier cliff shelf & snowy ridge
    ctx.fillStyle = '#07141d';
    ctx.fillRect(0, botBank - 2, width, height - botBank + 4);

    ctx.fillStyle = '#b9e0f2';
    ctx.beginPath();
    ctx.moveTo(0, botBank);
    for (const p of state.glacierBot) {
      ctx.lineTo(p.t * width, botBank + p.ridge);
    }
    ctx.lineTo(width, botBank);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(233, 249, 255, 0.48)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, topBank);
    ctx.lineTo(width, topBank);
    ctx.moveTo(0, botBank);
    ctx.lineTo(width, botBank);
    ctx.stroke();

    // Drifting sea mist bands
    for (const m of state.mistBands) {
      const gx = m.x * width;
      const gy = m.y * height;
      const gw = m.w * width;
      const mist = ctx.createRadialGradient(gx + gw * 0.5, gy, 10, gx + gw * 0.5, gy, gw * 0.5);
      mist.addColorStop(0, `rgba(216, 240, 250, ${m.alpha})`);
      mist.addColorStop(1, 'rgba(216, 240, 250, 0)');
      ctx.fillStyle = mist;
      ctx.fillRect(gx, gy - 45, gw, 90);
    }
  }

  function drawSnow() {
    ctx.fillStyle = '#eef8ff';
    for (const f of state.snowflakes) {
      ctx.globalAlpha = f.alpha;
      ctx.beginPath();
      ctx.arc(f.x * width, f.y * height, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawGate(gate) {
    const centerY = getChannelCenterY();
    const maxHalf = getMaxHalfGap();
    const span = getCurrentGateSpan(gate);
    const topY = centerY - span * maxHalf;
    const botY = centerY + span * maxHalf;
    const partH = botY - topY;
    const partW = gate.w || 46;
    const inStrikeZone = !gate.resolved && Math.abs(gate.x - getCaliperX()) < 130;

    ctx.save();
    ctx.globalAlpha = gate.alpha;

    const color =
      gate.result === 'perfect'
        ? '#f7d99c'
        : gate.result === 'good'
          ? '#7fd8be'
          : gate.result === 'miss'
            ? '#e26b5c'
            : inStrikeZone
              ? '#e9f7ff'
              : '#9ad0e6';

    // Solid faceted icy part floating between the jaws
    const partGrad = ctx.createLinearGradient(gate.x - partW * 0.5, topY, gate.x + partW * 0.5, botY);
    if (gate.resolved) {
      partGrad.addColorStop(0, `${color}55`);
      partGrad.addColorStop(1, `${color}22`);
    } else {
      partGrad.addColorStop(0, 'rgba(223, 245, 255, 0.85)');
      partGrad.addColorStop(0.5, 'rgba(128, 198, 224, 0.72)');
      partGrad.addColorStop(1, 'rgba(56, 128, 158, 0.82)');
    }

    ctx.fillStyle = partGrad;
    ctx.strokeStyle = color;
    ctx.lineWidth = inStrikeZone ? 2.4 : 1.5;
    ctx.beginPath();
    ctx.roundRect(gate.x - partW * 0.5, topY, partW, partH, 6);
    ctx.fill();
    ctx.stroke();

    // Subtle crystalline diagonal facet sheen inside the part
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(gate.x - partW * 0.3, topY + 12);
    ctx.lineTo(gate.x + partW * 0.3, topY + partH * 0.35);
    ctx.moveTo(gate.x - partW * 0.25, botY - partH * 0.3);
    ctx.lineTo(gate.x + partW * 0.25, botY - 12);
    ctx.stroke();

    // Top & bottom contact plates where the vernier jaws clamp
    const pulse = 0.75 + 0.25 * Math.sin(state.time * 4.5 + gate.buoyPulse);
    for (const y of [topY, botY]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(gate.x - partW * 0.38, y - 3.5, partW * 0.76, 7, 3);
      ctx.fill();

      if (inStrikeZone) {
        ctx.strokeStyle = color;
        ctx.globalAlpha = gate.alpha * 0.45 * pulse;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(gate.x, y, 12 + pulse * 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = gate.alpha;
      }
    }

    // Measurement callout centered on the part
    const reading = Math.round(span * 100);
    ctx.fillStyle = gate.resolved ? color : '#081b27';
    ctx.font = '800 12px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${reading}m`, gate.x, centerY + 4);

    // Part type tag above the upper edge
    ctx.fillStyle = color;
    ctx.font = '700 9px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(gate.partType || 'ICE BLOCK', gate.x, topY - 10);

    ctx.restore();
  }

  function drawCaliper() {
    const x = getCaliperX();
    const centerY = getChannelCenterY();
    const maxHalf = getMaxHalfGap();
    const topY = centerY - state.caliperSpan * maxHalf;
    const botY = centerY + state.caliperSpan * maxHalf;
    const topBank = centerY - maxHalf - 16;
    const botBank = centerY + maxHalf + 16;

    // Soft lock flash glow
    if (state.lockFlash > 0) {
      ctx.save();
      ctx.globalAlpha = state.lockFlash * 0.42;
      ctx.strokeStyle = state.lockFlashColor;
      ctx.lineWidth = 22 * state.lockFlash;
      ctx.beginPath();
      ctx.moveTo(x, topY);
      ctx.lineTo(x, botY);
      ctx.stroke();
      ctx.restore();
    }

    // Subtle strike-zone bracket around caliper X
    ctx.strokeStyle = 'rgba(173, 224, 245, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - 130, centerY - maxHalf - 6);
    ctx.lineTo(x - 130, centerY + maxHalf + 6);
    ctx.moveTo(x + 130, centerY - maxHalf - 6);
    ctx.lineTo(x + 130, centerY + maxHalf + 6);
    ctx.stroke();

    // Full-height steel guide rail anchored to the glacier shelves
    ctx.fillStyle = '#183242';
    ctx.fillRect(x - 5, topBank, 10, botBank - topBank);
    ctx.strokeStyle = 'rgba(206, 238, 252, 0.32)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 5, topBank, 10, botBank - topBank);

    // Engraved main ruler graduations along the guide rail
    for (let i = 0; i <= 20; i++) {
      const ty = centerY - maxHalf + (i / 20) * (maxHalf * 2);
      const major = i % 5 === 0;
      ctx.strokeStyle = major ? 'rgba(247, 217, 156, 0.65)' : 'rgba(206, 238, 252, 0.28)';
      ctx.lineWidth = major ? 1.4 : 0.9;
      ctx.beginPath();
      ctx.moveTo(x - (major ? 10 : 6), ty);
      ctx.lineTo(x - 5, ty);
      ctx.moveTo(x + 5, ty);
      ctx.lineTo(x + (major ? 10 : 6), ty);
      ctx.stroke();
    }

    // Heavy glacier-shelf anchor clamps at top & bottom banks
    for (const ay of [topBank, botBank]) {
      ctx.fillStyle = '#243c4c';
      ctx.strokeStyle = '#e0b36a';
      ctx.lineWidth = 1.4;
      ctx.fillRect(x - 16, ay - 7, 32, 14);
      ctx.strokeRect(x - 16, ay - 7, 32, 14);
    }

    // Inner clamped brass spine between the two vernier jaws
    const spineGrad = ctx.createLinearGradient(x - 6, 0, x + 6, 0);
    spineGrad.addColorStop(0, '#9e7438');
    spineGrad.addColorStop(0.5, '#f7d99c');
    spineGrad.addColorStop(1, '#9e7438');
    ctx.fillStyle = spineGrad;
    ctx.fillRect(x - 3, topY, 6, botY - topY);

    // Live central gauge pressure (clamped below 1.0 to prevent exceeding redline)
    const pressureNorm = clamp(state.pressure + state.lockFlash * 0.06, 0.04, 0.98);
    const isRedline = state.pressure >= 0.82 || state.pressureLockout > 0;

    // Live alignment check against nearest approaching gate
    const cfg = LEVELS[selectedLevel] || LEVELS[1];
    const nextGate = state.gates.find((g) => !g.resolved);
    let alignDelta = null;
    let alignState = 'idle'; // 'idle' | 'perfect' | 'good'
    if (nextGate && state.mode === 'playing') {
      alignDelta = Math.abs(state.caliperSpan - getCurrentGateSpan(nextGate));
      if (alignDelta <= cfg.perfectTol) alignState = 'perfect';
      else if (alignDelta <= cfg.goodTol) alignState = 'good';
    }

    // Adjustable vernier jaws (upper & lower)
    const drawVernierJaw = (y, dir) => {
      ctx.save();
      ctx.translate(x, y);

      // Machined sliding collar around the rail
      ctx.fillStyle = '#1d3848';
      ctx.strokeStyle = alignState === 'perfect' ? '#f7d99c' : alignState === 'good' ? '#7fd8be' : '#e0b36a';
      ctx.lineWidth = alignState === 'idle' ? 1.6 : 2.2;
      ctx.beginPath();
      ctx.roundRect(-14, dir * 2 - (dir < 0 ? 18 : 0), 28, 18, 3);
      ctx.fill();
      ctx.stroke();

      // Vernier sub-scale ticks on the collar
      ctx.strokeStyle = 'rgba(233, 247, 255, 0.72)';
      ctx.lineWidth = 1;
      const tickBaseY = dir < 0 ? -15 : 5;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 4.5, tickBaseY);
        ctx.lineTo(i * 4.5, tickBaseY + 7);
        ctx.stroke();
      }

      // Extended caliper jaw blade facing the fjord channel
      ctx.fillStyle = alignState === 'perfect' ? '#ffe6a8' : '#f0c980';
      ctx.strokeStyle = '#0c1e29';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-28, dir * 12);
      ctx.lineTo(36, dir * 12);
      ctx.lineTo(26, 0);
      ctx.lineTo(-18, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Frosted tip highlight on the leading edge
      ctx.fillStyle = alignState === 'perfect' ? '#fff7df' : alignState === 'good' ? '#a6f0d8' : '#e9f7ff';
      ctx.beginPath();
      ctx.arc(24, dir * 2, alignState === 'idle' ? 2.6 : 3.6, 0, Math.PI * 2);
      ctx.fill();

      // Tension LED dot on collar
      ctx.fillStyle = pressureNorm > 0.75 ? '#e26b5c' : pressureNorm > 0.45 ? '#f7d99c' : '#7fd8be';
      ctx.beginPath();
      ctx.arc(-9, dir * 10, 2.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    drawVernierJaw(topY, -1);
    drawVernierJaw(botY, 1);

    // Central circular pressure gauge mounted on the spine
    const gaugeR = 26;
    ctx.save();
    ctx.translate(x, centerY);

    // Outer brass bezel shadow & body
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.arc(0, 3, gaugeR + 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1b313f';
    ctx.strokeStyle = isRedline ? '#e26b5c' : '#e0b36a';
    ctx.lineWidth = isRedline ? 3.8 : 3;
    ctx.beginPath();
    ctx.arc(0, 0, gaugeR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (isRedline) {
      ctx.save();
      ctx.globalAlpha = 0.35 + 0.3 * Math.sin(state.time * 18);
      ctx.strokeStyle = '#e26b5c';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, gaugeR + 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Inner dark glass dial face
    ctx.fillStyle = '#091822';
    ctx.beginPath();
    ctx.arc(0, 0, gaugeR - 4, 0, Math.PI * 2);
    ctx.fill();

    // Pressure arc segments (calm ice -> amber -> danger red)
    const startAng = Math.PI * 0.75;
    const totalArc = Math.PI * 1.5;
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = '#7fd8be';
    ctx.beginPath();
    ctx.arc(0, 0, gaugeR - 8, startAng, startAng + totalArc * 0.45);
    ctx.stroke();

    ctx.strokeStyle = '#f7d99c';
    ctx.beginPath();
    ctx.arc(0, 0, gaugeR - 8, startAng + totalArc * 0.45, startAng + totalArc * 0.75);
    ctx.stroke();

    ctx.strokeStyle = '#e26b5c';
    ctx.beginPath();
    ctx.arc(0, 0, gaugeR - 8, startAng + totalArc * 0.75, startAng + totalArc);
    ctx.stroke();

    // Animated pressure needle
    const needleAng = startAng + pressureNorm * totalArc;
    ctx.strokeStyle = '#fff5dc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(needleAng) * (gaugeR - 7), Math.sin(needleAng) * (gaugeR - 7));
    ctx.stroke();

    // Brass center pin
    ctx.fillStyle = '#e0b36a';
    ctx.beginPath();
    ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Live caliper & pressure readout badge
    const reading = Math.round(state.caliperSpan * 100);
    const kpa = Math.round(100 + pressureNorm * 520);
    ctx.fillStyle = '#f7d99c';
    ctx.font = '800 12px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`CAL ${reading}m`, x - 34, centerY - 2);
    ctx.fillStyle = isRedline ? '#e26b5c' : '#a9d6e8';
    ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(isRedline ? `REDLINE ${kpa}` : `${kpa} kPa`, x - 34, centerY + 11);
  }

  function drawParticlesAndPopups() {
    for (const rg of state.rings) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, (rg.life / rg.maxLife) * 0.75);
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const p of state.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const pop of state.popups) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
      ctx.fillStyle = pop.color;
      ctx.font = '800 14px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }
  }

  function render() {
    ctx.save();
    if (state.shake > 0.1) {
      const sx = (Math.random() - 0.5) * state.shake;
      const sy = (Math.random() - 0.5) * state.shake;
      ctx.translate(sx, sy);
    }

    drawSkyAndMountains();
    drawWaterChannel();
    for (const g of state.gates) drawGate(g);
    drawCaliper();
    drawSnow();
    drawParticlesAndPopups();

    // Level 1 guided tutorial & objective banner
    if (state.mode === 'playing' && selectedLevel === 1) {
      let msg = `OBJECTIVE: ${state.gatesCleared}/5 PARTS · Adjust jaws (Mouse / Drag / W-S) to match width`;
      if (state.pendingSort) {
        msg = `OBJECTIVE: ${state.gatesCleared}/5 · Sort part: 1 PERFECT · 2 PASS · 3 REJECT`;
      } else if (state.gatesCleared === 0 && state.gates.some((g) => !g.resolved && Math.abs(g.x - getCaliperX()) < 130)) {
        msg = `OBJECTIVE: ${state.gatesCleared}/5 · In strike zone! Press SPACE or Click to lock`;
      } else if (state.gatesCleared >= 1) {
        msg = `OBJECTIVE: ${state.gatesCleared}/5 PARTS CLEARED · Keep measuring & sorting!`;
      }

      ctx.save();
      ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
      const tw = ctx.measureText(msg).width;
      const bx = width * 0.5 - tw * 0.5 - 18;
      const by = 82;
      ctx.fillStyle = 'rgba(8, 25, 38, 0.82)';
      ctx.strokeStyle = 'rgba(247, 217, 156, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(bx, by, tw + 36, 30, 999);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f7d99c';
      ctx.textAlign = 'center';
      ctx.fillText(msg, width * 0.5, by + 20);
      ctx.restore();
    }

    ctx.restore();
  }

  // Main animation loop
  let lastTs = performance.now();
  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    if (state.mode !== 'paused') {
      update(dt);
      if (state.mode === 'playing') updateHUD();
    }
    render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
