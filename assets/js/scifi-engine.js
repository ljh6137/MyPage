/* NHIL-OS v4.2 // Interactive Sci-Fi Telemetry & Canvas Engine */
(function () {
  var reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;

  function getSiteData() {
    var el = document.getElementById('site-index-data');
    if (!el) return { posts: [], categories: [], tags: [], siteTitle: 'NHIL', author: 'Jiehong Lin' };
    try {
      return JSON.parse(el.textContent);
    } catch (e) {
      return { posts: [], categories: [], tags: [], siteTitle: 'NHIL', author: 'Jiehong Lin' };
    }
  }

  var siteData = getSiteData();

  function isDark() {
    return document.documentElement.getAttribute('data-theme') !== 'light';
  }

  // ============ 1. OPTIONAL WEB AUDIO SFX SYNTH ============
  var audio = (function () {
    var enabled = false;
    var ctx = null;
    function ensureCtx() {
      if (!ctx && (window.AudioContext || window.webkitAudioContext)) {
        var AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
      }
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(function () {});
      }
      return ctx;
    }
    function tone(freq, dur, type, vol, endFreq) {
      if (!enabled) return;
      var c = ensureCtx();
      if (!c) return;
      try {
        var now = c.currentTime;
        var osc = c.createOscillator();
        var gain = c.createGain();
        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(freq, now);
        if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
        gain.gain.setValueAtTime(vol || 0.035, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(now);
        osc.stop(now + dur);
      } catch (e) {}
    }
    function toggle() {
      enabled = !enabled;
      var btn = document.querySelector('[data-audio-toggle]');
      if (btn) {
        btn.classList.toggle('is-on', enabled);
        btn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
      }
      if (enabled) tone(620, 0.14, 'triangle', 0.05, 980);
      return enabled;
    }
    return {
      toggle: toggle,
      hover: function () { tone(760, 0.045, 'sine', 0.018, 920); },
      click: function () { tone(420, 0.09, 'triangle', 0.032, 220); },
      pulse: function () { tone(120, 0.38, 'sawtooth', 0.035, 36); }
    };
  })();

  window.NHIL = window.NHIL || {};
  window.NHIL.toggleAudio = audio.toggle;

  // ============ 2. PRECISION RETICLE CURSOR ============
  function initHudCursor() {
    var cursor = document.getElementById('hud-cursor');
    var coordX = document.querySelector('[data-coord-x]');
    var coordY = document.querySelector('[data-coord-y]');
    if (!cursor || !finePointer) return;

    var ring = cursor.querySelector('.cursor-ring');
    var dot = cursor.querySelector('.cursor-dot');
    var tag = cursor.querySelector('[data-cursor-tag]');

    document.body.classList.add('has-hud-cursor');

    var mx = window.innerWidth / 2;
    var my = window.innerHeight / 2;
    var rx = mx;
    var ry = my;
    var visible = false;

    window.addEventListener('pointermove', function (e) {
      mx = e.clientX;
      my = e.clientY;
      if (!visible) {
        visible = true;
        cursor.classList.add('is-visible');
      }
      dot.style.left = mx + 'px';
      dot.style.top = my + 'px';
      tag.style.left = mx + 'px';
      tag.style.top = my + 'px';
      if (coordX) coordX.textContent = String(Math.round(mx)).padStart(4, '0');
      if (coordY) coordY.textContent = String(Math.round(my)).padStart(4, '0');

      var interactive = e.target && e.target.closest
        ? e.target.closest('[data-cursor], a, button, input, .holo-card')
        : null;
      if (interactive) {
        var label = interactive.getAttribute('data-cursor') || (interactive.tagName === 'A' ? 'LINK' : 'EXEC');
        tag.textContent = '[' + label + ']';
        cursor.classList.add('is-hover');
      } else {
        cursor.classList.remove('is-hover');
      }
    }, { passive: true });

    window.addEventListener('pointerdown', function () {
      cursor.classList.add('is-down');
      audio.click();
    });
    window.addEventListener('pointerup', function () {
      cursor.classList.remove('is-down');
    });
    document.addEventListener('mouseleave', function () {
      cursor.classList.remove('is-visible');
      visible = false;
    });

    function loop() {
      rx += (mx - rx) * 0.16;
      ry += (my - ry) * 0.16;
      ring.style.left = rx + 'px';
      ring.style.top = ry + 'px';
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  // ============ 3. FULL-VIEWPORT NEURAL STARFIELD & WARP ============
  var cosmosAPI = { triggerWarp: function () {} };

  function initCosmosCanvas() {
    var canvas = document.getElementById('cosmos-canvas');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = 0, H = 0;
    var nodes = [];
    var stars = [];
    var ripples = [];
    var trail = [];
    var mouse = { x: -9999, y: -9999, vx: 0, vy: 0, active: false };
    var scrollVel = 0;
    var lastScroll = window.scrollY || 0;
    var warpEnergy = 0;

    function resize() {
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      canvas.style.width = W + 'px';
      canvas.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      var nodeCount = Math.min(72, Math.max(28, Math.floor((W * H) / 22000)));
      var starCount = Math.min(110, Math.max(45, Math.floor((W * H) / 14000)));
      nodes = [];
      for (var i = 0; i < nodeCount; i++) {
        nodes.push({
          x: Math.random() * W,
          y: Math.random() * H,
          vx: (Math.random() - 0.5) * 0.45,
          vy: (Math.random() - 0.5) * 0.45,
          r: 1.2 + Math.random() * 1.8
        });
      }
      stars = [];
      for (var j = 0; j < starCount; j++) {
        stars.push({
          x: Math.random() * W,
          y: Math.random() * H,
          z: 0.2 + Math.random() * 0.8,
          r: 0.6 + Math.random() * 1.4
        });
      }
    }

    function addRipple(x, y, strength) {
      ripples.push({ x: x, y: y, r: 8, maxR: strength ? 320 : 190, alpha: 0.8 });
      nodes.forEach(function (n) {
        var dx = n.x - x;
        var dy = n.y - y;
        var dist = Math.hypot(dx, dy);
        if (dist > 1 && dist < 240) {
          var force = (1 - dist / 240) * (strength ? 7 : 3.2);
          n.vx += (dx / dist) * force;
          n.vy += (dy / dist) * force;
        }
      });
    }

    cosmosAPI.triggerWarp = function () {
      warpEnergy = 1.0;
      addRipple(W / 2, H / 2, true);
      audio.pulse();
    };
    window.NHIL.triggerWarp = cosmosAPI.triggerWarp;

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', function (e) {
      mouse.vx = e.clientX - (mouse.active ? mouse.x : e.clientX);
      mouse.vy = e.clientY - (mouse.active ? mouse.y : e.clientY);
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;
      if (!reduceMotion && Math.hypot(mouse.vx, mouse.vy) > 2) {
        trail.push({ x: mouse.x, y: mouse.y, alpha: 0.55, r: 2.2 });
        if (trail.length > 18) trail.shift();
      }
    }, { passive: true });
    window.addEventListener('pointerdown', function (e) {
      if (!reduceMotion) addRipple(e.clientX, e.clientY, false);
    });
    window.addEventListener('scroll', function () {
      var y = window.scrollY || 0;
      scrollVel = Math.min(28, Math.abs(y - lastScroll));
      lastScroll = y;
    }, { passive: true });

    resize();

    function draw() {
      if (document.hidden) {
        requestAnimationFrame(draw);
        return;
      }

      ctx.clearRect(0, 0, W, H);
      var dark = isDark();
      var starCol = dark ? 'rgba(180, 224, 255,' : 'rgba(0, 90, 180,';
      var lineCol = dark ? 'rgba(56, 232, 255,' : 'rgba(0, 102, 204,';
      var nodeCol = dark ? 'rgba(157, 92, 255,' : 'rgba(107, 56, 212,';

      warpEnergy *= 0.96;
      scrollVel *= 0.9;
      var stretch = warpEnergy * 28 + scrollVel * 0.65;

      // Parallax stars
      for (var s = 0; s < stars.length; s++) {
        var st = stars[s];
        var ox = mouse.active ? (mouse.x - W / 2) * 0.015 * st.z : 0;
        var oy = mouse.active ? (mouse.y - H / 2) * 0.015 * st.z : 0;
        if (!reduceMotion) {
          st.y += (0.08 + warpEnergy * 9) * st.z;
          if (st.y > H + 10) {
            st.y = -10;
            st.x = Math.random() * W;
          }
        }
        var sx = st.x - ox;
        var sy = st.y - oy;
        ctx.beginPath();
        if (stretch > 1.5) {
          ctx.strokeStyle = starCol + (0.28 + st.z * 0.45) + ')';
          ctx.lineWidth = st.r * 0.9;
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx, sy - stretch * st.z);
          ctx.stroke();
        } else {
          ctx.fillStyle = starCol + (0.22 + st.z * 0.42) + ')';
          ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Neural constellation nodes
      var linkDist = 138;
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        if (!reduceMotion) {
          n.x += n.vx;
          n.y += n.vy;
          n.vx *= 0.985;
          n.vy *= 0.985;
          if (Math.abs(n.vx) < 0.08) n.vx += (Math.random() - 0.5) * 0.08;
          if (Math.abs(n.vy) < 0.08) n.vy += (Math.random() - 0.5) * 0.08;
          if (n.x < -10) n.x = W + 10;
          if (n.x > W + 10) n.x = -10;
          if (n.y < -10) n.y = H + 10;
          if (n.y > H + 10) n.y = -10;

          if (mouse.active) {
            var mdx = mouse.x - n.x;
            var mdy = mouse.y - n.y;
            var mdist = Math.hypot(mdx, mdy);
            if (mdist > 20 && mdist < 190) {
              n.vx += (mdx / mdist) * 0.06;
              n.vy += (mdy / mdist) * 0.06;
            }
          }
        }

        // Draw links between nearby nodes
        for (var j = i + 1; j < nodes.length; j++) {
          var n2 = nodes[j];
          var d = Math.hypot(n.x - n2.x, n.y - n2.y);
          if (d < linkDist) {
            var alpha = (1 - d / linkDist) * (dark ? 0.2 : 0.14);
            ctx.beginPath();
            ctx.strokeStyle = lineCol + alpha.toFixed(3) + ')';
            ctx.lineWidth = 0.8;
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(n2.x, n2.y);
            ctx.stroke();
          }
        }

        // Link node to cursor
        if (mouse.active) {
          var cd = Math.hypot(n.x - mouse.x, n.y - mouse.y);
          if (cd < 175) {
            ctx.beginPath();
            ctx.strokeStyle = lineCol + ((1 - cd / 175) * 0.42).toFixed(3) + ')';
            ctx.lineWidth = 1;
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(mouse.x, mouse.y);
            ctx.stroke();
          }
        }

        ctx.beginPath();
        ctx.fillStyle = (i % 3 === 0 ? nodeCol : lineCol) + (dark ? '0.68)' : '0.48)');
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Click ripples
      for (var r = ripples.length - 1; r >= 0; r--) {
        var rp = ripples[r];
        rp.r += 5.5;
        rp.alpha *= 0.94;
        if (rp.alpha < 0.02 || rp.r > rp.maxR) {
          ripples.splice(r, 1);
          continue;
        }
        ctx.beginPath();
        ctx.strokeStyle = lineCol + rp.alpha.toFixed(3) + ')';
        ctx.lineWidth = 1.6;
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Ion cursor trail
      for (var t = trail.length - 1; t >= 0; t--) {
        var pt = trail[t];
        pt.alpha *= 0.88;
        pt.r *= 0.96;
        if (pt.alpha < 0.03) {
          trail.splice(t, 1);
          continue;
        }
        ctx.beginPath();
        ctx.fillStyle = lineCol + pt.alpha.toFixed(3) + ')';
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
      }

      requestAnimationFrame(draw);
    }

    requestAnimationFrame(draw);
  }

  // ============ 4. 3D HOLOGRAPHIC GEODESIC CORE ============
  function initHoloCore() {
    var canvas = document.getElementById('holo-core-canvas');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var readout = document.querySelector('[data-holo-readout]');
    var modeBtns = Array.prototype.slice.call(document.querySelectorAll('[data-holo-mode]'));
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = 0, H = 0;

    var mode = 'orbit';
    var rotX = 0.25;
    var rotY = 0;
    var velX = 0.002;
    var velY = 0.006;
    var dragging = false;
    var lastX = 0, lastY = 0;
    var pulseWave = 0;
    var hoveredSat = null;
    var pointer = { x: -999, y: -999 };

    var satellites = [
      { label: 'AI', cat: 'AI', lat: 0.4, lon: 0.2, color: '#38e8ff' },
      { label: '小说', cat: '小说', lat: -0.35, lon: 1.3, color: '#9d5cff' },
      { label: '算法', cat: '算法', lat: 0.6, lon: 2.5, color: '#2ef2a2' },
      { label: '音乐', cat: '音乐', lat: -0.5, lon: 3.6, color: '#ffb020' },
      { label: '美术', cat: '美术', lat: 0.25, lon: 4.7, color: '#ff5c93' },
      { label: 'Web', cat: 'Web', lat: -0.15, lon: 5.5, color: '#6ba3ff' }
    ];

    // Precompute sphere wireframe points
    var spherePts = [];
    var latSteps = 7, lonSteps = 14;
    for (var i = 0; i <= latSteps; i++) {
      var phi = (Math.PI * i) / latSteps;
      for (var j = 0; j < lonSteps; j++) {
        var theta = (2 * Math.PI * j) / lonSteps;
        spherePts.push({
          x: Math.sin(phi) * Math.cos(theta),
          y: Math.cos(phi),
          z: Math.sin(phi) * Math.sin(theta),
          lat: i,
          lon: j
        });
      }
    }

    function resize() {
      var rect = canvas.getBoundingClientRect();
      W = rect.width || 360;
      H = rect.height || 320;
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function project(x, y, z, scale) {
      var cy = Math.cos(rotY), sy = Math.sin(rotY);
      var cx = Math.cos(rotX), sx = Math.sin(rotX);
      var x1 = x * cy - z * sy;
      var z1 = x * sy + z * cy;
      var y2 = y * cx - z1 * sx;
      var z2 = y * sx + z1 * cx;
      var fov = 3.2;
      var p = fov / (fov + z2);
      return {
        x: W / 2 + x1 * scale * p,
        y: H / 2 + y2 * scale * p,
        z: z2,
        p: p
      };
    }

    function setReadout(txt) {
      if (readout) readout.textContent = txt;
    }

    modeBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var m = btn.getAttribute('data-holo-mode');
        if (m === 'pulse') {
          pulseWave = 1.0;
          cosmosAPI.triggerWarp();
          setReadout('SIGNAL PULSE EMITTED');
          return;
        }
        mode = m;
        modeBtns.forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        setReadout('MODE: ' + m.toUpperCase() + ' · 6 NODES');
        audio.hover();
      });
    });

    canvas.addEventListener('pointerdown', function (e) {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
    });

    canvas.addEventListener('pointermove', function (e) {
      var rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      if (dragging) {
        var dx = e.clientX - lastX;
        var dy = e.clientY - lastY;
        velY = dx * 0.008;
        velX = dy * 0.008;
        rotY += velY;
        rotX += velX;
        lastX = e.clientX;
        lastY = e.clientY;
      }
    });

    canvas.addEventListener('pointerup', function (e) {
      var moved = Math.hypot(e.clientX - lastX, e.clientY - lastY);
      dragging = false;
      if (moved < 5 && hoveredSat && window.NHIL && window.NHIL.filterByCategory) {
        window.NHIL.filterByCategory(hoveredSat.cat);
        audio.click();
      }
    });

    canvas.addEventListener('pointerleave', function () {
      dragging = false;
      pointer.x = -999;
      pointer.y = -999;
    });

    window.addEventListener('resize', resize);
    resize();

    var tick = 0;
    function render() {
      if (document.hidden) {
        requestAnimationFrame(render);
        return;
      }
      ctx.clearRect(0, 0, W, H);
      tick += 0.018;
      pulseWave *= 0.94;

      if (!dragging && !reduceMotion) {
        var speed = mode === 'warp' ? 0.024 : mode === 'matrix' ? 0.009 : 0.0055;
        rotY += velY * 0.9 + speed * 0.1;
        rotX += velX * 0.9;
        velY += (speed - velY) * 0.04;
        velX += (0.0012 * Math.sin(tick) - velX) * 0.04;
      }

      var radius = Math.min(W, H) * (0.31 + pulseWave * 0.06);
      var dark = isDark();
      var primary = dark ? '#38e8ff' : '#0066cc';
      var secondary = dark ? '#9d5cff' : '#6b38d4';

      // Ambient core glow
      var grad = ctx.createRadialGradient(W / 2, H / 2, 4, W / 2, H / 2, radius * 1.45);
      grad.addColorStop(0, dark ? 'rgba(56,232,255,0.22)' : 'rgba(0,102,204,0.16)');
      grad.addColorStop(0.55, dark ? 'rgba(157,92,255,0.08)' : 'rgba(107,56,212,0.05)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, radius * 1.45, 0, Math.PI * 2);
      ctx.fill();

      // Geodesic sphere vertices / lines
      var projected = spherePts.map(function (pt) {
        var wobble = mode === 'matrix' ? 1 + Math.sin(tick * 3 + pt.lat + pt.lon) * 0.08 : 1;
        return project(pt.x * wobble, pt.y * wobble, pt.z * wobble, radius);
      });

      ctx.lineWidth = mode === 'warp' ? 1.1 : 0.7;
      for (var i = 0; i < projected.length; i++) {
        var a = projected[i];
        var nextLon = projected[Math.floor(i / lonSteps) * lonSteps + ((i + 1) % lonSteps)];
        if (nextLon) {
          var alpha = Math.max(0.06, (1 - (a.z + nextLon.z) * 0.4) * (dark ? 0.36 : 0.25));
          ctx.strokeStyle = dark ? 'rgba(56,232,255,' + alpha.toFixed(2) + ')' : 'rgba(0,102,204,' + alpha.toFixed(2) + ')';
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(nextLon.x, nextLon.y);
          ctx.stroke();
        }
        if (i + lonSteps < projected.length) {
          var nextLat = projected[i + lonSteps];
          var alpha2 = Math.max(0.05, (1 - (a.z + nextLat.z) * 0.4) * (dark ? 0.28 : 0.2));
          ctx.strokeStyle = dark ? 'rgba(157,92,255,' + alpha2.toFixed(2) + ')' : 'rgba(107,56,212,' + alpha2.toFixed(2) + ')';
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(nextLat.x, nextLat.y);
          ctx.stroke();
        }
      }

      // 3 gyroscopic orbital rings
      [0.45, -0.7, 1.15].forEach(function (tilt, idx) {
        ctx.beginPath();
        var rr = radius * (1.2 + idx * 0.14);
        for (var k = 0; k <= 64; k++) {
          var ang = (k / 64) * Math.PI * 2 + tick * (idx % 2 === 0 ? 1 : -1) * 0.4;
          var rx = Math.cos(ang);
          var ry = Math.sin(ang) * Math.sin(tilt);
          var rz = Math.sin(ang) * Math.cos(tilt);
          var pr = project(rx, ry, rz, rr);
          if (k === 0) ctx.moveTo(pr.x, pr.y);
          else ctx.lineTo(pr.x, pr.y);
        }
        ctx.strokeStyle = idx === 1 ? secondary : primary;
        ctx.globalAlpha = 0.28 + pulseWave * 0.35;
        ctx.lineWidth = idx === 0 ? 1.4 : 0.9;
        ctx.stroke();
        ctx.globalAlpha = 1;
      });

      // Satellites
      hoveredSat = null;
      satellites.forEach(function (sat, idx) {
        var ang = sat.lon + tick * 0.35 * (mode === 'warp' ? 2.4 : 1);
        var sr = radius * 1.32;
        var sx = Math.cos(sat.lat) * Math.cos(ang);
        var sy = Math.sin(sat.lat) + Math.sin(tick + idx) * 0.05;
        var sz = Math.cos(sat.lat) * Math.sin(ang);
        var pr = project(sx, sy, sz, sr);
        var dist = Math.hypot(pointer.x - pr.x, pointer.y - pr.y);
        var isHover = dist < 24;
        if (isHover) hoveredSat = sat;

        // Node dot
        ctx.beginPath();
        ctx.fillStyle = sat.color;
        ctx.arc(pr.x, pr.y, (isHover ? 7 : 4.5) * pr.p, 0, Math.PI * 2);
        ctx.fill();

        // Halo
        if (isHover) {
          ctx.beginPath();
          ctx.strokeStyle = sat.color;
          ctx.lineWidth = 1.5;
          ctx.arc(pr.x, pr.y, 13 * pr.p, 0, Math.PI * 2);
          ctx.stroke();
          setReadout('TARGET: ' + sat.label + ' [CLICK TO FILTER]');
        }

        // Label
        ctx.font = '600 ' + Math.round(11 * pr.p + 2) + 'px "JetBrains Mono", "Noto Sans SC", monospace';
        ctx.fillStyle = dark ? '#e8f2ff' : '#0b1628';
        ctx.globalAlpha = Math.max(0.35, 1 - pr.z * 0.45);
        ctx.fillText(sat.label, pr.x + 10, pr.y + 4);
        ctx.globalAlpha = 1;
      });

      // Pulse shock ring
      if (pulseWave > 0.03) {
        ctx.beginPath();
        ctx.strokeStyle = primary;
        ctx.globalAlpha = pulseWave;
        ctx.lineWidth = 2;
        ctx.arc(W / 2, H / 2, radius * (1.8 - pulseWave * 0.9), 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      requestAnimationFrame(render);
    }

    requestAnimationFrame(render);
  }

  // ============ 5. 3D TILT, SPOTLIGHT & MAGNETIC BUTTONS ============
  function initSpatialCards() {
    if (!finePointer || reduceMotion) return;

    var cards = document.querySelectorAll('.holo-card');
    cards.forEach(function (card) {
      if (!card.querySelector('.holo-spotlight')) {
        var spot = document.createElement('div');
        spot.className = 'holo-spotlight';
        spot.setAttribute('aria-hidden', 'true');
        card.insertBefore(spot, card.firstChild);
      }
      var maxTilt = parseFloat(card.getAttribute('data-tilt-max') || '5');
      card.addEventListener('pointermove', function (e) {
        var rect = card.getBoundingClientRect();
        var x = e.clientX - rect.left;
        var y = e.clientY - rect.top;
        var px = x / rect.width;
        var py = y / rect.height;
        card.style.setProperty('--mx', x.toFixed(1) + 'px');
        card.style.setProperty('--my', y.toFixed(1) + 'px');
        card.style.setProperty('--rx', ((0.5 - py) * maxTilt * 2).toFixed(2) + 'deg');
        card.style.setProperty('--ry', ((px - 0.5) * maxTilt * 2).toFixed(2) + 'deg');
      });
      card.addEventListener('pointerleave', function () {
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });
    });

    var mags = document.querySelectorAll('.magnetic-btn');
    mags.forEach(function (btn) {
      btn.addEventListener('pointermove', function (e) {
        var rect = btn.getBoundingClientRect();
        var dx = (e.clientX - (rect.left + rect.width / 2)) * 0.22;
        var dy = (e.clientY - (rect.top + rect.height / 2)) * 0.22;
        btn.style.transform = 'translate(' + dx.toFixed(1) + 'px, ' + dy.toFixed(1) + 'px)';
      });
      btn.addEventListener('pointerleave', function () {
        btn.style.transform = '';
      });
      btn.addEventListener('pointerenter', function () { audio.hover(); });
    });
  }

  // ============ 6. CYBER TEXT SCRAMBLE ============
  function initTextScramble() {
    var chars = '01ABCDEF#%*/<>_';
    var items = document.querySelectorAll('[data-scramble]');
    items.forEach(function (el) {
      var target = el.querySelector('.nav-label') || el;
      var original = el.getAttribute('data-scramble') || target.textContent;
      var timer = null;
      el.addEventListener('pointerenter', function () {
        audio.hover();
        if (reduceMotion) return;
        clearInterval(timer);
        var frame = 0;
        timer = setInterval(function () {
          var out = '';
          for (var i = 0; i < original.length; i++) {
            if (i < frame / 2) out += original[i];
            else out += chars[Math.floor(Math.random() * chars.length)];
          }
          target.textContent = out;
          frame++;
          if (frame > original.length * 2) {
            target.textContent = original;
            clearInterval(timer);
          }
        }, 28);
      });
    });
  }

  // ============ 7. INTERACTIVE FORCE-DIRECTED KNOWLEDGE GRAPH ============
  function initKnowledgeGraph() {
    var canvas = document.getElementById('knowledge-graph-canvas');
    if (!canvas || !siteData.posts.length) return;
    var ctx = canvas.getContext('2d');
    var tooltip = document.getElementById('graph-tooltip');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = 0, H = 0;

    var nodes = [];
    var edges = [];
    var nodeMap = {};
    var dragged = null;
    var hovered = null;
    var pointer = { x: -999, y: -999 };
    var downPos = { x: 0, y: 0 };

    function buildGraph() {
      nodes = [];
      edges = [];
      nodeMap = {};

      siteData.categories.forEach(function (cat, idx) {
        var ang = (idx / Math.max(1, siteData.categories.length)) * Math.PI * 2;
        var n = {
          id: 'cat:' + cat.name,
          type: 'cat',
          label: cat.name,
          count: cat.count,
          r: 13 + Math.min(10, cat.count * 1.1),
          x: W / 2 + Math.cos(ang) * Math.min(W, H) * 0.25,
          y: H / 2 + Math.sin(ang) * Math.min(W, H) * 0.25,
          vx: 0,
          vy: 0
        };
        nodes.push(n);
        nodeMap[n.id] = n;
      });

      var topTags = siteData.tags.slice().sort(function (a, b) { return b.count - a.count; }).slice(0, 10);
      topTags.forEach(function (tag, idx) {
        var ang = (idx / Math.max(1, topTags.length)) * Math.PI * 2 + 0.3;
        var n = {
          id: 'tag:' + tag.name,
          type: 'tag',
          label: '#' + tag.name,
          count: tag.count,
          r: 6 + Math.min(5, tag.count * 0.6),
          x: W / 2 + Math.cos(ang) * Math.min(W, H) * 0.4,
          y: H / 2 + Math.sin(ang) * Math.min(W, H) * 0.4,
          vx: 0,
          vy: 0
        };
        nodes.push(n);
        nodeMap[n.id] = n;
      });

      siteData.posts.forEach(function (post) {
        var pNode = {
          id: 'post:' + post.id,
          type: 'post',
          label: post.title,
          url: post.url,
          date: post.date,
          cat: post.category,
          r: 6.5,
          x: W / 2 + (Math.random() - 0.5) * W * 0.5,
          y: H / 2 + (Math.random() - 0.5) * H * 0.5,
          vx: 0,
          vy: 0
        };
        nodes.push(pNode);
        nodeMap[pNode.id] = pNode;
        var cNode = nodeMap['cat:' + post.category];
        if (cNode) edges.push({ a: pNode, b: cNode });
        (post.tags || []).forEach(function (t) {
          var tNode = nodeMap['tag:' + t];
          if (tNode) edges.push({ a: pNode, b: tNode });
        });
      });
    }

    function resize() {
      var rect = canvas.getBoundingClientRect();
      W = rect.width || 800;
      H = rect.height || 440;
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!nodes.length) buildGraph();
    }

    function impulse() {
      nodes.forEach(function (n) {
        n.vx += (Math.random() - 0.5) * 14;
        n.vy += (Math.random() - 0.5) * 14;
      });
      audio.pulse();
    }

    document.querySelectorAll('[data-graph-action]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var act = btn.getAttribute('data-graph-action');
        if (act === 'reset') buildGraph();
        if (act === 'pulse') impulse();
      });
    });

    function findNode(x, y) {
      for (var i = nodes.length - 1; i >= 0; i--) {
        var n = nodes[i];
        if (Math.hypot(x - n.x, y - n.y) <= n.r + 6) return n;
      }
      return null;
    }

    canvas.addEventListener('pointerdown', function (e) {
      var rect = canvas.getBoundingClientRect();
      var x = e.clientX - rect.left;
      var y = e.clientY - rect.top;
      downPos = { x: x, y: y };
      dragged = findNode(x, y);
      if (dragged) canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
    });

    canvas.addEventListener('pointermove', function (e) {
      var rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      if (dragged) {
        dragged.x = pointer.x;
        dragged.y = pointer.y;
        dragged.vx = 0;
        dragged.vy = 0;
      }
      hovered = dragged || findNode(pointer.x, pointer.y);
      if (tooltip) {
        if (hovered) {
          var typeLabel = hovered.type === 'cat' ? 'SECTOR HUB' : hovered.type === 'tag' ? 'SYNAPSE TAG' : 'TRANSMISSION';
          var meta = hovered.type === 'post' ? (hovered.cat + ' · ' + hovered.date + ' · CLICK TO OPEN') : (hovered.count + ' connected');
          tooltip.innerHTML =
            '<div class="graph-tooltip-type">' + typeLabel + '</div>' +
            '<div class="graph-tooltip-title"></div>' +
            '<div class="graph-tooltip-meta">' + meta + '</div>';
          tooltip.querySelector('.graph-tooltip-title').textContent = hovered.label;
          var tx = Math.min(W - 250, Math.max(12, pointer.x + 16));
          var ty = Math.min(H - 90, Math.max(12, pointer.y + 16));
          tooltip.style.left = tx + 'px';
          tooltip.style.top = ty + 'px';
          tooltip.hidden = false;
        } else {
          tooltip.hidden = true;
        }
      }
    });

    canvas.addEventListener('pointerup', function (e) {
      var rect = canvas.getBoundingClientRect();
      var moved = Math.hypot(e.clientX - rect.left - downPos.x, e.clientY - rect.top - downPos.y);
      if (dragged && moved < 5) {
        if (dragged.type === 'post' && dragged.url) {
          window.location.href = dragged.url;
        } else if (dragged.type === 'cat' && window.NHIL && window.NHIL.filterByCategory) {
          window.NHIL.filterByCategory(dragged.label);
        }
      }
      dragged = null;
    });

    canvas.addEventListener('pointerleave', function () {
      hovered = null;
      dragged = null;
      if (tooltip) tooltip.hidden = true;
    });

    window.addEventListener('resize', resize);
    resize();

    function step() {
      if (document.hidden) {
        requestAnimationFrame(step);
        return;
      }

      // Physics
      var cx = W / 2, cy = H / 2;
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        if (n === dragged) continue;
        // Center pull
        n.vx += (cx - n.x) * 0.0045;
        n.vy += (cy - n.y) * 0.0045;
        for (var j = i + 1; j < nodes.length; j++) {
          var m = nodes[j];
          var dx = m.x - n.x;
          var dy = m.y - n.y;
          var d2 = dx * dx + dy * dy + 16;
          var f = 280 / d2;
          var fx = dx * f * 0.08;
          var fy = dy * f * 0.08;
          n.vx -= fx;
          n.vy -= fy;
          if (m !== dragged) {
            m.vx += fx;
            m.vy += fy;
          }
        }
      }

      edges.forEach(function (edge) {
        var dx = edge.b.x - edge.a.x;
        var dy = edge.b.y - edge.a.y;
        var dist = Math.hypot(dx, dy) || 1;
        var ideal = edge.b.type === 'cat' ? 96 : 126;
        var pull = (dist - ideal) * 0.0065;
        var px = (dx / dist) * pull;
        var py = (dy / dist) * pull;
        if (edge.a !== dragged) { edge.a.vx += px; edge.a.vy += py; }
        if (edge.b !== dragged) { edge.b.vx -= px; edge.b.vy -= py; }
      });

      nodes.forEach(function (n) {
        if (n === dragged) return;
        n.vx *= 0.86;
        n.vy *= 0.86;
        var speed = Math.hypot(n.vx, n.vy);
        if (speed > 6) {
          n.vx = (n.vx / speed) * 6;
          n.vy = (n.vy / speed) * 6;
        }
        var pad = n.r + 28;
        n.x = Math.max(pad, Math.min(W - pad, n.x + n.vx));
        n.y = Math.max(pad, Math.min(H - pad, n.y + n.vy));
      });

      // Render
      ctx.clearRect(0, 0, W, H);
      var dark = isDark();

      var activeSet = {};
      if (hovered) {
        activeSet[hovered.id] = true;
        edges.forEach(function (e) {
          if (e.a === hovered) activeSet[e.b.id] = true;
          if (e.b === hovered) activeSet[e.a.id] = true;
        });
      }

      edges.forEach(function (e) {
        var hi = hovered && (e.a === hovered || e.b === hovered);
        ctx.beginPath();
        ctx.moveTo(e.a.x, e.a.y);
        ctx.lineTo(e.b.x, e.b.y);
        ctx.strokeStyle = hi
          ? (dark ? 'rgba(56,232,255,0.85)' : 'rgba(0,102,204,0.85)')
          : (dark ? 'rgba(130,170,220,' + (hovered ? '0.07' : '0.18') + ')' : 'rgba(0,80,160,' + (hovered ? '0.06' : '0.14') + ')');
        ctx.lineWidth = hi ? 1.6 : 0.8;
        ctx.stroke();
      });

      nodes.forEach(function (n) {
        var dim = hovered && !activeSet[n.id];
        ctx.globalAlpha = dim ? 0.25 : 1;
        var col = n.type === 'cat' ? (dark ? '#38e8ff' : '#0066cc')
                : n.type === 'tag' ? (dark ? '#2ef2a2' : '#008a5c')
                : (dark ? '#9d5cff' : '#6b38d4');
        ctx.beginPath();
        ctx.fillStyle = col;
        ctx.arc(n.x, n.y, n === hovered ? n.r + 3 : n.r, 0, Math.PI * 2);
        ctx.fill();

        if (n.type === 'cat' || n === hovered || (hovered && activeSet[n.id])) {
          ctx.font = (n.type === 'cat' ? '600 12px' : '500 10.5px') + ' "JetBrains Mono", "Noto Sans SC", monospace';
          ctx.fillStyle = dark ? '#e8f2ff' : '#0b1628';
          ctx.textAlign = 'center';
          ctx.fillText(n.label, n.x, n.y - n.r - 6);
        }
        ctx.globalAlpha = 1;
      });

      requestAnimationFrame(step);
    }

    requestAnimationFrame(step);
  }

  // ============ 8. COMMAND PALETTE & NHIL-OS TERMINAL ============
  function initTerminalAndPalette() {
    // Global warp buttons
    document.querySelectorAll('[data-trigger-warp]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        cosmosAPI.triggerWarp();
      });
    });

    // Audio toggle button
    document.querySelectorAll('[data-audio-toggle]').forEach(function (btn) {
      btn.addEventListener('click', audio.toggle);
    });

    // Command palette
    var palette = document.getElementById('cmd-palette');
    var cmdInput = document.getElementById('cmd-input');
    var cmdResults = document.getElementById('cmd-results');
    var cmdCount = document.querySelector('[data-cmd-count]');
    var selIdx = 0;
    var currentItems = [];

    function openPalette() {
      if (!palette) return;
      palette.hidden = false;
      renderPalette('');
      if (cmdInput) {
        cmdInput.value = '';
        setTimeout(function () { cmdInput.focus(); }, 20);
      }
      audio.hover();
    }

    function closePalette() {
      if (!palette) return;
      palette.hidden = true;
    }

    function renderPalette(q) {
      if (!cmdResults) return;
      var query = (q || '').trim().toLowerCase();
      currentItems = siteData.posts.filter(function (p) {
        if (!query) return true;
        var hay = (p.title + ' ' + p.subtitle + ' ' + p.category + ' ' + (p.tags || []).join(' ') + ' ' + p.excerpt).toLowerCase();
        return hay.indexOf(query) !== -1;
      }).slice(0, 14);

      if (cmdCount) cmdCount.textContent = currentItems.length + ' MATCHING TRANSMISSIONS';
      selIdx = 0;
      cmdResults.innerHTML = '';

      if (!currentItems.length) {
        cmdResults.innerHTML = '<div class="cmd-item"><span class="cmd-item-sub">NO SIGNALS MATCHED // 请尝试其他关键词</span></div>';
        return;
      }

      currentItems.forEach(function (p, i) {
        var a = document.createElement('a');
        a.className = 'cmd-item' + (i === 0 ? ' is-selected' : '');
        a.href = p.url;
        a.setAttribute('role', 'option');
        a.innerHTML =
          '<div class="cmd-item-main">' +
            '<span class="cmd-item-title"></span>' +
            '<span class="cmd-item-sub"></span>' +
          '</div>' +
          '<span class="cmd-item-cat"></span>';
        a.querySelector('.cmd-item-title').textContent = p.title;
        a.querySelector('.cmd-item-sub').textContent = p.date + ' · ' + p.minutes + ' min read';
        a.querySelector('.cmd-item-cat').textContent = p.category;
        cmdResults.appendChild(a);
      });
    }

    document.querySelectorAll('[data-cmd-open]').forEach(function (btn) {
      btn.addEventListener('click', openPalette);
    });
    document.querySelectorAll('[data-cmd-close]').forEach(function (btn) {
      btn.addEventListener('click', closePalette);
    });

    document.querySelectorAll('[data-cmd-exec]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cmd = btn.getAttribute('data-cmd-exec');
        if (cmd === 'warp') { cosmosAPI.triggerWarp(); closePalette(); }
        if (cmd === 'theme' && window.NHIL.toggleTheme) { window.NHIL.toggleTheme(); }
        if (cmd === 'audio') { audio.toggle(); }
        if (cmd === 'random' && siteData.posts.length) {
          var rp = siteData.posts[Math.floor(Math.random() * siteData.posts.length)];
          window.location.href = rp.url;
        }
      });
    });

    if (cmdInput) {
      cmdInput.addEventListener('input', function () {
        renderPalette(cmdInput.value);
      });
      cmdInput.addEventListener('keydown', function (e) {
        var nodes = cmdResults.querySelectorAll('.cmd-item[href]');
        if (e.key === 'ArrowDown' && nodes.length) {
          e.preventDefault();
          selIdx = (selIdx + 1) % nodes.length;
        } else if (e.key === 'ArrowUp' && nodes.length) {
          e.preventDefault();
          selIdx = (selIdx - 1 + nodes.length) % nodes.length;
        } else if (e.key === 'Enter' && nodes[selIdx]) {
          e.preventDefault();
          window.location.href = nodes[selIdx].href;
          return;
        } else {
          return;
        }
        nodes.forEach(function (n, idx) { n.classList.toggle('is-selected', idx === selIdx); });
        nodes[selIdx].scrollIntoView({ block: 'nearest' });
      });
    }

    document.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (palette && !palette.hidden) closePalette();
        else openPalette();
      } else if (e.key === 'Escape' && palette && !palette.hidden) {
        closePalette();
      }
    });

    // Embedded NHIL-OS Terminal (Home page)
    var termForm = document.getElementById('terminal-form');
    var termInput = document.getElementById('terminal-input');
    var termOut = document.getElementById('terminal-output');
    if (!termForm || !termInput || !termOut) return;

    function printLine(html, cls) {
      var div = document.createElement('div');
      div.className = 'term-line ' + (cls || '');
      div.innerHTML = html;
      termOut.appendChild(div);
      termOut.scrollTop = termOut.scrollHeight;
    }

    function escapeHtml(str) {
      return String(str).replace(/[&<>"']/g, function (m) {
        return { '&': '&amp;', '&lt;': '&lt;', '&gt;': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
      });
    }

    function execTerm(raw) {
      var cmd = (raw || '').trim();
      if (!cmd) return;
      printLine('<span class="term-ok">guest@nhil:~$</span> ' + escapeHtml(cmd));
      var parts = cmd.split(/\s+/);
      var verb = parts[0].toLowerCase();
      var arg = parts.slice(1).join(' ');

      if (verb === 'help') {
        printLine('Available commands:', 'term-sys');
        printLine('  <span class="term-hl">whoami</span>      — Operator dossier summary');
        printLine('  <span class="term-hl">stats</span>       — Archive telemetry &amp; sector counts');
        printLine('  <span class="term-hl">latest</span>      — List 5 newest transmissions');
        printLine('  <span class="term-hl">random</span>      — Jump to a random post');
        printLine('  <span class="term-hl">search &lt;q&gt;</span>  — Search archive titles &amp; tags');
        printLine('  <span class="term-hl">warp</span>        — Engage cosmic warp pulse');
        printLine('  <span class="term-hl">theme</span>       — Toggle Dark / Light laboratory mode');
        printLine('  <span class="term-hl">audio</span>       — Toggle Web Audio sci-fi SFX');
        printLine('  <span class="term-hl">clear</span>       — Clear terminal buffer');
      } else if (verb === 'whoami') {
        printLine(escapeHtml(siteData.author) + ' // Builder, Algorithm Learner, Sci-Fi &amp; Mystery Writer.', 'term-ok');
        printLine('Core motto: No Human is Limited — Stay curious, keep coding.', 'term-dim');
      } else if (verb === 'stats') {
        printLine('TOTAL TRANSMISSIONS: ' + siteData.posts.length + ' | SECTORS: ' + siteData.categories.length + ' | TAGS: ' + siteData.tags.length, 'term-sys');
        var cats = siteData.categories.map(function (c) { return escapeHtml(c.name) + '(' + c.count + ')'; }).join(' · ');
        printLine('SECTORS: ' + cats, 'term-dim');
      } else if (verb === 'latest') {
        siteData.posts.slice(0, 5).forEach(function (p) {
          printLine('[' + escapeHtml(p.date) + '] <a class="term-link" href="' + escapeHtml(p.url) + '">' + escapeHtml(p.title) + '</a>');
        });
      } else if (verb === 'random') {
        if (siteData.posts.length) {
          var rp = siteData.posts[Math.floor(Math.random() * siteData.posts.length)];
          printLine('Jumping to: ' + escapeHtml(rp.title) + '...', 'term-ok');
          setTimeout(function () { window.location.href = rp.url; }, 450);
        }
      } else if (verb === 'search') {
        if (!arg) {
          printLine('Usage: search <keyword>', 'term-err');
        } else {
          var matches = siteData.posts.filter(function (p) {
            return (p.title + ' ' + p.category + ' ' + (p.tags || []).join(' ')).toLowerCase().indexOf(arg.toLowerCase()) !== -1;
          });
          if (!matches.length) printLine('No matches for "' + escapeHtml(arg) + '".', 'term-err');
          matches.slice(0, 6).forEach(function (p) {
            printLine('→ <a class="term-link" href="' + escapeHtml(p.url) + '">' + escapeHtml(p.title) + '</a> <span class="term-dim">[' + escapeHtml(p.category) + ']</span>');
          });
        }
      } else if (verb === 'warp') {
        cosmosAPI.triggerWarp();
        printLine('WARP PULSE ENGAGED // Starfield impulse dispatched.', 'term-ok');
      } else if (verb === 'theme') {
        var next = window.NHIL.toggleTheme ? window.NHIL.toggleTheme() : 'dark';
        printLine('Theme switched to: ' + next.toUpperCase(), 'term-sys');
      } else if (verb === 'audio') {
        var on = audio.toggle();
        printLine('Audio synthesizer: ' + (on ? 'ONLINE' : 'MUTED'), 'term-sys');
      } else if (verb === 'clear') {
        termOut.innerHTML = '';
        printLine('Buffer cleared.', 'term-dim');
      } else {
        printLine('Unknown command: ' + escapeHtml(verb) + '. Type <span class="term-hl">help</span>.', 'term-err');
      }
    }

    termForm.addEventListener('submit', function (e) {
      e.preventDefault();
      execTerm(termInput.value);
      termInput.value = '';
    });

    document.querySelectorAll('[data-term-cmd]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        execTerm(btn.getAttribute('data-term-cmd'));
      });
    });
  }

  function boot() {
    initHudCursor();
    initCosmosCanvas();
    initHoloCore();
    initSpatialCards();
    initTextScramble();
    initKnowledgeGraph();
    initTerminalAndPalette();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
