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

  const colors = ['#eab14f', '#6c96eb', '#f681a7', '#a683db', '#f7c966', '#EC679A'];
  const decor = $('#foil');
  // Leave open space over the type and the candle flames.
  for (let i = 0; i < 70; i++) {
    const x = (i * 61.80339 + 8.7) % 100,
      y = (i * 41.42135 + 14.5) % 100;
    if (y < 10 && (x < 32 || x > 52)) continue;
    if (y > 76 && x > 22 && x < 78) continue;
    const piece = document.createElement('i');
    const isStar = i % 5 === 0;
    piece.className = isStar ? 'star' : '';
    const inside = x > 15 && x < 84 && y > 10 && y < 85;
    const s = inside ? 3 + (i % 4) : isStar ? 13 + (i % 8) : 5 + (i % 5);
    Object.assign(piece.style, {
      left: x + '%',
      top: y + '%',
      width: s + 'px',
      height: s * (isStar ? 1.22 : 1.64) + 'px',
      transform: 'rotate(' + (isStar ? 7 : i * 53) + 'deg)',
      animationDelay: -i * 0.35 + 's',
      opacity: inside ? 0.35 : 0.88,
    });
    piece.style.setProperty('--a', colors[i % colors.length]);
    decor.append(piece);
  }
  const partyCanvas = $('#confetti'),
    brush = partyCanvas.getContext('2d');
  let partyFrame;
  function celebrate(fireworks = false) {
    if (reduce.matches) return;
    cancelAnimationFrame(partyFrame);
    const w = innerWidth,
      h = innerHeight,
      ratio = Math.min(1.45, devicePixelRatio || 1);
    partyCanvas.width = Math.round(w * ratio);
    partyCanvas.height = Math.round(h * ratio);
    partyCanvas.classList.add('active');
    brush.setTransform(ratio, 0, 0, ratio, 0, 0);
    const start = performance.now(),
      trail = [];
    const rnd = Math.random;
    const count = fireworks ? 8 : 2;
    for (let i = 0; i < count; i++) {
      const sx = fireworks ? w * (i % 2 ? 0.65 + rnd() * 0.31 : 0.04 + rnd() * 0.31) : w * (i % 2),
        sy = fireworks ? h * (0.06 + rnd() * 0.63) : 0.68 * h;
      const n = fireworks ? 54 : w < 550 ? 64 : 115;
      for (let j = 0; j < n; j++) {
        const phi = (2 * Math.PI * j) / n,
          speed = (0.47 + rnd() * 0.53) * Math.min(w * 0.38, 330);
        trail.push({
          x: sx,
          y: sy,
          delay: fireworks ? i * 0.4 : rnd() * 0.29,
          vx: fireworks ? Math.cos(phi) * speed : (i ? -1 : 1) * (0.07 + rnd() * 0.58) * w,
          vy: fireworks ? Math.sin(phi) * speed : -(0.75 + rnd() * 0.9) * h,
          tint: fireworks
            ? ['#ffe3a3', '#fff6da', '#ffaac4', '#96c7ff'][(i + (j % 2)) % 4]
            : colors[j % colors.length],
          rotation: phi,
          turn: 3 + rnd() * 7,
          size: 3 + rnd() * 5,
        });
      }
    }
    function draw(now) {
      brush.clearRect(0, 0, w, h);
      const elapsed = (now - start) * 0.001;
      for (const p of trail) {
        const t = elapsed - p.delay;
        if (t < 0 || t > (fireworks ? 1.4 : 3.2)) continue;
        const u = 1 - Math.exp(-1.9 * t);
        const x =
          p.x +
          p.vx * (fireworks ? u : t / (1 + 0.32 * t)) +
          Math.sin(t * p.turn) * (fireworks ? 1 : 15);
        const y =
          p.y +
          (fireworks ? p.vy * u + 78 * t * t : (p.vy * t) / (1 + 0.75 * t) + 0.39 * h * t * t);
        brush.fillStyle = p.tint;
        if (fireworks) {
          brush.globalAlpha = clamp(1 - t / 1.34) * (0.8 + 0.2 * Math.sin(p.turn * t * 6));
          brush.beginPath();
          brush.arc(x, y, p.size * 0.32, 0, Math.PI * 2);
          brush.fill();
          brush.globalAlpha *= 0.15;
          brush.beginPath();
          brush.arc(x, y, p.size * 0.87, 0, Math.PI * 2);
          brush.fill();
        } else {
          brush.save();
          brush.globalAlpha = clamp((3.2 - t) * 2);
          brush.translate(x, y);
          brush.rotate(t * p.turn + p.rotation);
          brush.fillRect(-p.size / 2, -p.size, p.size * Math.cos(t * p.turn), p.size * 1.7);
          brush.restore();
        }
      }
      if (elapsed < (fireworks ? 4.5 : 3.6)) partyFrame = requestAnimationFrame(draw);
      else {
        partyCanvas.classList.remove('active');
        partyCanvas.width = 1;
        partyCanvas.height = 1;
      }
    }
    partyFrame = requestAnimationFrame(draw);
  }
  const candles = [...document.querySelectorAll('.candle')];
  const blow = $('#blow'),
    gift = $('#gift'),
    relight = $('#relight'),
    prompt = $('#prompt');
  function light(index, lit) {
    const candle = candles[index];
    candle.classList.toggle('out', !lit);
    candle.setAttribute('aria-label', index + 1 + (lit ? '‑shamni o‘chirish' : '‑shamni yoqish'));
  }
  function showCakeState() {
    const done = candles.every((candle) => candle.classList.contains('out'));
    if (done && !blow.hidden) celebrate();
    const focus = blow === document.activeElement || relight === document.activeElement;
    prompt.textContent = done ? 'Tilaging amalga oshsin!' : 'Avval bir tilak tila!';
    relight.hidden = gift.hidden = !done;
    blow.hidden = done;
    if (focus) (done ? gift : blow).focus({ preventScroll: true });
  }
  function setAll(lit) {
    candles.forEach((el, i) => light(i, lit));
    showCakeState();
  }
  candles.forEach(
    (el, i) =>
      (el.onclick = () => {
        light(i, el.classList.contains('out'));
        showCakeState();
      }),
  );
  blow.onclick = () => setAll(false);
  relight.onclick = () => setAll(true);
  $('#celebrate').onclick = () => celebrate(true);
  // Keep Three.js and the models out of the initial cake download.
  const garden = $('#tilaklar');
  const gardenLoader = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      gardenLoader.disconnect();
      const script = document.createElement('script');
      script.src = 'three/garden.js';
      document.head.append(script);
    },
    { rootMargin: '50% 0px' },
  );
  gardenLoader.observe(garden);
  const wish = $('#wish-message'),
    views = [...document.querySelectorAll('.view')];
  const wishes = [
    wish.textContent.trim().replace(/\s+/g, ' '),
    'Bugun shunaqangi ko‘p kulginki, kechga borib yonoqlaring og‘rib qolsin!',
    'Yoningda hazilingni yarim gapdan tushunadigan do‘stlaring doim bo‘lsin.',
    'Sog‘liging mustahkam, ko‘ngling xotirjam, uyqung esa rosa shirin bo‘lsin.',
    'Hali bormagan shaharlaringda eslab yursang kulging keladigan sarguzashtlar kutib tursin.',
    'Bir kuni sevimli qo‘shig‘ingni konsertda minglab odam bilan birga kuylashing nasib qilsin.',
    'Qilgan mehnatingning natijasini ko‘rib, «Arzidi!» deydigan kunlaring ko‘p bo‘lsin.',
    'Eng band haftangda ham o‘zing yaxshi ko‘rgan mashg‘ulotga vaqt topilsin.',
    'Har gal suratga tushganingda birinchi kadrning o‘zi yoqsin!',
    'Katta qarorlar oldida o‘zingga ishongin. Tanlagan yo‘ling yaxshilikka olib borsin.',
    'Oddiy seshanba kuni ham kutilmaganda ajoyib bir xabar olgin.',
    'Qadrdonlaring bilan vaqt qanday o‘tganini sezmay qoladigan suhbatlaring ko‘p bo‘lsin.',
    'Ko‘k atirguldek noyob imkoniyat uchrasa, uni sinab ko‘rishga jur’ating yetsin.',
    'Har bahor o‘zing yaxshi ko‘rgan pushti gullardan bir quchoq sovg‘a olgin.',
    'Qaysi ishga qo‘l ursang, senga ishonadigan va dalda beradigan insonlar yoningda bo‘lsin.',
    'Tonglaring yaxshi kayfiyat va shoshilmay ichilgan bir piyola choy bilan boshlansin.',
    'Yangi narsalarni o‘rganib, o‘zingda hali bilmagan iste’dodlaringni kashf etgin.',
    'Bir kun orzularing ro‘yxatiga qarab, qancha bandiga belgi qo‘yganingdan hayron qolgin.',
    'Yo‘lda qolib ketganingda taksi tez topilsin, quloqchining quvvati esa doim yetsin!',
    'Oilangda mehr, dasturxoningda baraka, atrofingda samimiy insonlar ko‘p bo‘lsin.',
    'Rejalar o‘zgarib ketgan paytlarda ham kutilganidan yaxshiroq yo‘l topilsin.',
    'Ta’tiling eng chiroyli manzillarda, eng quvnoq davrada o‘tsin.',
    'Kelasi dekabrgacha telefoning yaxshi kunlarning suratlariga to‘lib ketsin.',
    'Va eng asosiysi, bugun shamlarni o‘chirishdan oldin ichingda tilagan o‘sha tilaging amalga oshsin!',
  ];
  let index = 0;
  function turn(step) {
    index = (index + step + wishes.length) % wishes.length;
    wish.textContent = wishes[index];
    if (!reduce.matches)
      wish.animate?.(
        [
          { opacity: 0.12, transform: 'translateX(' + step * 19 + 'px)' },
          { opacity: 1, transform: 'translateX(0)' },
        ],
        { duration: 320, easing: 'ease-out' },
      );
    $('#counter').firstChild.data = String(index + 1).padStart(2, '0') + ' ';
    const current = index % views.length;
    views.forEach((el, i) => (el.hidden = i !== current));
    garden.dataset.flower = views[current].dataset.model;
  }
  $('#prev-wish').onclick = () => turn(-1);
  $('#next-wish').onclick = () => turn(1);
  const slider = $('.slider');
  let swipe = null;
  slider.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    swipe = { x: e.clientX, y: e.clientY };
    slider.setPointerCapture(e.pointerId);
  });
  slider.addEventListener('pointercancel', () => (swipe = null));
  slider.addEventListener('pointerup', (e) => {
    if (!swipe) return;
    const dx = e.clientX - swipe.x,
      dy = e.clientY - swipe.y;
    if (Math.abs(dx) > Math.max(35, Math.abs(dy) * 1.3)) turn(dx < 0 ? 1 : -1);
    swipe = null;
  });
  slider.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      turn(e.key === 'ArrowRight' ? 1 : -1);
    }
  });
  $('.again').addEventListener('click', () => {
    setAll(true);
    turn(-index);
  });
  const intro = $('.overture'),
    stage = $('.stage'),
    heading = $('.heading');
  const caption = $('.name-caption'),
    signature = $('.rose-caption'),
    open = $('#unseal');
  const letter = $('#maktub');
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
    visible = false,
    phase = -1;
  let birth = 0,
    previousP = -1;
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
    updateSlides();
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
        Math.min(255, (red * 1.32) | 0) +
        ',' +
        Math.min(255, (green * 1.2) | 0) +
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
  function seal(flap, t, opacity) {
    ctx.save();
    ctx.translate(0, 14 - flap * 238);
    ctx.globalAlpha = opacity;
    const size = 1 + 0.033 * Math.sin(t * 2.25);
    ctx.scale(size, size);
    glow(0, 0, 53, '#ffc97688');
    const gradient = ctx.createRadialGradient(-8, -10, 1, 0, 0, 26);
    gradient.addColorStop(0, '#fffbe9');
    gradient.addColorStop(0.36, '#f5ce75');
    gradient.addColorStop(0.8, '#ab5b2c');
    gradient.addColorStop(1, '#ffd998');
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const angle = (i * tau) / 10 - Math.PI / 2,
        r = i % 2 ? 13 : 27;
      ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
    }
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();
    sparkle(-8, -9, 7, '#fff5d7');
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
    const spread = 1 + Math.min(0.31, Math.max(0, height / width - 1) * 0.3);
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
          x = mix(x, g.bx * spread, bloom) + burst * (65 + g.seed * 60) * Math.cos(g.a);
          y = mix(y, g.by * spread, bloom) + burst * (35 + g.seed * 65) * Math.sin(g.a);
          if (bloom > g.seed) color = g.color;
          size = mix(size, (1.25 + g.light * 1.06) * spread, bloom);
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
    if (introOpacity > 0.01) seal(flap, t, introOpacity);
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  function pointerAt(e) {
    const rect = canvas.getBoundingClientRect();
    const p = clamp((scrollY - intro.offsetTop) / range);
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
      cancel();
      return;
    }
    if (reduce.matches) {
      letter.scrollIntoView();
      return;
    }
    const from = scrollY;
    const to = letter.offsetTop;
    document.documentElement.classList.add('opening');
    auto = {
      start: performance.now(),
      from,
      to,
      duration: Math.max(650, (5550 * (to - from)) / (to - intro.offsetTop)),
    };
    pointer.active = false;
    request();
  }
  open.onclick = begin;
  function cancel() {
    if (auto) {
      auto = null;
      document.documentElement.classList.remove('opening');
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
      if (progress >= 1) {
        cancel();
        letter.scrollIntoView({ behavior: 'instant' });
      }
    }
    const p = reduce.matches ? 0 : clamp((scrollY - intro.offsetTop) / range);
    if (visible) {
      if (
        !auto &&
        !pointer.active &&
        !wave &&
        previousP === p &&
        !reduce.matches &&
        now - previous < 31 &&
        now - birth > 1400
      ) {
        request();
        return;
      }
      previousP = p;
      const nextPhase = auto ? 2 : p > 0.01 ? 1 : 0;
      if (nextPhase !== phase) {
        phase = nextPhase;
        open.textContent = ['Maktubni ochish', 'Davom etish', 'To‘xtatib turish'][phase];
      }
      const fade = smooth(0, 0.13, p);
      heading.style.opacity = 1 - fade;
      heading.style.transform = 'translateY(' + -fade * 24 + 'px)';
      caption.style.opacity = smooth(0.54, 0.61, p) * (1 - smooth(0.69, 0.75, p));
      signature.style.opacity = smooth(0.82, 0.91, p);
      $('.invitation').style.opacity = 1 - smooth(0.68, 0.84, p);
      if (open.disabled !== p > 0.81) {
        open.disabled = p > 0.81;
        $('.hint').hidden = open.disabled;
        signature.tabIndex = open.disabled ? 0 : -1;
      }
      if (ready) drawParticles(now, p, previous ? now - previous : 16);
      previous = now;
    }
    if (auto || (visible && !reduce.matches)) request();
  }
  function updateSlides() {
    const rect = intro.getBoundingClientRect();
    const inView = rect.top < innerHeight && rect.bottom > 0;
    if (!visible && inView) birth = performance.now();
    visible = inView;
    if (visible || auto) request();
  }
  document.querySelectorAll('a[href^="#"]').forEach((a) =>
    a.addEventListener('click', (e) => {
      e.preventDefault();
      cancel();
      const target = $(a.hash);
      target.scrollIntoView({ behavior: reduce.matches ? 'instant' : 'smooth' });
      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }),
  );
  addEventListener('scroll', updateSlides, { passive: true });
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', request);
  reduce.addEventListener('change', resize);
  resize();
  const loader = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      loader.disconnect();
      document.fonts
        .load('300px Vibes', 'Charos')
        .catch(() => {})
        .then(prepare);
    },
    { rootMargin: '85% 0px' },
  );
  loader.observe(intro);
})();
