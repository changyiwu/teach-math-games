const gameEffects = (() => {
  let context;
  let master;
  let output;
  let noiseBuffer;
  let muted = false;
  let introBus;
  let answerBus;

  function prepareAudio() {
    if (muted) return null;
    const AudioEngine = window.AudioContext || window.webkitAudioContext;
    if (!AudioEngine) return null;
    if (!context) {
      try {
        context = new AudioEngine();
      } catch {
        return null;
      }
      master = context.createGain();
      master.gain.value = .9;
      const compressor = context.createDynamicsCompressor();
      master.connect(compressor).connect(context.destination);
      output = master;
    }
    if (context.state === 'suspended') context.resume().catch(() => {});
    return context;
  }

  function setMuted(value) {
    muted = value;
    if (muted) stopAnswer();
    if (master) master.gain.setTargetAtTime(muted ? 0 : .9, context.currentTime, .02);
  }

  // 次方大挑戰的開場、答對與答錯音效。
  function voice(freq, at, duration, type, volume, slideTo, options = {}) {
    const time = context.currentTime + at;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(freq, time);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, time + duration);
    let source = oscillator;
    if (options.lowpass) {
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = options.lowpass;
      source = oscillator.connect(filter);
    }
    if (options.vibrato) {
      const [rate, amount] = options.vibrato;
      const modulation = context.createOscillator();
      const depth = context.createGain();
      modulation.frequency.value = rate;
      depth.gain.value = amount;
      modulation.connect(depth).connect(oscillator.frequency);
      modulation.start(time);
      modulation.stop(time + duration + .05);
    }
    envelope(gain.gain, time, duration, volume, options.attack ?? .02);
    source.connect(gain).connect(output);
    oscillator.start(time);
    oscillator.stop(time + duration + .05);
  }

  function envelope(parameter, time, duration, volume, attack) {
    parameter.setValueAtTime(.0001, time);
    parameter.exponentialRampToValueAtTime(volume, time + Math.min(attack, duration / 2));
    parameter.exponentialRampToValueAtTime(.0001, time + duration);
  }

  function noise(at, duration, volume, options = {}) {
    if (!noiseBuffer) {
      noiseBuffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
      const samples = noiseBuffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    const time = context.currentTime + at;
    const source = context.createBufferSource();
    source.buffer = noiseBuffer;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = options.type ?? 'bandpass';
    filter.frequency.setValueAtTime(options.freq ?? 1000, time);
    if (options.freqEnd) filter.frequency.exponentialRampToValueAtTime(options.freqEnd, time + duration);
    filter.Q.value = options.q ?? 1;
    const gain = context.createGain();
    envelope(gain.gain, time, duration, volume, options.attack ?? .005);
    source.connect(filter).connect(gain).connect(output);
    source.start(time, Math.random() * 1.5);
    source.stop(time + duration + .05);
  }

  function tone(freq, duration, at = 0, type = 'sine', volume = .16) {
    if (prepareAudio()) voice(freq, at, duration, type, volume, null, { attack: .01 });
  }

  function boom(at, volume) {
    voice(140, at, .9, 'sine', volume, 32);
    noise(at, .6, volume * .6, { type: 'lowpass', freq: 600, freqEnd: 80 });
  }

  function crash(at) {
    noise(at, 1.8, .2, { type: 'highpass', freq: 5000 });
    noise(at, .4, .18, { freq: 2500 });
  }

  function roll(at, duration) {
    const hits = Math.floor(duration / .045);
    for (let i = 0; i < hits; i++) noise(at + i * .045, .06, .04 + .16 * i / hits, { freq: 900, q: .8 });
  }

  function fanfare(at) {
    const notes = [[392, 0, .16], [523, .16, .16], [659, .32, .16],
      [784, .48, .3], [659, .8, .14], [784, .96, 1.1, .13]];
    // 疊兩個略有音高差的鋸齒波，做出銅管音色。
    for (const [freq, offset, duration, volume = .11] of notes) {
      voice(freq, at + offset, duration, 'sawtooth', volume, null, { lowpass: 2400, attack: .03 });
      voice(freq * 1.006, at + offset, duration, 'sawtooth', volume * .6, null, { lowpass: 1600, attack: .03 });
    }
    for (const freq of [523, 659, 784, 1047]) voice(freq, at + .96, 1.5, 'triangle', .07);
  }

  function sparkle(at, count) {
    for (let i = 0; i < count; i++) voice(1800 + Math.random() * 2600, at + Math.random() * 2.6, .18, 'sine', .05);
  }

  function cheer(at) {
    noise(at, 3, .09, { freq: 1100, q: .6, attack: .5 });
    noise(at + .1, 3, .06, { freq: 2300, q: .8, attack: .6 });
  }

  function playOn(bus, play) {
    output = bus;
    try { play(); } finally { output = master; }
  }

  function fade(bus) {
    if (!bus) return;
    bus.gain.setTargetAtTime(0, context.currentTime, .04);
    setTimeout(() => bus.disconnect(), 260);
  }

  function stopAnswer() {
    fade(answerBus);
    answerBus = null;
  }

  function answer(correct) {
    stopAnswer();
    if (!prepareAudio()) return;
    answerBus = context.createGain();
    answerBus.connect(master);
    playOn(answerBus, () => {
      if (correct) {
        roll(0, .45);
        boom(.45, .35);
        crash(.45);
        fanfare(.5);
        sparkle(.6, 22);
        cheer(.5);
        return;
      }
      boom(0, .7);
      noise(.12, .35, .3, { type: 'highpass', freq: 2800 });
      [2637, 3136, 2349, 2794].forEach((freq, i) => voice(freq, .14 + i * .05, .25, 'triangle', .06));
      [293.7, 277.2, 261.6, 246.9].forEach((freq, i) => {
        const last = i === 3;
        voice(freq, .8 + i * .42, last ? 1.4 : .38, 'sawtooth', .14, last ? freq * .94 : null,
          { lowpass: 1100, attack: .04, vibrato: last ? [6, 7] : null });
      });
      boom(2.9, .25);
    });
  }

  function shortFanfare(at, root = 392) {
    const scale = root / 392;
    const notes = [[392, 0, .12], [523, .12, .12], [659, .24, .12],
      [784, .36, .22], [659, .6, .12], [784, .74, .85, .13]];
    for (const [freq, offset, duration, volume = .11] of notes) {
      const f = freq * scale;
      voice(f, at + offset, duration, 'sawtooth', volume, null, { lowpass: 2400, attack: .02 });
      voice(f * 1.006, at + offset, duration, 'sawtooth', volume * .6, null, { lowpass: 1600, attack: .02 });
    }
    for (const freq of [523, 659, 784, 1047]) voice(freq * scale, at + .74, 1.1, 'triangle', .07);
  }

  function openingSound(theme) {
    if (!prepareAudio()) return;
    introBus = context.createGain();
    introBus.connect(master);
    playOn(introBus, () => {
      if (theme === 'number') {
        [262, 330, 392, 523, 659, 784, 1047].forEach((f, i) => {
          voice(f, .06 + i * .12, .16, 'triangle', .13, f * 1.04, { attack: .01 });
        });
        roll(.95, .85);
        boom(1.8, .52);
        crash(1.8);
        shortFanfare(1.86, 392);
        sparkle(1.95, 16);
      } else if (theme === 'algebra') {
        [0, .24, .48, .72].forEach((t, i) => {
          noise(t, .045, .14, { freq: 2400 + i * 350, q: 3 });
          voice(320 + i * 70, t, .18, 'triangle', .1, 460 + i * 95, { attack: .01 });
        });
        voice(587, 1.05, .28, 'sine', .16, 880, { attack: .01 });
        roll(1.15, .65);
        boom(1.8, .48);
        crash(1.8);
        shortFanfare(1.86, 440);
        sparkle(1.95, 14);
      } else if (theme === 'graph') {
        [0, .42, .84].forEach((t, i) => {
          voice(980 + i * 240, t, .28, 'sine', .11, 1480 + i * 260, { attack: .008 });
        });
        voice(220, .1, 1.45, 'sawtooth', .06, 660, { lowpass: 1400, attack: .15 });
        roll(1.15, .65);
        boom(1.8, .45);
        crash(1.8);
        shortFanfare(1.86, 440);
        sparkle(1.95, 14);
      } else if (theme === 'stats') {
        [330, 392, 440, 523, 587, 659, 784].forEach((f, i) => {
          voice(f, .08 + i * .14, .18, 'sine', .14, null, { attack: .01 });
          noise(.08 + i * .14, .03, .05, { freq: 1800, q: 1.5 });
        });
        roll(1.15, .65);
        boom(1.8, .45);
        crash(1.8);
        [523, 659, 784, 988, 1047].forEach((f, i) => voice(f, 1.84 + i * .03, 1.15, 'triangle', .09));
        shortFanfare(1.92, 392);
        sparkle(2.0, 14);
      } else if (theme === 'geometry') {
        noise(.05, .65, .1, { freq: 1400, freqEnd: 3200, q: 1.8, attack: .15 });
        [523, 659, 784, 1047, 1318].forEach((f, i) => {
          voice(f, .18 + i * .16, .42, 'sine', .1, null, { attack: .01 });
        });
        roll(1.15, .65);
        boom(1.8, .45);
        crash(1.8);
        shortFanfare(1.86, 440);
        sparkle(1.95, 16);
      } else if (theme === 'circle') {
        noise(.05, .9, .11, { freq: 700, freqEnd: 2400, q: 2, attack: .25 });
        [440, 659, 880, 1175, 1318].forEach((f, i) => {
          voice(f, .14 + i * .22, .65, 'sine', .1, null, { attack: .015 });
        });
        roll(1.2, .6);
        boom(1.8, .42);
        crash(1.8);
        [440, 554, 659, 880].forEach(f => voice(f, 1.86, 1.3, 'triangle', .08));
        shortFanfare(1.9, 440);
        sparkle(2.0, 16);
      } else {
        [196, 247, 294, 392, 523].forEach((f, i) => {
          voice(f, .08 + i * .19, .18, 'triangle', .15, f * .96, { attack: .006 });
          noise(.08 + i * .19, .05, .12, { freq: 650 + i * 180, q: 1.2 });
        });
        roll(1.15, .65);
        boom(1.8, .55);
        crash(1.8);
        shortFanfare(1.86, 392);
        sparkle(1.95, 14);
      }
      cheer(1.85);
    });
  }

  const OPENING_THEMES = {
    number: {
      sparkHues: [42, 195, 48, 175],
      build(scene) {
        const labels = ['2¹', '2²', '2³', '√2', 'a₁', 'a₂', 'aₙ', '10ⁿ'];
        const wrap = document.createElement('div');
        wrap.className = 'opening-number-wrap';
        labels.forEach((text, i) => {
          const step = document.createElement('span');
          step.className = 'opening-number-step';
          step.textContent = text;
          step.style.setProperty('--i', i);
          wrap.append(step);
        });
        const scope = document.createElement('div');
        scope.className = 'opening-number-scope';
        scene.append(wrap, scope);
      }
    },
    algebra: {
      sparkHues: [262, 198, 285, 45],
      build(scene) {
        scene.insertAdjacentHTML('beforeend', `
          <svg class="opening-svg opening-algebra" viewBox="0 0 400 240" aria-hidden="true">
            <line class="alg-pillar" x1="200" y1="204" x2="200" y2="122"/>
            <polygon class="alg-base" points="160,206 240,206 226,192 174,192"/>
            <g class="alg-beam">
              <line x1="78" y1="122" x2="322" y2="122"/>
              <circle cx="78" cy="122" r="8"/>
              <circle cx="322" cy="122" r="8"/>
            </g>
            <text class="alg-eq" x="200" y="106">=</text>
            <path class="alg-cross" d="M168 78 L232 142 M232 78 L168 142"/>
          </svg>`);
        const terms = [
          { t: '+x', side: -1, y: -12, d: 0 },
          { t: '−3', side: 1, y: -10, d: .12 },
          { t: '2y', side: -1, y: 12, d: .24 },
          { t: 'x²', side: 1, y: 14, d: .36 },
          { t: '(a+b)²', side: -1, y: 0, d: .48 },
          { t: '= 0', side: 1, y: 0, d: .6 }
        ];
        terms.forEach((item, i) => {
          const chip = document.createElement('span');
          chip.className = 'opening-alg-chip';
          chip.textContent = item.t;
          chip.style.setProperty('--side', item.side);
          chip.style.setProperty('--cy', `${item.y}vmin`);
          chip.style.setProperty('--delay', `${item.d}s`);
          chip.style.setProperty('--i', i);
          scene.append(chip);
        });
      }
    },
    graph: {
      sparkHues: [188, 155, 200, 140],
      build(scene) {
        scene.insertAdjacentHTML('beforeend', `
          <svg class="opening-svg opening-graph" viewBox="0 0 400 260" aria-hidden="true">
            <g class="graph-grid">
              <path d="M40 30V230 M80 30V230 M120 30V230 M160 30V230 M240 30V230 M280 30V230 M320 30V230 M360 30V230"/>
              <path d="M40 50H360 M40 90H360 M40 170H360 M40 210H360"/>
            </g>
            <line class="graph-axis axis-x" x1="25" y1="130" x2="375" y2="130" pathLength="100"/>
            <line class="graph-axis axis-y" x1="200" y1="245" x2="200" y2="15" pathLength="100"/>
            <path class="graph-curve c1" d="M68 214 Q200 18 332 214" pathLength="100"/>
            <path class="graph-curve c2" d="M55 198 L345 62" pathLength="100"/>
            <g class="graph-dots">
              <circle cx="115" cy="148" r="5" style="--d:.35s"/>
              <circle cx="200" cy="116" r="5" style="--d:.55s"/>
              <circle cx="285" cy="90" r="5" style="--d:.75s"/>
              <circle cx="252" cy="130" r="5" style="--d:.95s"/>
            </g>
          </svg>`);
      }
    },
    stats: {
      sparkHues: [152, 28, 175, 45],
      build(scene) {
        const heights = [48, 86, 128, 156, 118, 142, 92];
        const bars = heights.map((h, i) => {
          const x = 58 + i * 44;
          const y = 212 - h;
          return `<rect class="stats-bar" x="${x}" y="${y}" width="26" height="${h}" rx="5" style="--i:${i};transform-origin:${x + 13}px 212px"/>`;
        }).join('');
        scene.insertAdjacentHTML('beforeend', `
          <svg class="opening-svg opening-stats" viewBox="0 0 400 250" aria-hidden="true">
            <line class="stats-base" x1="40" y1="212" x2="360" y2="212"/>
            ${bars}
            <polyline class="stats-line" points="71,164 115,126 159,84 203,56 247,94 291,70 335,120" pathLength="100"/>
            <g class="stats-box">
              <line x1="115" y1="44" x2="290" y2="44"/>
              <rect x="155" y="32" width="96" height="24" rx="4"/>
              <line class="stats-med" x1="208" y1="30" x2="208" y2="58"/>
            </g>
          </svg>`);
      }
    },
    geometry: {
      sparkHues: [208, 46, 190, 52],
      build(scene) {
        scene.insertAdjacentHTML('beforeend', `
          <svg class="opening-svg opening-geometry" viewBox="0 0 400 250" aria-hidden="true">
            <polygon class="geo-tri-main" points="105,196 295,196 218,52" pathLength="100"/>
            <polygon class="geo-tri-ghost" points="105,196 295,196 218,52"/>
            <polygon class="geo-para" points="86,162 248,162 308,82 146,82" pathLength="100"/>
            <path class="geo-arc" d="M133 196 A28 28 0 0 0 120 172" pathLength="100"/>
            <path class="geo-right" d="M218 196 V180 H234"/>
            <line class="geo-alt" x1="218" y1="52" x2="218" y2="196" pathLength="100"/>
          </svg>`);
      }
    },
    circle: {
      sparkHues: [322, 48, 280, 195],
      build(scene) {
        scene.insertAdjacentHTML('beforeend', `
          <svg class="opening-svg opening-circle" viewBox="0 0 400 250" aria-hidden="true">
            <circle class="cir-ring r1" cx="200" cy="125" r="88" pathLength="100"/>
            <circle class="cir-ring r2" cx="200" cy="125" r="56" pathLength="100"/>
            <circle class="cir-ring r3" cx="200" cy="125" r="26" pathLength="100"/>
            <line class="cir-tan" x1="65" y1="37" x2="335" y2="37" pathLength="100"/>
            <g class="cir-lines">
              <line x1="200" y1="125" x2="200" y2="37"/>
              <line x1="118" y1="184" x2="278" y2="68"/>
              <line x1="124" y1="68" x2="276" y2="182"/>
            </g>
            <path class="cir-perp" d="M200 49 H212 V37"/>
            <circle class="cir-core" cx="200" cy="125" r="7"/>
          </svg>`);
      }
    },
    solid: {
      sparkHues: [24, 198, 42, 165],
      build(scene) {
        scene.insertAdjacentHTML('beforeend', `
          <div class="opening-solid-stage">
            <div class="opening-cube">
              <i class="cube-face f-front"></i>
              <i class="cube-face f-back"></i>
              <i class="cube-face f-left"></i>
              <i class="cube-face f-right"></i>
              <i class="cube-face f-top"></i>
              <i class="cube-face f-bottom"></i>
            </div>
          </div>`);
      }
    }
  };

  function firework(scene, index, sparkHues) {
    const x = [20, 78, 34, 72][index % 4];
    const y = [32, 22, 18, 36][index % 4];
    const hue = sparkHues[index % sparkHues.length];
    for (let i = 0; i < 24; i++) {
      const spark = document.createElement('i');
      spark.className = 'game-opening-spark';
      spark.style.setProperty('--burst-x', `${x}%`);
      spark.style.setProperty('--burst-y', `${y}%`);
      spark.style.setProperty('--burst-hue', hue);
      const angle = i / 24 * 2 * Math.PI;
      const radius = 7 + Math.random() * 14;
      spark.style.setProperty('--spark-x', `${Math.cos(angle) * radius}vmin`);
      spark.style.setProperty('--spark-y', `${Math.sin(angle) * radius}vmin`);
      spark.addEventListener('animationend', () => spark.remove(), { once: true });
      scene.append(spark);
    }
    if (!introBus) return;
    playOn(introBus, () => {
      noise(0, .22, .28, { type: 'lowpass', freq: 2500, freqEnd: 200 });
      voice(220, 0, .18, 'sine', .2, 60);
      for (let i = 0; i < 5; i++) noise(.12 + Math.random() * .4, .04, .055, { type: 'highpass', freq: 4000 });
    });
  }

  function opening(title, menuStart, theme = 'number') {
    const resolvedTheme = Object.hasOwn(OPENING_THEMES, theme) ? theme : 'number';
    const spec = OPENING_THEMES[resolvedTheme];
    const dialog = document.createElement('dialog');
    dialog.className = 'game-opening';
    dialog.dataset.theme = resolvedTheme;
    dialog.setAttribute('aria-label', title);
    dialog.innerHTML = `
      <div class="game-opening-scene" aria-hidden="true">
        <div class="game-opening-rays"></div><div class="game-opening-wave"></div>
      </div>
      <button type="button" class="game-opening-start" autofocus>▶ 開始</button>
      <p class="game-opening-label"></p>
      <h1 class="game-opening-heading" hidden><span></span><span></span></h1>
      <button type="button" class="game-opening-skip" hidden>跳過 ▸</button>`;
    const scene = dialog.querySelector('.game-opening-scene');
    const start = dialog.querySelector('.game-opening-start');
    const label = dialog.querySelector('.game-opening-label');
    const heading = dialog.querySelector('.game-opening-heading');
    const skip = dialog.querySelector('.game-opening-skip');
    const middle = Math.ceil(title.length / 2);
    label.textContent = title;
    heading.setAttribute('aria-label', title);
    heading.firstElementChild.textContent = title.slice(0, middle);
    heading.lastElementChild.textContent = title.slice(middle);
    const timers = [];

    dialog.addEventListener('close', () => {
      timers.forEach(clearTimeout);
      fade(introBus);
      introBus = null;
      dialog.remove();
      menuStart.focus({ preventScroll: true });
    }, { once: true });
    dialog.addEventListener('keydown', (event) => event.stopPropagation());
    skip.addEventListener('click', () => dialog.close());
    start.addEventListener('click', () => {
      const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
      start.hidden = label.hidden = true;
      heading.hidden = skip.hidden = false;
      dialog.classList.add('is-playing');
      skip.focus();
      if (!reducedMotion) {
        spec.build(scene);
        openingSound(resolvedTheme);
        [2050, 2500, 2950, 3400].forEach((at, index) => {
          timers.push(setTimeout(() => firework(scene, index, spec.sparkHues), at));
        });
      }
      timers.push(setTimeout(() => dialog.close(), reducedMotion ? 700 : 4500));
    }, { once: true });
    document.body.append(dialog);
    dialog.showModal();
  }

  function elapsed(limitSeconds, deadlineMs) {
    if (!(limitSeconds > 0 && deadlineMs > 0)) return null;
    return Math.max(0, limitSeconds - Math.max(0, (deadlineMs - performance.now()) / 1000));
  }

  function showElapsed(anchor, seconds) {
    if (!anchor) return;
    let badge = anchor.nextElementSibling;
    if (!badge || !badge.classList.contains('game-elapsed')) {
      badge = document.createElement('div');
      badge.className = 'game-elapsed';
      badge.setAttribute('role', 'status');
      anchor.insertAdjacentElement('afterend', badge);
    }
    if (seconds == null || !Number.isFinite(seconds)) {
      badge.hidden = true;
      badge.textContent = '';
      return;
    }
    badge.hidden = false;
    badge.textContent = `⏱ 只用了 ${Math.max(0, seconds).toFixed(1)} 秒！`;
  }

  // 使用遊戲提供的剩餘時間，畫面與判定共用同一個計時來源。
  function countdown(host, warningSeconds = 3) {
    host.innerHTML = `
      <span class="game-countdown" role="timer" aria-label="剩餘時間（秒）">
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle class="game-countdown-track" cx="50" cy="50" r="44" fill="none" stroke-width="8"></circle>
          <circle class="game-countdown-ring" cx="50" cy="50" r="44" fill="none" stroke-width="8"
            stroke-linecap="round" pathLength="100" stroke-dasharray="100"></circle>
        </svg>
        <span class="game-countdown-number"></span>
      </span>`;
    const widget = host.firstElementChild;
    const ring = widget.querySelector('.game-countdown-ring');
    const number = widget.querySelector('.game-countdown-number');
    return (remainingMs, totalMs) => {
      const ratio = Math.min(1, Math.max(0, remainingMs / totalMs));
      const seconds = Math.ceil(remainingMs / 1000);
      ring.setAttribute('stroke-dashoffset', 100 * (1 - ratio));
      if (number.textContent !== String(seconds)) {
        number.textContent = seconds;
        widget.classList.toggle('is-urgent', seconds <= warningSeconds);
      }
      return seconds;
    };
  }

  function addSoundToggle(header, storageKey) {
    const button = document.createElement('button');
    button.className = 'quiet';
    button.type = 'button';
    button.title = '音效開關';
    button.setAttribute('aria-label', '音效');
    try { setMuted(localStorage.getItem(storageKey) === '1'); } catch { /* 保留預設音效。 */ }
    function update() {
      button.setAttribute('aria-pressed', String(!muted));
      button.textContent = muted ? '🔇' : '🔊';
    }
    button.addEventListener('click', () => {
      setMuted(!muted);
      update();
      if (!muted) prepareAudio();
      try { localStorage.setItem(storageKey, muted ? '1' : '0'); } catch { /* 本次設定仍可用。 */ }
    });
    update();
    header.classList.add('game-effects-header');
    header.append(button);
  }

  return { opening, countdown, elapsed, showElapsed, prepareAudio, setMuted, tone, answer, stopAnswer, addSoundToggle };
})();
