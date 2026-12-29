/* The hourglass that drives time in the map.
   Its angle is the speed: upright ×1, tilted slower, on its side still, upside down backwards (speed = cos of the angle).
   Tap to turn it over, drag to tilt it, flick to spin it, keep it pressed to make time rush. */
const Clessidra = (() => {
    const box = document.getElementById('clessidra'), canvas = box.querySelector('canvas'), label = box.querySelector('output'), ctx = canvas.getContext('2d');
    const calm = Scena.calm, TAU = Math.PI * 2, Q = Math.PI / 2, RUSH = 3;
    const wrap = a => a - TAU * Math.round(a / TAU);

    let angle = calm ? Q : 0, spin = 0, target = angle;    // target: where it is settling, null while it is held, spinning or left tilted
    let held = null, rush = 1, pressed = false, forced = false, awake = 0, speed = null, shown = null;

    /* ---- Sand: round grains in the frame of the glass, where only gravity turns ---- */

    const HW = 35, HH = 40, NECK = 3, R = 1.9, N = 74, slope = (HW - NECK) / HH, lean = Math.hypot(1, slope);
    const sand = Array.from({ length: N }, (_, i) => {
        const y = (i % 2 ? 1 : -1) * (14 + Math.random() * 22);
        return { x: (Math.random() * 2 - 1) * (Math.abs(y) * slope - 3), y, px: 0, py: 0, vx: 0, vy: 0, size: 1, touch: 0 };
    });
    let pass = 0;

    function walls(g) {
        const over = Math.abs(g.x) - (NECK + slope * Math.abs(g.y) - R * lean);
        if (over > 0) {
            const d = over / lean / lean;
            g.x -= Math.sign(g.x) * d;
            g.y += (g.y < 0 ? -1 : 1) * d * slope;
            g.touch = 1;
        }
        if (Math.abs(g.y) > HH - R) { g.y = Math.sign(g.y) * (HH - R); g.touch = 1; }
    }

    function pour(dt, flow) {
        const gx = Math.sin(angle) * 620, gy = Math.cos(angle) * 620, whirl = Math.min(spin * spin, 60);
        pass = Math.min(1, pass + Math.abs(flow) * 9 * dt);
        for (const g of sand) {
            g.vx += (gx + whirl * g.x) * dt;
            g.vy += (gy + whirl * g.y) * dt;
            const drag = g.touch ? 0.88 : 0.995;
            g.vx *= drag; g.vy *= drag;
            g.px = g.x; g.py = g.y; g.touch = 0;
            g.x += g.vx * dt; g.y += g.vy * dt;
            g.size = Math.min(1, g.size + dt * 6);
        }
        for (let k = 0; k < 5; k++) {
            for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
                const a = sand[i], b = sand[j], dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
                if (d2 >= 4 * R * R || a.py * b.py < 0) continue;
                const d = Math.sqrt(d2) || 0.01, push = (2 * R - d) / d / 2;
                a.x -= dx * push; a.y -= dy * push; b.x += dx * push; b.y += dy * push;
                a.touch = b.touch = 1;
            }
            sand.forEach(walls);
        }
        const down = Math.sign(gy);
        for (const g of sand) {
            if (g.py * g.y <= 0) {
                // one grain at a time through the neck, at the pace of the map
                if (pass >= 1 && g.y * down >= 0 && g.py * down < 0) { pass = 0; g.y = down * 0.6; refill(down); }
                else g.y = (g.py < 0 ? -1 : 1) * 0.01;
            }
            g.vx = (g.x - g.px) / dt; g.vy = (g.y - g.py) / dt;
        }
    }

    // The sand never runs out: when little is left above, a grain comes back from the bottom of the heap
    function refill(down) {
        if (sand.filter(g => g.y * down < 0).length > N * 0.38) return;
        const g = sand.reduce((a, b) => b.y * down > a.y * down ? b : a);
        g.x = (Math.random() * 2 - 1) * HW * 0.5; g.y = -down * (HH - 4);
        g.vx = g.vy = g.size = 0;
    }

    /* ---- Turning ---- */

    // Turn to a given angle by the shortest way, or forwards when it is half a turn
    function settle(a) {
        let d = wrap(a - angle);
        if (d < -Math.PI + 0.01) d += TAU;
        target = angle + d;
        if (calm) { angle = target; spin = 0; }
    }
    const nearest = a => Math.round(a / Q) * Q;
    const flip = () => settle((target ?? angle) + Math.PI);
    const lie = () => settle(Math.abs(Math.cos(target ?? angle)) < 0.05 ? 0 : Q);

    function turn(dt) {
        if (held?.turning) {
            spin += ((angle - held.was) / dt - spin) * Math.min(1, dt * 18);
            held.was = angle;
        } else if (target !== null) {
            spin += ((target - angle) * 130 - spin * 15) * dt;
            angle += spin * dt;
        } else {
            spin *= Math.exp(-dt * 0.9);
            angle += spin * dt;
            // a spin ends standing up, upside down or on its side
            if (Math.abs(spin) > 0.01 && Math.abs(spin) < 3.4) target = nearest(angle + spin * 0.28);
        }
    }

    function gaze() {
        const c = Math.cos(angle);
        return Math.abs(c) < 0.05 ? 0 : Math.abs(c) > 0.985 ? Math.sign(c) : c;
    }

    let before = 0;
    function frame() {
        const now = performance.now(), dt = Math.min(0.05, (now - before) / 1000 || 0.016), steps = 3;
        before = now;
        turn(dt);
        rush += ((pressed || forced ? RUSH : 1) - rush) * Math.min(1, dt * 9);
        if ((pressed || forced) && rush > RUSH - 0.02) rush = RUSH;
        if (!pressed && !forced && rush < 1.02) rush = 1;
        const v = gaze() * rush;
        const deg = Math.round(Math.abs(wrap(angle)) * 180 / Math.PI);
        if (v !== speed || deg !== shown) { speed = v; shown = deg; tell(); }
        for (let i = 0; i < steps; i++) pour(dt / steps, v);
        if (awake && now > awake && !held && Math.abs(spin) < 0.05) { awake = 0; box.classList.remove('sveglia'); }
        draw();
    }

    function tell() {
        Scena.speed = Math.abs(speed) < 0.01 ? 0 : speed;
        const n = x => (x < 0 ? '−' : '') + String(Math.abs(Math.round(x * 10) / 10)).replace('.', ',');
        label.textContent = rush > 1.05 && speed ? (speed < 0 ? '−' : '') + '×' + n(Math.abs(speed)) : `cos ${shown}° = ${n(gaze())}`;
        box.classList.toggle('indietro', speed < -0.01);
        box.setAttribute('aria-valuenow', Math.round(speed * 10) / 10);
        box.setAttribute('aria-valuetext', speed ? (speed < 0 ? 'indietro, ' : '') + 'velocità ' + n(Math.abs(speed)) : 'fermo');
    }

    /* ---- Drawing ---- */

    function draw() {
        const css = canvas.clientWidth, dpr = window.devicePixelRatio || 1, px = Math.round(css * dpr);
        if (!px) return;
        if (canvas.width !== px) canvas.width = canvas.height = px;
        const s = css / 116, style = getComputedStyle(box);
        ctx.setTransform(dpr * s, 0, 0, dpr * s, px / 2, px / 2);
        ctx.clearRect(-60, -60, 120, 120);
        ctx.rotate(angle);
        ctx.fillStyle = style.getPropertyValue('--accent');
        ctx.beginPath();
        for (const g of sand) { ctx.moveTo(g.x, g.y); ctx.arc(g.x, g.y, (R + 0.25) * g.size, 0, TAU); }
        ctx.fill();
        ctx.strokeStyle = style.color;
        ctx.lineWidth = Math.max(2.4, 1.6 / s);
        ctx.lineJoin = 'round';
        const w = ctx.lineWidth / 2, a = HW + w, b = HH + w, c = NECK + w;
        ctx.beginPath();
        ctx.moveTo(-a, -b); ctx.lineTo(a, -b); ctx.lineTo(c, 0); ctx.lineTo(a, b); ctx.lineTo(-a, b); ctx.lineTo(-c, 0); ctx.closePath();
        ctx.stroke();
    }

    /* ---- Hands on it ---- */

    function wake(ms = 1600) { box.classList.add('sveglia'); awake = performance.now() + ms; }
    let used = () => { };

    box.addEventListener('pointerdown', e => {
        if (e.button) return;
        e.stopPropagation();
        box.setPointerCapture(e.pointerId);
        wake();
        const r = canvas.getBoundingClientRect(), c = [r.left + r.width / 2, r.top + r.height / 2];
        // caught by the waist it would not turn: then it swings as if held by the top
        if (Math.hypot(e.clientX - c[0], e.clientY - c[1]) < 16) c[1] = e.clientY + 34;
        held = { id: e.pointerId, c, x: e.clientX, y: e.clientY, at: Math.atan2(e.clientY - c[1], e.clientX - c[0]), turning: false, was: angle, since: performance.now() };
        held.timer = setTimeout(() => { if (held && !held.turning) { pressed = held.long = true; if (navigator.vibrate) navigator.vibrate(12); } }, 280);
    });
    box.addEventListener('pointermove', e => {
        if (!held || e.pointerId !== held.id || held.long) return;
        if (!held.turning) {
            if (Math.hypot(e.clientX - held.x, e.clientY - held.y) < 5) return;
            clearTimeout(held.timer);
            held.turning = true; held.was = angle; spin = 0; target = null;
            used();
        }
        const at = Math.atan2(e.clientY - held.c[1], e.clientX - held.c[0]);
        angle += wrap(at - held.at);
        held.at = at;
    });
    function release(e) {
        if (!held || e.pointerId !== held.id) return;
        const h = held;
        clearTimeout(h.timer);
        held = null; pressed = false;
        wake();
        if (h.turning) {
            spin = calm ? 0 : Math.max(-24, Math.min(24, spin));
            if (Math.abs(spin) > 3.4) target = null;
            else {
                spin = 0;
                // near enough to upright, side or upside down it settles there; otherwise it stays as it was left
                const q = nearest(angle);
                target = Math.abs(q - angle) < 0.26 ? q : angle;
            }
        } else if (!h.long && e.type === 'pointerup') flip();
        used();
    }
    box.addEventListener('pointerup', release);
    box.addEventListener('pointercancel', release);
    box.addEventListener('keydown', e => {
        const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
        if (step) { const a = (target ?? angle) + step * Math.PI / 12; spin = 0; target = a; if (calm) angle = a; }
        else if (e.key === 'Enter' || e.key === ' ') { if (e.repeat) return; flip(); }
        else return;
        e.preventDefault(); e.stopPropagation();
        wake(); used();
    });

    for (let i = 0; i < 260; i++) pour(0.008, 0);
    Scena.eachFrame(frame);

    return {
        lie: () => { wake(); lie(); },
        // Backwards at full tilt for a while, then as it was
        rewind(ms) {
            const was = target ?? angle;
            wake(ms + 1500); forced = true; settle(Math.PI);
            setTimeout(() => { forced = false; if (!held) settle(was); }, ms);
        },
        // A small wobble, to say it can be moved
        wobble() { if (!calm && !held && target !== null) { wake(1500); spin = 5; } },
        onUse(f) { used = f; },
        get angle() { return angle; }, get speed() { return speed; }, get sand() { return sand; }
    };
})();
