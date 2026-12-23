const gameEffects = (() => {
  const LEVEL = .9;
  let context;
  let master;
  let level;
  let output;
  let noiseBuffer;
  let muted = false;
  let introBus;
  let answerBus;

  /* 訊號走向：各音效 → master →（直接聲＋殘響）→ 壓縮器 → level（靜音開關）→ 喇叭 */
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
      const compressor = context.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.ratio.value = 6;
      compressor.attack.value = .004;
      level = context.createGain();
      level.gain.value = LEVEL;
      master.connect(compressor);
      const reverb = context.createConvolver();
      reverb.buffer = roomImpulse(1.7);
      const wetFilter = context.createBiquadFilter();
      wetFilter.type = 'highpass';
      wetFilter.frequency.value = 260;   // 低音不進殘響，教室喇叭才不會糊
      const wet = context.createGain();
      wet.gain.value = .3;
      master.connect(wetFilter).connect(reverb).connect(wet).connect(compressor);
      compressor.connect(level).connect(context.destination);
      output = master;
    }
    if (context.state === 'suspended') context.resume().catch(() => {});
    return context;
  }

  // 用會漸漸變暗的雜訊做出小廳堂的殘響，不必載入音檔
  function roomImpulse(seconds) {
    const length = Math.floor(context.sampleRate * seconds);
    const buffer = context.createBuffer(2, length, context.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const samples = buffer.getChannelData(channel);
      let last = 0;
      for (let i = 0; i < length; i++) {
        const progress = i / length;
        const smooth = .35 + .55 * progress;
        last = last * smooth + (Math.random() * 2 - 1) * (1 - smooth);
        samples[i] = last * (1 - progress) ** 3.2;
      }
    }
    return buffer;
  }

  function setMuted(value) {
    muted = value;
    if (muted) stopAnswer();
    if (level) level.gain.setTargetAtTime(muted ? 0 : LEVEL, context.currentTime, .02);
  }

  function envelope(parameter, time, duration, volume, attack) {
    parameter.setValueAtTime(.0001, time);
    parameter.exponentialRampToValueAtTime(volume, time + Math.min(attack, duration / 2));
    parameter.exponentialRampToValueAtTime(.0001, time + duration);
  }

  // pan：−1 左～1 右；不支援的瀏覽器就放中間
  function send(node, pan) {
    if (pan && context.createStereoPanner) {
      const panner = context.createStereoPanner();
      panner.pan.value = pan;
      node.connect(panner).connect(output);
    } else {
      node.connect(output);
    }
  }

  function voice(freq, at, duration, volume, options = {}) {
    const time = context.currentTime + at;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = options.type ?? 'sine';
    oscillator.frequency.setValueAtTime(freq, time);
    if (options.slideTo) oscillator.frequency.exponentialRampToValueAtTime(options.slideTo, time + (options.slideTime ?? duration));
    let source = oscillator;
    if (options.lowpass) {
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(options.lowpass, time);
      if (options.lowpassEnd) filter.frequency.exponentialRampToValueAtTime(options.lowpassEnd, time + duration);
      source = oscillator.connect(filter);
    }
    envelope(gain.gain, time, duration, volume, options.attack ?? .004);
    source.connect(gain);
    send(gain, options.pan);
    oscillator.start(time);
    oscillator.stop(time + duration + .05);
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
    source.connect(filter).connect(gain);
    send(gain, options.pan);
    source.start(time, Math.random() * 1.5);
    source.stop(time + duration + .05);
  }

  /* ── 三種樂器 ── */
  // 木琴：基音加上很快消失的高泛音，敲擊感清楚但不刺耳
  function mallet(freq, at, duration, volume, pan) {
    voice(freq, at, duration, volume, { pan });
    voice(freq * 4, at, duration * .3, volume * .2, { pan, attack: .002 });
    voice(freq * 9.2, at, .035, volume * .06, { pan, attack: .001 });
  }

  // 鐘琴：泛音略偏離整數倍，餘音較長
  function bell(freq, at, duration, volume, pan) {
    voice(freq, at, duration, volume, { pan });
    voice(freq * 2.002, at, duration * .6, volume * .3, { pan });
    voice(freq * 3.01, at, duration * .3, volume * .12, { pan });
    voice(freq * 5.4, at, duration * .12, volume * .07, { pan, attack: .002 });
  }

  // 和弦墊底：左右兩側略差音高，慢慢亮起再淡出
  function pad(freqs, at, duration, volume, attack = .12) {
    for (const freq of freqs) {
      voice(freq * .9985, at, duration, volume, { type: 'triangle', lowpass: 1500, lowpassEnd: 500, attack, pan: -.45 });
      voice(freq * 1.0015, at, duration, volume, { type: 'triangle', lowpass: 1500, lowpassEnd: 500, attack, pan: .45 });
    }
  }

  function thump(at, volume) {
    voice(105, at, .55, volume, { slideTo: 46, slideTime: .16, attack: .006 });
  }

  function shimmer(at, span, count, volume = .018) {
    const notes = [1568, 1760, 2093, 2349, 2637, 3136];
    for (let i = 0; i < count; i++) {
      bell(notes[Math.floor(Math.random() * notes.length)], at + span * (i + Math.random() * .7) / count,
        .5, volume * (1 - .5 * i / count), Math.random() * 1.4 - .7);
    }
  }

  function air(at, duration, volume) {
    noise(at, duration, volume, { freq: 500, freqEnd: 4200, q: .7, attack: duration * .85 });
  }

  /* ── 操作音 ── */
  // 各遊戲給的音高一律靠到同一組五聲音階，連續點按也不會互相打架
  function inKey(freq) {
    const scale = [0, 2, 4, 7, 9, 12];
    const steps = 12 * Math.log2(freq / 261.63);
    const octave = Math.floor(steps / 12);
    const inside = steps - octave * 12;
    const nearest = scale.reduce((a, b) => (Math.abs(b - inside) < Math.abs(a - inside) ? b : a));
    return 261.63 * 2 ** (octave + nearest / 12);
  }

  function tone(freq, duration, at = 0, type = 'sine', volume = .16) {
    if (prepareAudio()) mallet(inKey(freq), at, Math.max(.2, duration * 2.4), volume * 1.25);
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

  /* ── 答對、答錯 ── */
  function answer(correct) {
    stopAnswer();
    if (!prepareAudio()) return;
    answerBus = context.createGain();
    answerBus.connect(master);
    playOn(answerBus, () => {
      if (correct) {
        // 木琴往上跑四個音，落在明亮的 C 大調和弦
        [392, 523.25, 659.25, 783.99].forEach((freq, i) => mallet(freq, i * .085, .5, .2, -.3 + i * .2));
        thump(.34, .3);
        pad([130.81, 261.63, 392, 587.33], .34, 2.1, .05);
        [[1046.5, .22, 0], [1318.5, .11, .35], [1568, .08, -.35]].forEach(([freq, volume, pan], i) =>
          bell(freq, .34 + i * .03, 1.7, volume, pan));
        shimmer(.55, .8, 7);
        return;
      }
      // 三個往下的低音木琴，配小調和弦；聽得出答錯，但不嘲笑人
      [[440, 0], [349.23, .17], [293.66, .34]].forEach(([freq, at], i) =>
        mallet(freq, at, i === 2 ? 1.1 : .5, .24, .2 - i * .2));
      thump(.34, .26);
      pad([146.83, 220, 293.66, 349.23], .34, 1.5, .045, .08);
    });
  }

  /* ── 開場 ── */
  // 每種主題各有一段 1.8 秒內的動機 [頻率, 時間]，再接共同的和弦綻放
  const MOTIFS = {
    number: { play: mallet, notes: [[261.63, .06], [329.63, .2], [392, .34], [523.25, .48], [659.25, .62], [783.99, .76], [1046.5, .9]] },
    algebra: { play: mallet, notes: [[392, .05], [587.33, .3], [392, .55], [659.25, .8], [523.25, 1.05], [783.99, 1.3]] },
    graph: { play: bell, notes: [[523.25, .05], [783.99, .4], [1046.5, .75], [1318.5, 1.1]] },
    stats: { play: mallet, notes: [[329.63, .08], [392, .22], [440, .36], [523.25, .5], [587.33, .64], [659.25, .78], [783.99, .92]] },
    geometry: { play: bell, notes: [[523.25, .18], [659.25, .36], [783.99, .54], [1046.5, .72], [1318.5, .9]] },
    circle: { play: bell, notes: [[440, .14], [659.25, .38], [880, .62], [1046.5, .86], [1318.5, 1.1]] },
    solid: { play: mallet, notes: [[196, .08], [261.63, .28], [293.66, .48], [392, .68], [523.25, .88]] }
  };

  function openingSound(theme) {
    stopOpening();
    if (!prepareAudio()) return;
    introBus = context.createGain();
    introBus.connect(master);
    playOn(introBus, () => {
      const motif = MOTIFS[theme] ?? MOTIFS.number;
      motif.notes.forEach(([freq, at], i) => motif.play(freq, at, .7, .13, i % 2 ? .35 : -.35));
      pad([130.81, 196], .1, 1.9, .035, 1.2);
      air(.7, 1.12, .06);
      thump(1.8, .5);
      noise(1.8, 1.4, .035, { type: 'highpass', freq: 6000 });
      pad([130.81, 261.63, 329.63, 392, 587.33], 1.8, 2.6, .055, .05);
      [523.25, 783.99, 1046.5, 1318.5].forEach((freq, i) => bell(freq, 1.82 + i * .07, 1.9, .12, -.4 + i * .27));
      shimmer(2.15, 1.6, 10);
    });
  }

  function stopOpening() {
    fade(introBus);
    introBus = null;
  }

  // 次方大挑戰答對時的煙火：一聲悶悶的「啵」加幾顆亮音，跟著答題音效一起停
  function burst() {
    if (!answerBus || muted) return;
    playOn(answerBus, () => {
      const pan = Math.random() * 1.2 - .6;
      voice(210, 0, .22, .13, { slideTo: 75, pan });
      noise(0, .3, .06, { type: 'lowpass', freq: 1800, freqEnd: 250, pan });
      shimmer(.08, .4, 3, .016);
    });
  }

  /* ── 開場畫面 ──
     圖形都照正確的數學關係畫：交點、重心、切點、直徑所對的圓周角都算過座標。 */
  const drawn = (tag, attributes, at = 0, kind = '') =>
    `<${tag} class="d ${kind}" pathLength="1" style="--t:${at}s" ${attributes}/>`;
  const dotAt = (x, y, at, r = 6) => `<circle class="p dot" cx="${x}" cy="${y}" r="${r}" style="--t:${at}s"/>`;
  const textAt = (x, y, at, text) => `<text class="p" x="${x}" y="${y}" style="--t:${at}s">${text}</text>`;
  const svgMotif = (content) => `<svg viewBox="0 0 640 360">${content}</svg>`;

  const OPENING_MOTIFS = {
    // 數線上 1 → 2 → 4 → 8，每次加倍
    number() {
      const x = value => 60 + value * 62;
      let s = drawn('path', 'd="M30 220H610"', 0);
      for (let i = 0; i <= 8; i++) s += drawn('path', `d="M${x(i)} 212V228"`, .05 + i * .05, 'thin');
      [1, 2, 4].forEach((from, i) => {
        const r = (x(from * 2) - x(from)) / 2;
        s += drawn('path', `d="M${x(from)} 214A${r} ${r} 0 0 1 ${x(from * 2)} 214"`, .3 + i * .28, 'main');
      });
      ['2⁰', '2¹', '2²', '2³'].forEach((text, i) => {
        s += dotAt(x(2 ** i), 220, .25 + i * .28) + textAt(x(2 ** i), 262, .3 + i * .28, text);
      });
      return svgMotif(s);
    },
    // 天平從傾斜到平衡：x + 3 ＝ 7
    algebra() {
      const pan = (cx, text) => `<path class="line thin" d="M${cx} 90L${cx - 62} 200M${cx} 90L${cx + 62} 200"/>
        <path class="line main" d="M${cx - 76} 200H${cx + 76}"/>
        <rect class="tint" x="${cx - 48}" y="148" width="96" height="50" rx="8"/><text x="${cx}" y="181">${text}</text>`;
      return svgMotif(`${drawn('path', 'd="M320 90V310"', 0)}${drawn('path', 'd="M250 310H390"', .2)}
        <path class="line beam" d="M140 90H500"/><g class="pan-l">${pan(140, 'x + 3')}</g><g class="pan-r">${pan(500, '7')}</g>
        ${dotAt(320, 90, .2, 8)}${textAt(320, 60, 1, '=')}`);
    },
    // y = ½x² − 1 與 y = ½x + 2，交於 (−2, 1)、(3, 3.5)；一格 40
    graph() {
      let s = '';
      for (let i = -6; i <= 6; i++) if (i) s += drawn('path', `d="M${320 + i * 40} 30V310"`, Math.abs(i) * .03, 'thin');
      for (let i = -2; i <= 5; i++) if (i) s += drawn('path', `d="M80 ${230 - i * 40}H560"`, Math.abs(i) * .03, 'thin');
      return svgMotif(`<g opacity=".45">${s}</g>${drawn('path', 'd="M60 230H580"', .1)}${drawn('path', 'd="M320 330V15"', .1)}
        ${drawn('path', 'd="M192 65.2Q320 474.8 448 65.2"', .35, 'main')}${drawn('path', 'd="M120 250L520 50"', .6)}
        ${dotAt(240, 190, 1.05, 7)}${dotAt(440, 90, 1.15, 7)}`);
    },
    // 對稱的長條、折線與同一組資料的盒狀圖
    stats() {
      const heights = [20, 48, 90, 138, 160, 138, 90, 48, 20];
      const x = i => 120 + i * 50;
      const bars = heights.map((h, i) => `<rect class="tint bar" x="${x(i) - 18}" y="${310 - h}" width="36" height="${h}" style="--t:${i * .06}s"/>`).join('');
      return svgMotif(`${bars}${drawn('path', 'd="M70 310H570"', 0)}
        ${drawn('polyline', `points="${heights.map((h, i) => `${x(i)},${310 - h}`).join(' ')}"`, .45, 'hi')}
        ${drawn('path', 'd="M120 80H270M370 80H520M120 66V94M520 66V94"', .7)}
        ${drawn('rect', 'x="270" y="56" width="100" height="48"', .8, 'main')}${drawn('path', 'd="M320 56V104"', 1, 'hi')}`);
    },
    // 三角形的三條中線交於重心
    geometry() {
      return svgMotif(`${drawn('path', 'd="M320 40L150 310L490 310Z"', 0, 'main')}
        ${drawn('path', 'd="M320 40V310"', .5, 'thin')}${drawn('path', 'd="M150 310L405 175"', .6, 'thin')}${drawn('path', 'd="M490 310L235 175"', .7, 'thin')}
        ${dotAt(320, 220, 1.1, 8)}${textAt(320, 26, .5, 'A')}${textAt(130, 322, .6, 'B')}${textAt(510, 322, .7, 'C')}`);
    },
    // 直徑所對的圓周角是直角；切線垂直過切點的半徑
    circle() {
      return svgMotif(`${drawn('circle', 'cx="320" cy="180" r="130"', 0, 'main')}
        ${drawn('path', 'd="M190 180H450"', .4, 'thin')}${drawn('path', 'd="M190 180L275.5 57.8L450 180"', .55)}
        ${drawn('path', 'd="M320 180L426.5 254.6"', .7, 'thin')}${drawn('path', 'd="M506.8 139.9L346.2 369.3"', .85, 'hi')}
        ${drawn('path', 'd="M264 74.2L280.4 85.7L291.9 69.3"', 1, 'thin')}${drawn('path', 'd="M410.1 243.1L421.6 226.7L438 238.2"', 1.05, 'thin')}
        ${dotAt(320, 180, .4)}${dotAt(426.5, 254.6, 1.05)}`);
    },
    solid: () => `<div class="opening-cube">${'<i></i>'.repeat(6)}</div>`
  };

  // 緩緩上升的微塵；標題出現時往外輕輕推開
  function dust(canvas, rgb) {
    const pen = canvas.getContext('2d');
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const motes = Array.from({ length: 80 }, () => ({
      x: Math.random(), y: Math.random(), z: .25 + Math.random() * .75, vx: 0, vy: 0, phase: Math.random() * 6.3
    }));
    let frame;
    let last = performance.now();
    function draw(now) {
      const step = Math.min(now - last, 50) / 1000;
      last = now;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
      }
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      pen.clearRect(0, 0, width, height);
      for (const mote of motes) {
        mote.x += mote.vx * step;
        mote.y += (mote.vy - .018 * mote.z) * step;
        mote.vx *= 1 - 1.6 * step;
        mote.vy *= 1 - 1.6 * step;
        if (mote.y < -.02) { mote.y = 1.02; mote.x = Math.random(); }
        pen.globalAlpha = mote.z * (.35 + .25 * Math.sin(now / 900 + mote.phase));
        pen.fillStyle = mote.z > .85 ? '#fff' : `rgb(${rgb})`;
        pen.beginPath();
        pen.arc(mote.x * width, mote.y * height, mote.z * 2, 0, 7);
        pen.fill();
      }
      frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
    return {
      push() {
        for (const mote of motes) {
          const angle = Math.atan2(mote.y - .5, mote.x - .5);
          mote.vx = Math.cos(angle) * .34 * mote.z;
          mote.vy = Math.sin(angle) * .34 * mote.z;
        }
      },
      stop() { cancelAnimationFrame(frame); }
    };
  }

  // 標題拆成兩半（窄螢幕從中間換行）、再拆成單字，逐字浮現
  function fillHeading(heading, title) {
    const middle = Math.ceil(title.length / 2);
    heading.setAttribute('aria-label', title);
    heading.replaceChildren(...[title.slice(0, middle), title.slice(middle)].map((half, part) => {
      const span = document.createElement('span');
      span.setAttribute('aria-hidden', 'true');
      [...half].forEach((letter, i) => {
        const cell = document.createElement('b');
        cell.textContent = letter;
        cell.style.setProperty('--i', i + part * middle);
        span.append(cell);
      });
      return span;
    }));
  }

  function opening(title, menuStart, theme = 'number') {
    const resolvedTheme = Object.hasOwn(OPENING_MOTIFS, theme) ? theme : 'number';
    // 課本範圍取開始畫面上那一行，只留到章
    const unit = [...document.querySelectorAll('main, [class*="unit"], [class*="scope"]')]
      .map(node => node.textContent.match(/第\d冊・第\d章\s*[^・\n]+/)?.[0].trim()).find(Boolean) ?? '';
    const dialog = document.createElement('dialog');
    dialog.className = 'game-opening';
    dialog.dataset.theme = resolvedTheme;
    dialog.setAttribute('aria-label', title);
    dialog.innerHTML = `
      <div class="game-opening-scene" aria-hidden="true">
        <div class="game-opening-floor"></div><div class="game-opening-horizon"></div>
        <canvas></canvas><div class="opening-motif"></div><div class="game-opening-flare"></div>
      </div>
      <p class="game-opening-label"></p>
      <h1 class="game-opening-heading" hidden></h1>
      <div class="game-opening-rule" hidden></div>
      <p class="game-opening-unit"></p>
      <button type="button" class="game-opening-start" autofocus>▶ 開始</button>
      <button type="button" class="game-opening-skip" hidden>跳過 ▸</button>`;
    const find = name => dialog.querySelector(`.game-opening-${name}`);
    const start = find('start');
    const label = find('label');
    const heading = find('heading');
    const skip = find('skip');
    label.textContent = title;
    find('unit').textContent = unit;
    fillHeading(heading, title);
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timers = [];
    let motes;

    function leave() {
      dialog.classList.add('is-leaving');
      timers.push(setTimeout(() => dialog.close(), 400));
    }
    dialog.addEventListener('close', () => {
      timers.forEach(clearTimeout);
      motes?.stop();
      stopOpening();
      dialog.remove();
      menuStart.focus({ preventScroll: true });
    }, { once: true });
    dialog.addEventListener('keydown', (event) => event.stopPropagation());
    skip.addEventListener('click', () => {
      stopOpening();
      leave();
    }, { once: true });
    start.addEventListener('click', () => {
      start.hidden = label.hidden = true;
      heading.hidden = find('rule').hidden = skip.hidden = false;
      dialog.classList.add('is-playing');
      skip.focus();
      if (!reducedMotion) {
        dialog.querySelector('.opening-motif').innerHTML = OPENING_MOTIFS[resolvedTheme]();
        openingSound(resolvedTheme);
        timers.push(setTimeout(() => motes?.push(), 1750));
      }
      timers.push(setTimeout(leave, reducedMotion ? 900 : 4300));
    }, { once: true });
    document.body.append(dialog);
    dialog.showModal();
    if (!reducedMotion) {
      motes = dust(dialog.querySelector('canvas'), getComputedStyle(document.documentElement).getPropertyValue('--book-rgb') || '56, 189, 248');
    }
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

  return { opening, countdown, elapsed, showElapsed, prepareAudio, setMuted, tone, answer, stopAnswer,
    fillHeading, openingSound, stopOpening, burst, addSoundToggle };
})();
