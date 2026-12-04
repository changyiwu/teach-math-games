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

  function openingSound() {
    if (!prepareAudio()) return;
    introBus = context.createGain();
    introBus.connect(master);
    playOn(introBus, () => {
      for (const at of [.1, .7, 1.3]) noise(at, .9, .25, { freq: 300, freqEnd: 3500, q: 1.2, attack: .4 });
      roll(1.8, 1.2);
      boom(3, .6);
      crash(3);
      fanfare(3.1);
      sparkle(3.2, 20);
      cheer(3.1);
    });
  }

  function openingTiles(scene) {
    const symbols = [...'＋−×÷＝√∠π△○□xyn'];
    for (let i = 0; i < 24; i++) {
      const angle = i / 24 * 2 * Math.PI;
      const tile = document.createElement('span');
      tile.className = 'game-opening-tile';
      tile.textContent = symbols[i % symbols.length];
      tile.style.setProperty('--tile-x', Math.cos(angle));
      tile.style.setProperty('--tile-y', Math.sin(angle));
      tile.style.setProperty('--tile-hue', i * 15);
      tile.style.setProperty('--tile-turn', `${(i % 5 - 2) * 13}deg`);
      tile.style.setProperty('--tile-delay', `${i % 6 * .09}s`);
      scene.append(tile);
    }
  }

  function firework(scene, index) {
    const x = [20, 77, 38, 83, 58, 22][index];
    const y = [34, 20, 15, 40, 24, 20][index];
    for (let i = 0; i < 26; i++) {
      const spark = document.createElement('i');
      spark.className = 'game-opening-spark';
      spark.style.setProperty('--burst-x', `${x}%`);
      spark.style.setProperty('--burst-y', `${y}%`);
      spark.style.setProperty('--burst-hue', index * 62);
      const angle = i / 26 * 2 * Math.PI;
      const radius = 7 + Math.random() * 16;
      spark.style.setProperty('--spark-x', `${Math.cos(angle) * radius}vmin`);
      spark.style.setProperty('--spark-y', `${Math.sin(angle) * radius}vmin`);
      spark.addEventListener('animationend', () => spark.remove(), { once: true });
      scene.append(spark);
    }
    if (!introBus) return;
    playOn(introBus, () => {
      noise(0, .25, .32, { type: 'lowpass', freq: 2500, freqEnd: 200 });
      voice(220, 0, .2, 'sine', .22, 60);
      for (let i = 0; i < 6; i++) noise(.15 + Math.random() * .5, .04, .06, { type: 'highpass', freq: 4000 });
    });
  }

  function opening(title, menuStart) {
    const dialog = document.createElement('dialog');
    dialog.className = 'game-opening';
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
        openingTiles(scene);
        openingSound();
        [3300, 3800, 4300, 4800, 5300, 5800].forEach((at, index) => {
          timers.push(setTimeout(() => firework(scene, index), at));
        });
      }
      timers.push(setTimeout(() => dialog.close(), reducedMotion ? 800 : 7000));
    }, { once: true });
    document.body.append(dialog);
    dialog.showModal();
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
    try { setMuted(localStorage.getItem(storageKey) === '1'); } catch { /* 保留預設音效。 */ }
    function update() {
      button.setAttribute('aria-pressed', String(!muted));
      button.textContent = muted ? '音效關' : '音效開';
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

  return { opening, countdown, prepareAudio, setMuted, tone, answer, stopAnswer, addSoundToggle };
})();
