/* =====================================================================
   BENTO NOIR — Hero media node: editorial glitch (Canvas 2D)
   ---------------------------------------------------------------------
   How it stays at 60 FPS: every layer is pre-rendered once per resize
   (background, foreground, two tinted copies of the foreground and a
   few noise tiles). Each frame is only a handful of drawImage calls.
   - Ambient: faint 1px sage/porcelain split, a slow rolling scan band,
     light pixel noise.
   - Pulses: every few seconds, 120–360 ms of horizontal slice
     displacement, wider RGB split, pixel blocks and a brief flicker.
   - Hover: intensity rises, pulses come more often and a displacement
     band follows the cursor height (stronger when the cursor moves fast).
   - Pauses when off-screen or the tab is hidden; draws one still frame
     under prefers-reduced-motion.
   ===================================================================== */
(() => {
  'use strict';

  const host = document.querySelector('[data-glitch]');
  if (!host) return;
  const stage = host.closest('.hero__media') || host;
  const canvas = host.querySelector('canvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const C = {
    ink: '#161817',
    ink2: '#1E211F',
    porcelain: '#F4F1EA',
    sage: '#586B5A',
    sageLight: '#8FA391',
  };

  let W = 0, H = 0, DPR = 1;
  let bg, fg, tintSage, tintLight, noise = [];

  const layer = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  };

  const tint = (src, color) => {
    const c = layer(src.width, src.height);
    const x = c.getContext('2d');
    x.drawImage(src, 0, 0);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = color;
    x.fillRect(0, 0, c.width, c.height);
    return c;
  };

  /* ---------- Pre-render: the composition that gets glitched ---------- */
  const build = () => {
    const r = host.getBoundingClientRect();
    DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    W = Math.max(2, Math.round(r.width * DPR));
    H = Math.max(2, Math.round(r.height * DPR));
    canvas.width = W;
    canvas.height = H;

    const u = DPR;                    // 1 CSS px
    const mono = getComputedStyle(document.documentElement).getPropertyValue('--f-mono') || 'monospace';
    const display = getComputedStyle(document.documentElement).getPropertyValue('--f-display') || 'sans-serif';

    // Background: charcoal + soft sage bloom + faint grid
    bg = layer(W, H);
    let x = bg.getContext('2d');
    x.fillStyle = C.ink2;
    x.fillRect(0, 0, W, H);
    const g = x.createRadialGradient(W * 0.3, H * 0.42, 0, W * 0.3, H * 0.42, Math.max(W, H) * 0.6);
    g.addColorStop(0, 'rgba(88,107,90,0.38)');
    g.addColorStop(1, 'rgba(88,107,90,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
    x.strokeStyle = 'rgba(244,241,234,0.045)';
    x.lineWidth = u;
    const step = 32 * u;
    x.beginPath();
    for (let gx = (W / 2) % step; gx < W; gx += step) { x.moveTo(Math.round(gx) + 0.5, 0); x.lineTo(Math.round(gx) + 0.5, H); }
    for (let gy = (H / 2) % step; gy < H; gy += step) { x.moveTo(0, Math.round(gy) + 0.5); x.lineTo(W, Math.round(gy) + 0.5); }
    x.stroke();

    // Foreground (transparent): typography + geometry — this is what splits and slices
    fg = layer(W, H);
    x = fg.getContext('2d');
    const cx = W / 2, cy = H / 2;
    const cssW = W / u, cssH = H / u;
    const compact = cssW < 520;                    // phones: fewer, smaller elements
    const k = Math.min(1, cssH / 340);             // ring scale so the orbit fits short boxes

    // Orbit rings framing the play button
    x.strokeStyle = 'rgba(244,241,234,0.16)';
    x.lineWidth = u;
    [58, 104].forEach((rr) => { x.beginPath(); x.arc(cx, cy, rr * k * u, 0, Math.PI * 2); x.stroke(); });
    x.setLineDash([2 * u, 6 * u]);
    if (!compact) { x.beginPath(); x.arc(cx, cy, 150 * k * u, 0, Math.PI * 2); x.stroke(); }
    x.setLineDash([]);
    // Cross-hair ticks
    x.strokeStyle = 'rgba(244,241,234,0.28)';
    [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dx, dy]) => {
      x.beginPath();
      x.moveTo(cx + dx * 112 * k * u, cy + dy * 112 * k * u);
      x.lineTo(cx + dx * 128 * k * u, cy + dy * 128 * k * u);
      x.stroke();
    });

    // Monumental type, bottom-left: "BN" + index
    const size = compact ? Math.min(H * 0.3, W * 0.17) : Math.min(H * 0.46, W * 0.24);
    x.fillStyle = C.porcelain;
    x.font = `700 ${size}px ${display}`;
    x.textBaseline = 'alphabetic';
    if ('letterSpacing' in x) x.letterSpacing = `${-0.06 * size}px`;
    const baseY = H - (compact ? 42 : 52) * u;
    x.fillText('BN', 22 * u, baseY);
    if ('letterSpacing' in x) x.letterSpacing = '0px';

    // Sage bento cell, top-right quadrant. Painted on the background layer
    // so the chromatic split never brightens it into a non-palette mint.
    const cell = Math.min(W, H) * 0.16;
    const bx = bg.getContext('2d');
    bx.fillStyle = C.sage;
    bx.fillRect(W - 44 * u - cell, 52 * u, cell, cell * 0.62);
    x.strokeStyle = 'rgba(244,241,234,0.22)';
    x.strokeRect(W - 44 * u - cell * 2 - 8 * u + 0.5, 52 * u + 0.5, cell, cell * 0.62);

    // Technical readout, right side
    x.fillStyle = 'rgba(244,241,234,0.5)';
    x.font = `400 ${10.5 * u}px ${mono}`;
    if ('letterSpacing' in x) x.letterSpacing = `${1.2 * u}px`;
    x.textAlign = 'right';
    const lines = ['SIGNAL  98.4%', 'CHROMA  ±2PX', 'SLICE   0.12S', 'FRAME   0001'];
    if (!compact) lines.forEach((l, i) => x.fillText(l, W - 24 * u, cy + (i - 1.5) * 16 * u + 30 * u));
    x.textAlign = 'left';
    if ('letterSpacing' in x) x.letterSpacing = '0px';

    tintSage = tint(fg, C.sageLight);
    tintLight = tint(fg, '#FDFBF7');

    // Blocky pixel noise tiles (scaled up without smoothing → square pixels)
    noise = [0, 1, 2].map(() => {
      const nw = 96, nh = Math.max(24, Math.round(96 * H / W));
      const c = layer(nw, nh);
      const nx = c.getContext('2d');
      const img = nx.createImageData(nw, nh);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.random() < 0.5 ? 244 : 22;
        img.data[i] = v; img.data[i + 1] = v - (v > 100 ? 3 : 0); img.data[i + 2] = v - (v > 100 ? 10 : 0);
        img.data[i + 3] = Math.random() < 0.08 ? 255 : 0;
      }
      nx.putImageData(img, 0, 0);
      return c;
    });
  };

  /* ---------- Interaction state ---------- */
  const state = {
    hover: 0, hoverTarget: 0,
    mx: 0.5, my: 0.5, speed: 0,
    burst: 0, burstEnd: 0, nextBurst: 0,
    slices: [],
  };
  const rand = (a, b) => a + Math.random() * (b - a);

  stage.addEventListener('pointerenter', () => { state.hoverTarget = 1; });
  stage.addEventListener('pointerleave', () => { state.hoverTarget = 0; });
  stage.addEventListener('pointermove', (e) => {
    const r = host.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width;
    const ny = (e.clientY - r.top) / r.height;
    state.speed = Math.min(1, state.speed + Math.hypot(nx - state.mx, ny - state.my) * 6);
    state.mx = nx; state.my = ny;
  });

  const scheduleBurst = (now) => {
    const base = state.hoverTarget ? rand(700, 1600) : rand(1800, 4200);
    state.nextBurst = now + base;
  };
  const startBurst = (now) => {
    state.burstEnd = now + rand(120, 360);
    const n = 2 + ((Math.random() * 5) | 0);
    state.slices = Array.from({ length: n }, () => ({
      y: Math.random() * H,
      h: rand(2, 30) * DPR,
      dx: rand(-1, 1) * rand(6, 34) * DPR,
    }));
    scheduleBurst(now);
  };

  /* ---------- Frame ---------- */
  const drawSlice = (y, h, dx) => {
    y = Math.max(0, Math.min(H - 1, y | 0));
    h = Math.max(1, Math.min(H - y, h | 0));
    ctx.drawImage(bg, 0, y, W, h, dx, y, W, h);
    ctx.drawImage(fg, 0, y, W, h, dx, y, W, h);
  };

  const render = (now) => {
    const t = now / 1000;
    state.hover += (state.hoverTarget - state.hover) * 0.08;
    state.speed *= 0.9;
    if (now >= state.nextBurst) startBurst(now);
    const bursting = now < state.burstEnd;
    const intensity = 0.18 + state.hover * 0.35 + (bursting ? 0.75 : 0);

    // Base
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(bg, 0, 0);
    ctx.drawImage(fg, 0, 0);

    // Chromatic split (sage left, porcelain right)
    const split = (0.8 + intensity * (bursting ? 5 : 2.2)) * DPR;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.18 + intensity * 0.25;
    ctx.drawImage(tintSage, -split, 0);
    ctx.globalAlpha = 0.08 + intensity * 0.18;
    ctx.drawImage(tintLight, split * 0.6, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;

    // Rolling scan band (always on, very subtle)
    const bandY = ((t * 0.12) % 1.2 - 0.1) * H;
    drawSlice(bandY, 10 * DPR, Math.sin(t * 7) * 1.5 * DPR);
    ctx.fillStyle = 'rgba(244,241,234,0.035)';
    ctx.fillRect(0, bandY, W, 2 * DPR);

    // Hover: displacement band at cursor height
    if (state.hover > 0.02) {
      const amp = (2 + state.speed * 22) * state.hover * DPR;
      const y = state.my * H;
      drawSlice(y - 6 * DPR, 12 * DPR, amp);
      drawSlice(y + 10 * DPR, 4 * DPR, -amp * 0.6);
    }

    // Burst: slices, blocks, flicker
    if (bursting) {
      for (const s of state.slices) {
        drawSlice(s.y, s.h, s.dx * (0.6 + Math.random() * 0.8));
        if (Math.random() < 0.5) {
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.5;
          ctx.drawImage(tintSage, 0, s.y, W, s.h, s.dx * 1.6, s.y, W, s.h);
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = 1;
        }
      }
      const blocks = 3 + ((Math.random() * 6) | 0);
      for (let i = 0; i < blocks; i++) {
        const bw = rand(4, 40) * DPR, bh = rand(2, 8) * DPR;
        ctx.fillStyle = Math.random() < 0.6 ? C.sage : 'rgba(244,241,234,0.85)';
        ctx.fillRect(Math.round(rand(0, W) / (3 * DPR)) * 3 * DPR, Math.round(rand(0, H) / (3 * DPR)) * 3 * DPR, bw, bh);
      }
      if (Math.random() < 0.35) {
        ctx.fillStyle = 'rgba(22,24,23,0.22)';
        ctx.fillRect(0, 0, W, H);
      }
    }

    // Pixel noise
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = bursting ? 0.07 : 0.025 + state.hover * 0.02;
    const n = noise[(t * 24 | 0) % noise.length];
    ctx.drawImage(n, 0, 0, W, H);
    ctx.globalAlpha = 1;
    ctx.imageSmoothingEnabled = true;
  };

  /* ---------- Loop with visibility guards ---------- */
  let raf = 0, visible = true, running = false;
  const loop = (now) => {
    render(now);
    raf = requestAnimationFrame(loop);
  };
  const start = () => {
    if (running || reduceMotion || !visible || document.hidden) return;
    running = true;
    scheduleBurst(performance.now());
    raf = requestAnimationFrame(loop);
  };
  const stop = () => { running = false; cancelAnimationFrame(raf); };

  const still = () => {
    // Reduced motion: one composed frame with a gentle static split
    ctx.drawImage(bg, 0, 0);
    ctx.drawImage(fg, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.3;
    ctx.drawImage(tintSage, -2 * DPR, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.drawImage(bg, 0, H * 0.62, W, 6 * DPR, 8 * DPR, H * 0.62, W, 6 * DPR);
    ctx.drawImage(fg, 0, H * 0.62, W, 6 * DPR, 8 * DPR, H * 0.62, W, 6 * DPR);
  };

  const rebuild = () => {
    build();
    if (reduceMotion) still();
    else render(performance.now());
  };

  const init = () => {
    rebuild();
    host.classList.add('is-ready');
    if ('ResizeObserver' in window) {
      let pending = 0;
      new ResizeObserver(() => {
        cancelAnimationFrame(pending);
        pending = requestAnimationFrame(rebuild);
      }).observe(host);
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) start(); else stop();
      }).observe(host);
    }
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    start();
  };

  // Wait for Satoshi / Geist Mono so the type renders in the right face
  const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
  Promise.race([fontsReady, new Promise((r) => setTimeout(r, 1200))]).then(init);
})();
