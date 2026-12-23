(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (x) => Math.min(1, Math.max(0, x));
  const mix = (a, b, p) => a + (b - a) * p;
  const smooth = (start, end, value) => {
    const p = clamp((value - start) / (end - start));
    return p * p * (3 - 2 * p);
  };

  // Keep one media element alive while moving through the scenes.
  const player = $('#player');
  const playButton = $('#play');
  const next = $('#next');
  const status = $('.status');
  const tracks = ['media/song-1.m4a', 'media/song-2.m4a', 'media/song-3.m4a'];
  let song = 0,
    wanted = false,
    started = false,
    failures = 0;
  player.volume = 0.42;
  function audioState() {
    const active = wanted && !player.paused;
    playButton.setAttribute('aria-pressed', String(active));
    playButton.setAttribute('aria-label', active ? 'Musiqani to‘xtatish' : 'Musiqani yoqish');
    $('#music-text').textContent = active ? 'Musiqa ' + (song + 1) + '/3' : 'Musiqa';
    next.hidden = !started;
  }
  async function play() {
    started = true;
    wanted = true;
    status.textContent = '';
    try {
      await player.play();
    } catch (err) {
      if (err.name === 'AbortError' || err.name === 'NotSupportedError') return;
      wanted = false;
      status.textContent = 'Musiqa tugmasini bosing';
    }
    audioState();
  }
  function advance() {
    song = (song + 1) % tracks.length;
    player.src = tracks[song];
    if (wanted) play();
  }
  player.addEventListener('ended', advance);
  player.addEventListener('playing', () => {
    failures = 0;
    audioState();
  });
  player.addEventListener('pause', audioState);
  player.addEventListener('error', () => {
    if (!wanted) return;
    if (++failures < tracks.length) {
      advance();
      return;
    }
    wanted = false;
    status.textContent = 'Musiqa yuklanmadi. Qayta urinib ko‘ring.';
    audioState();
  });
  playButton.onclick = () => {
    if (wanted) {
      wanted = false;
      player.pause();
      audioState();
    } else {
      if (failures >= tracks.length) player.load();
      failures = 0;
      play();
    }
  };
  next.onclick = () => {
    wanted = true;
    advance();
  };
  function startMusic() {
    if (!started) play();
  }
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.music')) startMusic();
  });
  document.addEventListener(
    'touchend',
    (e) => {
      if (!e.target.closest('.music')) startMusic();
    },
    { passive: true },
  );

  const intro = $('.overture'),
    stage = $('.stage'),
    heading = $('.heading');
  const caption = $('.name-caption'),
    signature = $('.rose-caption'),
    open = $('#unseal');
  const nav = [...document.querySelectorAll('.steps a')];
  const slides = nav.map((link) => $(link.hash));
  const canvas = $('#dust'),
    ctx = canvas.getContext('2d', { alpha: true });
  const tau = Math.PI * 2;
  const random = Math.random;
  let width = 0,
    height = 0,
    cx = 0,
    cy = 0,
    unit = 1,
    range = 1,
    frame = 0,
    previous = 0;
  let auto = null,
    ready = false,
    visible = true,
    phase = -1;
  const birth = performance.now();
  const pointer = { x: 0, y: 0, active: false };
  let wave = null;
  function resize() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    const pixel = Math.min(devicePixelRatio || 1, width < 720 ? 1.55 : 1.8);
    canvas.width = Math.round(width * pixel);
    canvas.height = Math.round(height * pixel);
    ctx.setTransform(pixel, 0, 0, pixel, 0, 0);
    cx = width / 2;
    cy = height * (width / height < 0.8 ? 0.513 : 0.534);
    unit = Math.min(height * 0.00144, width * 0.00186, 1.52);
    range = Math.max(1, intro.offsetHeight - height);
    request();
  }
  // Lay out a connected script in an offscreen mask, including its long swashes.
  function lettering() {
    const mask = document.createElement('canvas');
    mask.width = 1250;
    mask.height = 460;
    const pen = mask.getContext('2d', { willReadFrequently: true });
    pen.font = '300px Vibes, cursive';
    pen.textBaseline = 'middle';
    pen.textAlign = 'center';
    pen.fillText('Charos', 625, 262);
    const pixels = pen.getImageData(0, 0, 1250, 460).data;
    let minX = 1250,
      maxX = 0,
      minY = 460,
      maxY = 0;
    const coords = [];
    for (let y = 0; y < 460; y += 2)
      for (let x = 0; x < 1250; x += 2) {
        if (pixels[(y * 1250 + x) * 4 + 3] < 88) continue;
        coords.push([x, y]);
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      }
    const scale = 443 / (maxX - minX);
    for (const point of coords) {
      point[0] = (point[0] - (minX + maxX) / 2) * scale;
      point[1] = (point[1] - (minY + maxY) / 2) * scale - 15;
    }
    return coords;
  }
  const pick = (items) => items[Math.floor(random() * items.length)];
  const edge = [
    [-170, -99, 170, -99],
    [-170, 99, 170, 99],
    [-170, -99, -170, 99],
    [170, -99, 170, 99],
    [-170, 99, -37, -3],
    [170, 99, 37, -3],
    [-170, -99, 0, 20],
    [170, -99, 0, 20],
  ];
  const stars = Array.from({ length: 190 }, () => ({
    x: random(),
    y: random(),
    size: random(),
    a: random() * tau,
  }));
  const particles = [];
  const gold = ['#ffdcab', '#f5a872', '#fff6d6', '#ffd0aa', '#e69b74'];
  const rose = ['#fb6e9c', '#e54575', '#ff98ab', '#ffc5cb', '#ef5b88'];
  const ink = ['#ff90ae', '#ffd8dd', '#fff2dd', '#ffb3c7', '#ffabbb'];
  function prepare() {
    const name = lettering();
    const bloom = atob(window.bloomMap);
    const stride = width < 580 ? 2 : 1;
    for (let i = 0; i < bloom.length / 5; i += stride) {
      const shape = random(),
        fraction = random(),
        seed = random(),
        a = random() * tau;
      let x,
        y,
        fold = 0,
        bright = 1;
      if (shape < 0.5) {
        const segment = Math.floor(random() * edge.length);
        const [x1, y1, x2, y2] = edge[segment];
        const fuzz = seed > 0.8 ? 9 : 2.2;
        x = mix(x1, x2, fraction) + (random() - 0.5) * fuzz;
        y = mix(y1, y2, fraction) + (random() - 0.5) * fuzz;
        if (segment >= 6) fold = fraction;
      } else if (shape < 0.94) {
        x = (random() - 0.5) * 340;
        y = (random() - 0.5) * 198;
        bright = 0.1 + 0.36 * Math.pow(random(), 3);
        if (y < 20 - Math.abs(x) * 0.7) fold = (y + 99) / 119;
      } else {
        x = (random() - 0.5) * 420;
        y = (random() - 0.5) * 255;
        bright = 0.4;
      }
      const [nx, ny] = pick(name);
      const j = i * 5,
        red = bloom.charCodeAt(j + 2),
        green = bloom.charCodeAt(j + 3),
        blue = bloom.charCodeAt(j + 4);
      const bx = (bloom.charCodeAt(j) - 57) * 1.89,
        by = (bloom.charCodeAt(j + 1) - 53) * 1.89;
      const color =
        'rgb(' +
        Math.min(255, (red * 1.18) | 0) +
        ',' +
        Math.min(255, (green * 1.09) | 0) +
        ',' +
        blue +
        ')';
      particles.push({
        x,
        y,
        nx,
        ny,
        fold,
        bright,
        seed,
        a,
        shade: i % 5,
        rad: 120 + random() * 540,
        bx: bx * 0.965 + by * 0.26,
        by: by * 0.965 - bx * 0.26 - 14,
        color,
        light: green / 255,
        spiral: Math.pow(random(), 0.64),
        vx: 0,
        vy: 0,
        ox: 0,
        oy: 0,
      });
    }
    ready = true;
    request();
  }

  function sparkle(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x + r * 0.07, y - r * 0.09, x + r * 0.75, y);
    ctx.quadraticCurveTo(x + r * 0.08, y + r * 0.1, x, y + r);
    ctx.quadraticCurveTo(x - r * 0.08, y + r * 0.1, x - r * 0.75, y);
    ctx.quadraticCurveTo(x - r * 0.07, y - r * 0.09, x, y - r);
    ctx.fill();
  }
  function glow(x, y, size, color) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, size);
    g.addColorStop(0, color);
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.fillRect(x - size, y - size, size * 2, size * 2);
  }
  function paper(flap, opacity) {
    ctx.save();
    ctx.globalAlpha = opacity;
    glow(0, 0, 208, '#c5526860');
    const bg = ctx.createLinearGradient(0, -100, 0, 100);
    bg.addColorStop(0, '#53262a99');
    bg.addColorStop(0.6, '#37142299');
    bg.addColorStop(1, '#7e3c3a99');
    ctx.fillStyle = bg;
    ctx.fillRect(-170, -99, 340, 198);
    ctx.beginPath();
    ctx.moveTo(-170, -99);
    ctx.lineTo(170, -99);
    ctx.lineTo(0, 20 - flap * 238);
    ctx.closePath();
    const tint = ctx.createLinearGradient(0, -100, 0, 20);
    tint.addColorStop(0, '#a5524033');
    tint.addColorStop(1, '#ffab7755');
    ctx.fillStyle = tint;
    ctx.fill();
    ctx.restore();
  }
  function heart(flap, t, opacity) {
    ctx.save();
    ctx.translate(0, 14 - flap * 238);
    ctx.globalAlpha = opacity;
    const size = 1 + 0.034 * Math.sin(t * 2.25);
    ctx.scale(size, size);
    glow(0, 0, 56, '#ff285eac');
    ctx.beginPath();
    ctx.moveTo(0, 23);
    ctx.bezierCurveTo(-5, 18, -30, 4, -23, -12);
    ctx.bezierCurveTo(-18, -22, -7, -22, 0, -12);
    ctx.bezierCurveTo(8, -22, 20, -22, 24, -11);
    ctx.bezierCurveTo(30, 4, 5, 19, 0, 23);
    const gradient = ctx.createRadialGradient(-10, -10, 1, 0, 0, 25);
    gradient.addColorStop(0, '#fff2e0');
    gradient.addColorStop(0.22, '#ffa8ab');
    gradient.addColorStop(0.55, '#fc426c');
    gradient.addColorStop(0.87, '#b80c44');
    gradient.addColorStop(1, '#ff9294');
    ctx.fillStyle = gradient;
    ctx.shadowColor = '#ff597b';
    ctx.shadowBlur = 15;
    ctx.fill();
    ctx.clip();
    ctx.shadowBlur = 0;
    for (let i = 0; i < 235; i++) {
      ctx.globalAlpha = opacity * (0.35 + 0.32 * Math.sin(i * 1.4 + t * 1.8));
      ctx.fillStyle = '#fff8ed';
      ctx.fillRect(Math.sin(i * 26) * 23, Math.cos(i * 31.6) * 21, 1.4, 1.4);
    }
    ctx.restore();
  }

  function drawParticles(now, p, elapsed) {
    const t = reduce.matches ? 0 : now * 0.001;
    const collect = reduce.matches || p > 0.01 ? 1 : smooth(0, 1.28, (now - birth) * 0.001);
    const flap = smooth(0.02, 0.155, p),
      spin = smooth(0.16, 0.33, p);
    const bloom = smooth(0.695, 0.865, p),
      burst = Math.sin(bloom * Math.PI);
    const introOpacity = collect * (1 - spin);
    const rise = smooth(0.01, 0.39, p);
    ctx.clearRect(0, 0, width, height);
    for (const s of stars) {
      ctx.globalAlpha = 0.18 + 0.18 * Math.sin(s.a + t * 0.8) + s.size * 0.33;
      const x = s.x * width,
        y = s.y * height + Math.sin(t * 0.25 + s.a) * 7;
      if (s.size > 0.96) sparkle(x, y, 3 + s.a * 0.4, '#fff3d9');
      else {
        ctx.fillStyle = '#fee5cc';
        ctx.fillRect(x, y, 0.5 + 1.35 * s.size, 0.5 + 1.35 * s.size);
      }
    }
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(cx, cy - rise * 0.038 * height);
    ctx.scale(unit, unit);
    if (introOpacity > 0.01) paper(flap, introOpacity);
    if (spin > 0.01) {
      ctx.globalAlpha = spin;
      glow(0, -10, 175, '#ff29652b');
    }
    const dt = Math.min(1.8, elapsed / 16.67);
    const waveRadius = wave ? (now - wave.time) * 0.44 : 0;
    if (waveRadius > 410) wave = null;
    for (const g of particles) {
      let x = g.x,
        y = g.y - g.fold * flap * 238;
      let color = gold[g.shade],
        opacity = g.bright,
        size = 0.65 + g.seed * 1.1;
      if (spin > 0) {
        const angle = g.a + t * (0.53 + g.spiral * 0.44) + g.spiral * 7;
        const r = 22 + g.spiral * 165;
        const spiralX = Math.cos(angle) * r;
        const spiralY = Math.sin(angle) * r * 0.345 + Math.cos(angle * 3 + g.spiral * 22) * 5;
        x = mix(x, spiralX, spin);
        y = mix(y, spiralY, spin);
        if (spin > g.seed) color = rose[g.shade];
        opacity = mix(opacity, 0.65, spin);
        const paint = smooth(0.375, 0.49, p - (g.nx / 443 + 0.5) * 0.123);
        if (paint > 0) {
          x = mix(x, g.nx, paint);
          y = mix(y, g.ny, paint);
          if (paint > g.seed) color = ink[g.shade];
          opacity += paint * 0.3;
        }
        if (bloom > 0) {
          x = mix(x, g.bx, bloom) + burst * (65 + g.seed * 60) * Math.cos(g.a);
          y = mix(y, g.by, bloom) + burst * (35 + g.seed * 65) * Math.sin(g.a);
          if (bloom > g.seed) color = g.color;
          size = mix(size, 1.1 + g.light * 0.92, bloom);
        }
      }
      if (collect < 1) {
        x = mix(Math.cos(g.a) * g.rad, x, collect);
        y = mix(Math.sin(g.a) * g.rad * 0.64, y, collect);
      }
      if (
        pointer.active ||
        wave ||
        Math.abs(g.ox) + Math.abs(g.oy) + Math.abs(g.vx) + Math.abs(g.vy) > 0.025
      ) {
        const dx = x - pointer.x,
          dy = y - pointer.y,
          dist = Math.sqrt(dx * dx + dy * dy);
        if (pointer.active && dist < 53) {
          const force = (1 - dist / 53) * 6;
          g.vx += (dx / (dist || 1)) * force * dt;
          g.vy += (dy / (dist || 1)) * force * dt;
          if (g.seed > 0.56) color = '#ff6a87';
        }
        if (wave) {
          const ax = x - wave.x,
            ay = y - wave.y,
            d = Math.sqrt(ax * ax + ay * ay);
          const force = clamp(1 - Math.abs(d - waveRadius) / 19) * (1 - waveRadius / 410) * 3.1;
          g.vx += (ax / (d || 1)) * force * dt;
          g.vy += (ay / (d || 1)) * force * dt;
        }
        const k = pointer.active ? 0.085 : 0.135,
          drag = Math.pow(0.79, dt);
        g.vx = (g.vx - g.ox * k * dt) * drag;
        g.vy = (g.vy - g.oy * k * dt) * drag;
        g.ox += g.vx * dt;
        g.oy += g.vy * dt;
        x += g.ox;
        y += g.oy;
      }
      const pulse = Math.sin(g.a * 3 + t * 1.65);
      ctx.globalAlpha = opacity * (0.8 + 0.19 * pulse);
      ctx.fillStyle = color;
      if (bloom > 0.95) {
        ctx.beginPath();
        ctx.arc(x, y, size * 0.52, 0, tau);
        ctx.fill();
      } else ctx.fillRect(x, y, size, size);
      if (g.seed > 0.976 && pulse > 0.5 && bloom < 0.94) {
        ctx.globalAlpha = opacity * (pulse - 0.5) * 0.38;
        ctx.fillRect(x - 2, y - 2, 5, 5);
        if (g.seed > 0.996) sparkle(x, y, 6, '#fff5dd');
      }
    }
    if (introOpacity > 0.01) heart(flap, t, introOpacity);
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  function pointerAt(e) {
    const rect = canvas.getBoundingClientRect();
    const p = clamp(scrollY / range);
    pointer.x = (e.clientX - rect.left - cx) / unit;
    pointer.y = (e.clientY - rect.top - cy + smooth(0.01, 0.39, p) * 0.038 * height) / unit;
    pointer.active = !reduce.matches;
    canvas.style.cursor =
      Math.abs(pointer.x) < 180 && Math.abs(pointer.y) < 110 ? 'pointer' : 'default';
    request();
  }
  canvas.addEventListener('pointermove', pointerAt);
  canvas.addEventListener('pointerdown', (e) => {
    pointerAt(e);
    if (!reduce.matches) wave = { x: pointer.x, y: pointer.y, time: performance.now() };
  });
  for (const event of ['pointerleave', 'pointercancel', 'pointerup'])
    canvas.addEventListener(event, () => {
      pointer.active = false;
    });
  canvas.addEventListener('click', () => {
    if (canvas.style.cursor === 'pointer' && !auto) begin();
  });

  // Both touch scrolling and the timed opening use this same reversible timeline.
  function begin() {
    startMusic();
    if (auto) {
      auto = null;
      phase = -1;
      request();
      return;
    }
    if (reduce.matches) {
      $('#bosh').scrollIntoView();
      return;
    }
    const from = scrollY;
    const to = $('#bosh').offsetTop;
    auto = {
      start: performance.now(),
      from,
      to,
      duration: Math.max(650, (8800 * (to - from)) / to),
    };
    pointer.active = false;
    request();
  }
  open.onclick = begin;
  function cancel() {
    if (auto) {
      auto = null;
      phase = -1;
      request();
    }
  }
  addEventListener('wheel', cancel, { passive: true });
  addEventListener(
    'touchstart',
    (e) => {
      if (e.target !== open && !e.target.closest('.music')) cancel();
    },
    { passive: true },
  );
  addEventListener('keydown', (e) => {
    if (['ArrowDown', 'ArrowUp', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key))
      cancel();
  });
  function request() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(render);
  }
  function render(now) {
    frame = 0;
    if (auto) {
      const progress = clamp((now - auto.start) / auto.duration);
      const value = progress * 0.77 + smooth(0, 1, progress) * 0.23;
      window.scrollTo(0, mix(auto.from, auto.to, value));
      if (progress >= 1) auto = null;
    }
    const p = reduce.matches ? 0 : clamp(scrollY / range);
    if (visible) {
      const nextPhase = auto ? 2 : p > 0.01 ? 1 : 0;
      if (nextPhase !== phase) {
        phase = nextPhase;
        open.textContent = ['Maktubni ochish', 'Davom etish', 'To‘xtatib turish'][phase];
        $('.hint').style.opacity = phase === 2 ? '0' : '1';
      }
      const fade = smooth(0, 0.13, p);
      heading.style.opacity = 1 - fade;
      heading.style.transform = 'translateY(' + -fade * 24 + 'px)';
      caption.style.opacity = smooth(0.54, 0.61, p) * (1 - smooth(0.69, 0.75, p));
      signature.style.opacity = smooth(0.82, 0.91, p);
      $('.invitation').style.opacity = 1 - smooth(0.68, 0.84, p);
      open.disabled = p > 0.81;
      if (ready) drawParticles(now, p, previous ? now - previous : 16);
      previous = now;
    }
    if (auto || (visible && !reduce.matches)) request();
  }
  function updateSlides() {
    visible = scrollY < intro.offsetHeight;
    const middle = innerHeight * 0.5;
    let index = 0;
    slides.forEach((s, i) => {
      const rect = s.getBoundingClientRect();
      if (rect.top <= middle) index = i;
      if (i > 0) s.classList.toggle('seen', rect.top < innerHeight * 0.91 && rect.bottom > 0);
    });
    nav.forEach((link, i) => {
      if (link.getAttribute('aria-current') !== String(index === i))
        link.setAttribute('aria-current', String(index === i));
    });
    request();
  }
  function goTo(target) {
    cancel();
    target.scrollIntoView({ behavior: reduce.matches ? 'instant' : 'smooth' });
  }
  document.querySelectorAll('a[href^="#"]').forEach((a) =>
    a.addEventListener('click', (event) => {
      event.preventDefault();
      goTo($(a.hash));
    }),
  );
  $('#wish').addEventListener('click', () => goTo($('#maktub')));
  addEventListener('scroll', updateSlides, { passive: true });
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', request);
  reduce.addEventListener('change', resize);
  resize();
  updateSlides();
  document.fonts
    .load('300px Vibes', 'Charos')
    .catch(() => {})
    .then(prepare);
})();
