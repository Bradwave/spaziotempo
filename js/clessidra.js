/* Time in the map works like the volume of a video: a click on the hourglass stops it or sets it going again,
   and the slider that opens beside it changes its speed: level with it time is still, above it runs, below it goes back.
   The hourglass shows what time is doing: upright it runs, on its side it is still, upside down it goes back. */
const Clessidra = (() => {
    const $ = id => document.getElementById(id);
    const glass = $('b-clessidra'), canvas = glass.querySelector('canvas'), slider = $('scala'), group = glass.parentElement;
    const calm = Scena.calm, PI = Math.PI, Q = PI / 2;
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

    const MOST = 3;
    let want = calm ? 0 : 1, kept = 1, speed = want, forced = false, held = null;
    // the glass turns to where it should be, the sand follows a little late
    let angle = calm ? Q : 0, spin = 0, slosh = angle, wave = 0, run = 0;

    /* ---- Drawing: the line of the other icons, 24 units wide ---- */

    const G = { h: 8, w: 5.6, neck: 0.7 };
    function outline(c) {
        const { h, w, neck } = G;
        c.beginPath();
        c.moveTo(-w, -h);
        c.bezierCurveTo(-w, -h * 0.38, -neck, -h * 0.34, -neck, 0);
        c.bezierCurveTo(-neck, h * 0.34, -w, h * 0.38, -w, h);
        c.lineTo(w, h);
        c.bezierCurveTo(w, h * 0.38, neck, h * 0.34, neck, 0);
        c.bezierCurveTo(neck, -h * 0.34, w, -h * 0.38, w, -h);
        c.closePath();
    }
    // Points spread evenly in the lower bulb, to know how high its sand reaches at any angle
    const inside = [];
    {
        const c = document.createElement('canvas').getContext('2d');
        outline(c);
        for (let x = -G.w; x <= G.w; x += 0.4) for (let y = 0.2; y < G.h; y += 0.4) if (c.isPointInPath(x, y)) inside.push([x, y]);
    }
    function level(side, s, k) {
        const d = inside.map(([x, y]) => side * (x * s + y * k)).sort((p, q) => q - p);
        return d[Math.floor(d.length * 0.5)];
    }
    function draw() {
        const size = canvas.clientWidth, dpr = window.devicePixelRatio || 1, px = Math.round(size * dpr);
        if (!px) return;
        if (canvas.width !== px || canvas.height !== px) canvas.width = canvas.height = px;
        const c = canvas.getContext('2d'), look = getComputedStyle(glass), upright = Math.abs(Math.cos(angle)), down = Math.cos(angle) < 0 ? -1 : 1;
        const s = Math.sin(slosh), k = Math.cos(slosh);
        c.setTransform(px / 24, 0, 0, px / 24, px / 2, px / 2);
        c.clearRect(-12, -12, 24, 24);
        c.rotate(angle);
        c.save();
        outline(c);
        c.clip();
        c.fillStyle = c.strokeStyle = look.getPropertyValue('--accent');
        for (const side of [-1, 1]) {
            const h = level(side, s, k), bump = (side * k < 0 ? 1 : -1.1) * upright * upright;
            c.save();
            c.beginPath();
            c.rect(-12, side < 0 ? -12 : 0, 24, 12);
            c.clip();
            c.beginPath();
            for (let u = -12; u <= 12; u += 1) {
                const m = h + bump * Math.exp(-u * u / 6);
                c.lineTo(u * k + m * s, -u * s + m * k);
            }
            c.lineTo(12 * k + 20 * s, -12 * s + 20 * k);
            c.lineTo(-12 * k + 20 * s, 12 * s + 20 * k);
            c.fill();
            c.restore();
        }
        if (speed && upright > 0.35) {
            c.lineWidth = 0.9;
            c.setLineDash([1.3, 1.1]);
            c.lineDashOffset = -run * down;
            c.beginPath();
            c.moveTo(0, -2 * down);
            c.lineTo(0, G.h * down);
            c.stroke();
        }
        c.restore();
        c.strokeStyle = look.color;
        c.lineWidth = 1.5;
        c.lineJoin = c.lineCap = 'round';
        outline(c);
        c.stroke();
        c.beginPath();
        for (const y of [-G.h, G.h]) { c.moveTo(-G.w - 1.4, y); c.lineTo(G.w + 1.4, y); }
        c.stroke();
    }

    /* ---- Every frame ---- */

    let before = 0;
    Scena.eachFrame(() => {
        const now = performance.now(), dt = Math.min(0.04, (now - before) / 1000 || 0.016), aim = forced ? -MOST : want;
        before = now;
        // speed glides from one value to the next, and the glass turns with it
        speed += (aim - speed) * Math.min(1, dt * 6);
        if (calm || Math.abs(aim - speed) < 0.02) speed = aim;
        const goal = aim > 0 ? 0 : aim < 0 ? PI : Q;
        for (let i = 0; i < 4; i++) {
            const h = dt / 4;
            spin += ((goal - angle) * 90 - spin * 13) * h;
            angle += spin * h;
            wave += (Math.sin(angle - slosh) * 90 - wave * 7) * h;
            slosh += wave * h;
        }
        if (calm) { angle = slosh = goal; spin = wave = 0; }
        run += Math.abs(speed) * 8 * dt;
        Scena.speed = speed;
        draw();
    });

    const thumb = slider.querySelector('b'), fill = slider.querySelector('u'), LONG = 108;       // px from one end to the other
    const place = v => (MOST - v) / (2 * MOST) * LONG;
    // a notch for each whole speed; longer at still, darker at the usual one
    const notches = [3, 2, 1, 0, -1, -2, -3].map(v => {
        const n = document.createElement('i');
        n.style.top = place(v) + 'px';
        if (v === 0) n.className = 'fermo';
        if (v === 1) n.className = 'solito';
        fill.before(n);
        return [n, v];
    });
    function tell() {
        const v = forced ? -MOST : want;
        thumb.style.top = place(v) + 'px';
        fill.style.top = place(Math.max(v, 0)) + 'px';
        fill.style.height = Math.abs(v) / (2 * MOST) * LONG + 'px';
        for (const [n, at] of notches) n.classList.toggle('preso', v > 0 ? at >= 0 && at <= v : v < 0 && at <= 0 && at >= v);
        glass.classList.toggle('indietro', v < 0);
        glass.title = v ? 'Ferma il tempo' : 'Fai scorrere il tempo';
        glass.setAttribute('aria-label', glass.title);
        slider.setAttribute('aria-valuenow', v);
        slider.setAttribute('aria-valuetext', !v ? 'fermo' : (v < 0 ? 'indietro, ' : '') + 'velocità ' + String(Math.abs(v)).replace('.', ','));
    }
    function set(v) {
        v = clamp(Math.round(v * 10) / 10, -MOST, MOST);
        // it holds a little at still and at the usual speed, both ways
        for (const stop of [-1, 0, 1]) if (Math.abs(v - stop) < 0.25) v = stop;
        forced = false;
        want = v;
        if (v) kept = v;
        tell();
    }
    const toggle = () => set(want ? 0 : kept);

    /* ---- Hands on it ---- */

    // With a mouse it is open while the pointer is on it (style.css); under a finger it stays a moment longer
    let rest = 0;
    function show(ms) {
        group.classList.add('in-uso');
        clearTimeout(rest);
        if (ms) rest = setTimeout(() => group.classList.remove('in-uso'), ms);
    }
    group.addEventListener('pointerdown', e => {
        e.stopPropagation();
        if (e.button) return;
        const on = slider.contains(e.target);
        (on ? slider : glass).setPointerCapture(e.pointerId);
        if (forced) set(want);
        held = { id: e.pointerId, y: e.clientY, from: want, on, moved: on };
        show();
        if (on) follow(e);
    });
    // On the slider the speed is where the pointer is; from the hourglass it moves by as much as the pointer does
    function follow(e) {
        if (held.on) {
            const box = slider.getBoundingClientRect();
            set(MOST - (e.clientY - box.top - (box.height - LONG) / 2) / LONG * 2 * MOST);
        } else set(held.from + (held.y - e.clientY) / LONG * 2 * MOST);
    }
    group.addEventListener('pointermove', e => {
        if (!held || e.pointerId !== held.id) return;
        if (Math.abs(held.y - e.clientY) > 6) held.moved = true;
        if (held.moved) follow(e);
    });
    let dragged = false;
    const drop = e => {
        if (!held || e.pointerId !== held.id) return;
        dragged = held.moved;
        held = null;
        show(e.pointerType === 'mouse' ? 1 : 2500);
    };
    group.addEventListener('pointerup', drop);
    group.addEventListener('pointercancel', drop);
    glass.addEventListener('click', e => {
        const skip = dragged && e.detail;
        dragged = false;
        if (!skip) toggle();
    });
    group.addEventListener('keydown', e => {
        const d = { ArrowUp: 0.5, ArrowRight: 0.5, ArrowDown: -0.5, ArrowLeft: -0.5 }[e.key];
        if (!d) return;
        e.preventDefault(); e.stopPropagation();
        set(want + d);
    });
    tell();

    return {
        toggle, set,
        // Backwards in a hurry for a while, then as it was
        rewind(ms) {
            forced = true;
            tell();
            setTimeout(() => { if (forced) { forced = false; tell(); } }, ms);
        },
        get speed() { return speed; }, get angle() { return angle; }
    };
})();
