/* Time in the map is in the hourglass. Drag it up and time hurries; down, it slows, stops and then goes back.
   A tap stops it or sets it going again. It shows what time is doing: upright it runs, on its side it is still,
   upside down it goes back, and the sand falls at the speed of the map. */
const Clessidra = (() => {
    const $ = id => document.getElementById(id);
    const glass = $('b-clessidra'), canvas = glass.querySelector('canvas'), ladder = $('scala');
    const calm = Scena.calm, PI = Math.PI, Q = PI / 2;
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

    const STEPS = [-3, -2, -1, 0, 0.5, 1, 2, 3];
    let want = calm ? 0 : 1, speed = want, forced = false, held = null;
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
        const now = performance.now(), dt = Math.min(0.04, (now - before) / 1000 || 0.016), aim = forced ? -3 : want;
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

    // The ladder beside it, only while it is being used: a notch for each speed, the usual one longer
    const NOTCH = 12, usual = STEPS.indexOf(1);
    const notches = STEPS.map((v, i) => {
        const n = document.createElement('i');
        if (i === usual) n.className = 'solito';
        ladder.append(n);
        return n;
    });
    function tell() {
        const v = forced ? -3 : want, at = STEPS.indexOf(v), base = held ? held.from : at;
        ladder.style.transform = `translateY(${(base - (STEPS.length - 1)) * NOTCH}px)`;
        notches.forEach((n, i) => { n.classList.toggle('ora', i === at); n.style.top = (STEPS.length - 1 - i) * NOTCH + 'px'; });
        glass.classList.toggle('indietro', v < 0);
        glass.setAttribute('aria-valuenow', v);
        glass.setAttribute('aria-valuetext', !v ? 'fermo' : (v < 0 ? 'indietro, ' : '') + 'velocità ' + String(Math.abs(v)).replace('.', ','));
    }
    function set(v) { forced = false; want = v; tell(); }
    const step = d => set(STEPS[clamp(STEPS.indexOf(want) + d, 0, STEPS.length - 1)]);
    // Still, or running as usual
    const toggle = () => set(want ? 0 : 1);

    /* ---- Hands on it ---- */

    let rest = 0;
    function show(ms) {
        glass.classList.add('in-uso');
        clearTimeout(rest);
        if (ms) rest = setTimeout(() => glass.classList.remove('in-uso'), ms);
    }
    glass.addEventListener('pointerdown', e => {
        if (e.button) return;
        e.stopPropagation();
        glass.setPointerCapture(e.pointerId);
        if (forced) set(want);
        held = { id: e.pointerId, y: e.clientY, from: STEPS.indexOf(want), moved: false };
        show();
    });
    glass.addEventListener('pointermove', e => {
        if (!held || e.pointerId !== held.id) return;
        const d = held.y - e.clientY;
        if (Math.abs(d) > 6) held.moved = true;
        if (!held.moved) return;
        const v = STEPS[clamp(held.from + Math.round(d / NOTCH), 0, STEPS.length - 1)];
        if (v !== want) set(v);
    });
    const drop = e => {
        if (!held || e.pointerId !== held.id) return;
        const tapped = !held.moved && e.type === 'pointerup';
        held = null;
        if (tapped) toggle(); else tell();
        show(900);
    };
    glass.addEventListener('pointerup', drop);
    glass.addEventListener('pointercancel', drop);
    // the wheel on it, without zooming the map
    let turned = 0;
    glass.addEventListener('wheel', e => {
        e.preventDefault(); e.stopPropagation();
        turned = Math.sign(turned) === -Math.sign(e.deltaY) ? 0 : turned;
        turned += e.deltaY * (e.deltaMode ? 30 : 1);
        if (Math.abs(turned) < 40) return;
        step(turned < 0 ? 1 : -1);
        turned = 0;
        show(900);
    }, { passive: false });
    glass.addEventListener('keydown', e => {
        const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
        if (d) step(d);
        else if (e.key === 'Enter' || e.key === ' ') { if (!e.repeat) toggle(); }
        else return;
        e.preventDefault(); e.stopPropagation();
        show(900);
    });
    tell();

    return {
        toggle, step,
        // Backwards in a hurry for a while, then as it was
        rewind(ms) {
            forced = true;
            tell();
            setTimeout(() => { if (forced) { forced = false; tell(); } }, ms);
        },
        get speed() { return speed; }, get angle() { return angle; }
    };
})();
