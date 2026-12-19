(function () {
  'use strict';
  var cv = document.getElementById('c'), x = cv.getContext('2d');
  var GW = 960, GH = 540, D = 1, K = 1, OX = 0, OY = 0;
  var FONT = 'Trebuchet MS, Arial, sans-serif';

  function resize() {
    var w = window.innerWidth, h = window.innerHeight;
    D = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = w * D; cv.height = h * D;
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    K = Math.min(w / GW, h / GH);
    OX = (w - GW * K) / 2; OY = (h - GH * K) / 2;
  }
  window.addEventListener('resize', resize); resize();

  var state = 'title', paused = false, best = 0;
  var score, level, lives, spawnT, fireT, power, inv, shake, flash, ship, bul, ens, pts, pus, overAt = 0;
  var target = { x: 160, y: GH / 2 }, keys = {};
  var bg = [];
  for (var i = 0; i < 70; i++) bg.push({ x: Math.random() * GW, y: Math.random() * GH, s: Math.random() * 2 + .5 });

  function begin() {
    score = 0; level = 1; lives = 3; spawnT = 300; fireT = 0; power = 0; inv = 0; shake = 0; flash = 1500;
    ship = { x: 140, y: GH / 2, r: 15 };
    target = { x: 140, y: GH / 2 };
    bul = []; ens = []; pts = []; pus = [];
    state = 'play'; paused = false;
  }
  function burst(px, py, col, n) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * 6.28, s = Math.random() * 4 + 1;
      pts.push({ x: px, y: py, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: 1, c: col });
    }
  }
  function spawn() {
    var y = 40 + Math.random() * (GH - 80);
    if (Math.random() < .3) {
      ens.push({ k: 'd', x: GW + 40, y: y, base: y, r: 17, vx: -(2.2 + level * .25), hp: 2, t: Math.random() * 6 });
    } else {
      var r = 16 + Math.random() * 20;
      ens.push({ k: 'r', x: GW + 50, y: y, r: r, vx: -(2 + Math.random() * 1.6 + level * .3), vy: (Math.random() - .5) * 1.2, hp: Math.ceil(r / 17), rot: 0, rv: (Math.random() - .5) * .1 });
    }
  }
  function hit(a, b) { var dx = a.x - b.x, dy = a.y - b.y, rr = a.r + b.r; return dx * dx + dy * dy < rr * rr; }
  function endRun() {
    state = 'over'; overAt = performance.now();
    if (score > best) best = score;
  }

  function update(dt) {
    var k = dt / 16.7;
    var sp = .5 * dt;
    if (keys.ArrowLeft || keys.a) target.x -= sp;
    if (keys.ArrowRight || keys.d) target.x += sp;
    if (keys.ArrowUp || keys.w) target.y -= sp;
    if (keys.ArrowDown || keys.s) target.y += sp;
    target.x = Math.max(30, Math.min(GW - 30, target.x));
    target.y = Math.max(30, Math.min(GH - 30, target.y));
    ship.x += (target.x - ship.x) * .25 * k;
    ship.y += (target.y - ship.y) * .25 * k;

    fireT -= dt;
    if (fireT <= 0) {
      bul.push({ x: ship.x + 18, y: ship.y, vx: 11, vy: 0 });
      if (power > 0) {
        bul.push({ x: ship.x + 12, y: ship.y - 8, vx: 10.5, vy: -2 });
        bul.push({ x: ship.x + 12, y: ship.y + 8, vx: 10.5, vy: 2 });
      }
      fireT = power > 0 ? 140 : 200;
    }
    if (power > 0) power -= dt;
    if (inv > 0) inv -= dt;
    if (shake > 0) shake -= dt;
    if (flash > 0) flash -= dt;
    spawnT -= dt;
    if (spawnT <= 0) { spawn(); spawnT = Math.max(280, 900 - level * 75); }

    bul.forEach(function (b) { b.x += b.vx * k; b.y += b.vy * k; });
    bul = bul.filter(function (b) { return b.x < GW + 20 && b.y > -10 && b.y < GH + 10; });
    ens.forEach(function (e) {
      e.x += e.vx * k;
      if (e.k === 'd') { e.t += dt / 260; e.y = e.base + Math.sin(e.t) * 70; }
      else { e.y += e.vy * k; e.rot += e.rv * k; if (e.y < e.r || e.y > GH - e.r) e.vy *= -1; }
    });
    pus.forEach(function (p) { p.x -= 2.2 * k; });

    for (var i = ens.length - 1; i >= 0; i--) {
      var e = ens[i], dead = false;
      for (var j = bul.length - 1; j >= 0; j--) {
        if (hit(e, { x: bul[j].x, y: bul[j].y, r: 4 })) {
          bul.splice(j, 1); e.hp--; burst(e.x, e.y, '#ffffff', 3);
          if (e.hp <= 0) { dead = true; break; }
        }
      }
      if (dead) {
        score += e.k === 'd' ? 30 : 10;
        burst(e.x, e.y, e.k === 'd' ? '#ff5d8f' : '#ffc233', 16);
        if (Math.random() < .1) pus.push({ x: e.x, y: e.y, r: 14 });
        ens.splice(i, 1);
        var nl = 1 + Math.floor(score / 200);
        if (nl > level) { level = nl; flash = 1500; }
        continue;
      }
      if (inv <= 0 && hit(e, { x: ship.x, y: ship.y, r: ship.r - 3 })) {
        ens.splice(i, 1); burst(ship.x, ship.y, '#35f2d0', 26);
        lives--; inv = 1600; shake = 250;
        if (navigator.vibrate) { try { navigator.vibrate(50); } catch (er) {} }
        if (lives <= 0) { endRun(); return; }
        continue;
      }
      if (e.x < -60) ens.splice(i, 1);
    }
    for (var q = pus.length - 1; q >= 0; q--) {
      if (hit(pus[q], ship)) { power = 7000; score += 5; burst(pus[q].x, pus[q].y, '#ffc233', 12); pus.splice(q, 1); }
      else if (pus[q].x < -20) pus.splice(q, 1);
    }
    pts.forEach(function (p) { p.x += p.vx * k; p.y += p.vy * k; p.l -= .025 * k; });
    pts = pts.filter(function (p) { return p.l > 0; });
  }

  function text(s, px, py, size, col, align) {
    x.font = '700 ' + size + 'px ' + FONT; x.textAlign = align || 'center'; x.textBaseline = 'middle';
    x.fillStyle = 'rgba(0,0,0,.45)'; x.fillText(s, px + 2, py + 3);
    x.fillStyle = col; x.fillText(s, px, py);
  }
  function starShape(px, py, r) {
    x.fillStyle = '#ffc233'; x.beginPath();
    for (var i = 0; i < 10; i++) { var a = -1.57 + i * .628, rr = i % 2 ? r * .45 : r; x.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr); }
    x.closePath(); x.fill();
  }
  function drawShip(px, py) {
    x.save(); x.translate(px, py);
    x.fillStyle = '#ffc233'; x.beginPath(); x.moveTo(-16, -6); x.lineTo(-26 - Math.random() * 9, 0); x.lineTo(-16, 6); x.fill();
    x.fillStyle = '#35f2d0'; x.beginPath(); x.moveTo(20, 0); x.lineTo(-16, 16); x.lineTo(-9, 0); x.lineTo(-16, -16); x.closePath(); x.fill();
    x.fillStyle = '#070b1f'; x.beginPath(); x.arc(0, 0, 4, 0, 6.28); x.fill();
    if (power > 0) { x.strokeStyle = 'rgba(255,194,51,.8)'; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, 25, 0, 6.28); x.stroke(); }
    x.restore();
  }

  function draw(tm) {
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.fillStyle = '#070b1f'; x.fillRect(0, 0, cv.width, cv.height);
    x.setTransform(D * K, 0, 0, D * K, OX * D, OY * D);
    x.save();
    x.beginPath(); x.rect(0, 0, GW, GH); x.clip();
    if (state === 'play' && shake > 0) x.translate((Math.random() - .5) * 8, (Math.random() - .5) * 8);
    var g = x.createLinearGradient(0, 0, 0, GH); g.addColorStop(0, '#0a1030'); g.addColorStop(1, '#231a55');
    x.fillStyle = g; x.fillRect(-10, -10, GW + 20, GH + 20);
    bg.forEach(function (s) {
      var xx = ((s.x - tm * .03 * s.s) % GW + GW) % GW;
      x.fillStyle = 'rgba(210,225,255,' + (.25 + s.s * .2) + ')'; x.fillRect(xx, s.y, s.s, s.s);
    });
    if (state !== 'title') {
      pus.forEach(function (p) { starShape(p.x, p.y, p.r); });
      x.fillStyle = '#7dfff0'; bul.forEach(function (b) { x.fillRect(b.x - 8, b.y - 2, 14, 4); });
      ens.forEach(function (e) {
        x.save(); x.translate(e.x, e.y);
        if (e.k === 'r') {
          x.rotate(e.rot); x.fillStyle = '#c98a4b'; x.strokeStyle = '#ffd9a0'; x.lineWidth = 2; x.beginPath();
          for (var i = 0; i < 9; i++) { var a = i * .698, rr = e.r * (i % 2 ? .82 : 1); x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
          x.closePath(); x.fill(); x.stroke();
        } else {
          x.fillStyle = '#ff5d8f'; x.beginPath(); x.moveTo(-e.r, 0); x.lineTo(e.r * .6, -e.r * 1.1); x.lineTo(e.r * .2, 0); x.lineTo(e.r * .6, e.r * 1.1); x.closePath(); x.fill();
          x.fillStyle = '#fff'; x.fillRect(-3, -3, 6, 6);
        }
        x.restore();
      });
      pts.forEach(function (p) { x.globalAlpha = Math.max(p.l, 0); x.fillStyle = p.c; x.fillRect(p.x - 2, p.y - 2, 4, 4); });
      x.globalAlpha = 1;
      if (state === 'play' && !(inv > 0 && Math.floor(tm / 90) % 2)) drawShip(ship.x, ship.y);
      text('Score ' + score, 20, 28, 24, '#ffffff', 'left');
      text('Level ' + level, GW / 2, 28, 24, '#ffc233');
      var hs = ''; for (var h = 0; h < lives; h++) hs += '\u2665 ';
      text(hs, GW - 20, 28, 26, '#ff5d8f', 'right');
      if (state === 'play' && flash > 0) text(level === 1 ? 'Go!' : 'Level ' + level, GW / 2, GH / 2 - 40, 60, '#35f2d0');
    }
    if (state === 'title') {
      text('NEBULA RUSH', GW / 2, 150, 78, '#ffc233');
      text('Blast the rocks and drones. Survive as long as you can.', GW / 2, 235, 26, '#ffffff');
      text('Move: mouse, finger drag, or arrow keys / WASD. Your ship fires by itself.', GW / 2, 280, 20, '#b9c8ea');
      text('Grab the gold stars for triple shots.', GW / 2, 310, 20, '#b9c8ea');
      if (best) text('Best score: ' + best, GW / 2, 355, 24, '#35f2d0');
      if (Math.floor(tm / 500) % 2) text('Click, tap or press Space to play', GW / 2, 430, 32, '#ffffff');
      drawShip(GW / 2 - 240, 150 + Math.sin(tm / 300) * 6);
    }
    if (state === 'over') {
      x.fillStyle = 'rgba(7,11,31,.7)'; x.fillRect(0, 0, GW, GH);
      text('Game over', GW / 2, 170, 70, '#ff5d8f');
      text('Score ' + score + '   Level ' + level, GW / 2, 255, 34, '#ffffff');
      text(score >= best && score > 0 ? 'New best score!' : 'Best score: ' + best, GW / 2, 305, 26, '#35f2d0');
      if (Math.floor(tm / 500) % 2) text('Click, tap or press Space to play again', GW / 2, 400, 28, '#ffc233');
    }
    if (paused) {
      x.fillStyle = 'rgba(7,11,31,.75)'; x.fillRect(0, 0, GW, GH);
      text('Paused', GW / 2, 220, 64, '#ffc233');
      text('Click, tap or press Space to continue', GW / 2, 300, 26, '#ffffff');
    }
    x.restore();
  }

  var last = performance.now();
  function loop(tm) {
    var dt = Math.min(tm - last, 40); last = tm;
    if (state === 'play' && !paused) update(dt);
    draw(tm);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  function setPause() { if (state === 'play') paused = true; }
  document.addEventListener('visibilitychange', function () { if (document.hidden) setPause(); });
  window.addEventListener('blur', setPause);

  function action() {
    if (paused) { paused = false; last = performance.now(); return; }
    if (state === 'title') begin();
    else if (state === 'over' && performance.now() - overAt > 500) begin();
  }
  function toLocal(e) {
    var r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left - OX) / K, y: (e.clientY - r.top - OY) / K };
  }
  function move(e) {
    if (state !== 'play' || paused) return;
    var p = toLocal(e), off = e.pointerType === 'touch' ? 50 : 0;
    target.x = Math.max(30, Math.min(GW - 30, p.x - off));
    target.y = Math.max(30, Math.min(GH - 30, p.y));
  }
  cv.addEventListener('pointerdown', function (e) { e.preventDefault(); action(); move(e); });
  cv.addEventListener('pointermove', move);
  window.addEventListener('keydown', function (e) {
    var key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    keys[key] = true;
    if (key === ' ' || key === 'Enter') { e.preventDefault(); action(); }
    else if (key === 'p' || key === 'Escape') { if (state === 'play') paused = !paused; }
    if (key.indexOf('Arrow') === 0) e.preventDefault();
  });
  window.addEventListener('keyup', function (e) {
    var key = e.key.length === 1 ? e.key.toLowerCase() : e.key; keys[key] = false;
  });
})();
