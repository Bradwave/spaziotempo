/* The hourglass that drives time in the map. Three ways of handling it, to compare:
   gira    it turns: a tap stops it on its side, another sends time backwards, another forwards again
   dondola it rocks like a roly-poly toy: push it right to hurry, left to go back, let go and it stands up again
   logo    the first one, but it is the hourglass already in the logo */
const Clessidra = (() => {
    const $ = id => document.getElementById(id);
    const glass = $('clessidra'), logo = $('logo-tempo'), tag = $('tempo-detto');
    const calm = Scena.calm, PI = Math.PI, Q = PI / 2;
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

    let mode = 'gira', on = !calm, held = null, forced = 0, speed = null, spoken = '', until = 0;
    // angle of the glass, its speed and where it is going; the sand lags behind
    let angle = calm ? Q : 0, spin = 0, target = angle, slosh = angle, wave = 0, run = 0;

    /* ---- The glass: outline in its own frame, caps apart ---- */

    const G = { h: 22, w: 15, neck: 2 };
    function outline(c, g = G) {
        c.beginPath();
        c.moveTo(-g.w, -g.h);
        c.bezierCurveTo(-g.w, -g.h * 0.36, -g.neck, -g.h * 0.3, -g.neck, 0);
        c.bezierCurveTo(-g.neck, g.h * 0.3, -g.w, g.h * 0.36, -g.w, g.h);
        c.lineTo(g.w, g.h);
        c.bezierCurveTo(g.w, g.h * 0.36, g.neck, g.h * 0.3, g.neck, 0);
        c.bezierCurveTo(g.neck, -g.h * 0.3, g.w, -g.h * 0.36, g.w, -g.h);
        c.closePath();
    }
    // Points spread evenly in the lower bulb, to know how high its sand reaches at any angle
    const inside = [];
    {
        const c = document.createElement('canvas').getContext('2d');
        outline(c);
        for (let x = -G.w; x <= G.w; x += 1) for (let y = 0.5; y < G.h; y += 1) if (c.isPointInPath(x, y)) inside.push([x, y]);
    }
    const FULL = 0.52;
    function level(side, a) {
        const s = Math.sin(a), k = Math.cos(a), d = inside.map(([x, y]) => x * side * s + y * side * k).sort((p, q) => q - p);
        return d[Math.floor(d.length * FULL)];
    }

    // The sand in both bulbs, with a flat, lazy surface: a dip above, a heap below; `rise` when it climbs back up
    function sand(c, color, down, flow, rise) {
        const s = Math.sin(slosh), k = Math.cos(slosh), upright = Math.abs(Math.cos(angle));
        c.save();
        outline(c);
        c.clip();
        c.fillStyle = color;
        for (const side of [-1, 1]) {
            const h = level(side, slosh), above = side * k < 0, bump = (above ? 3.2 : -3.4) * upright * upright;
            c.save();
            c.beginPath();
            c.rect(-40, side < 0 ? -40 : 0, 80, 40);
            c.clip();
            c.beginPath();
            for (let u = -40; u <= 40; u += 2) {
                const m = h + bump * Math.exp(-u * u / 42);
                c.lineTo(u * k + m * s, -u * s + m * k);
            }
            c.lineTo(40 * k + 60 * s, -40 * s + 60 * k);
            c.lineTo(-40 * k + 60 * s, 40 * s + 60 * k);
            c.fill();
            c.restore();
        }
        // the thread through the neck
        if (flow > 0.03 && upright > 0.35) {
            c.strokeStyle = color;
            c.lineWidth = 1.7;
            c.lineCap = 'round';
            c.setLineDash([2.6, 2.6]);
            c.lineDashOffset = -run * down * (rise ? -1 : 1);
            c.globalAlpha = clamp(flow * 2, 0, 1);
            c.beginPath();
            c.moveTo(0, -5 * down);
            c.lineTo(0, G.h * down);
            c.stroke();
        }
        c.restore();
    }

    /* ---- Drawing ---- */

    function sheet(canvas, w, h) {
        const dpr = window.devicePixelRatio || 1, c = canvas.getContext('2d');
        if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        c.clearRect(0, 0, w, h);
        return c;
    }
    const RED = '#C22A12', SAND = '#D9573F', LINE = '#4b3a33';

    function drawGlass() {
        const c = sheet(glass.firstElementChild, 150, 96), rock = mode === 'dondola';
        c.lineJoin = 'round';
        // it stands on the ground line and rolls on its round foot
        if (rock) { c.translate(75 + angle * 17, 71); c.rotate(angle); c.translate(0, -26); }
        else { c.translate(75, 48); c.rotate(angle); }
        const caps = () => {
            c.beginPath();
            c.rect(-18, -G.h - 5, 36, 5);
            if (rock) { c.moveTo(18, G.h); c.arc(0, G.h, 18, 0, PI); c.closePath(); }
            else c.rect(-18, G.h, 36, 5);
        };
        // a white edge all around, like the signs
        c.strokeStyle = c.fillStyle = '#fff';
        c.lineWidth = 5;
        outline(c); c.stroke(); c.fill();
        caps(); c.lineWidth = 3; c.stroke();
        sand(c, SAND, Math.cos(angle) < 0 ? -1 : 1, Math.abs(speed), rock && speed < 0);
        outline(c);
        c.lineWidth = 1.5;
        c.strokeStyle = LINE;
        c.stroke();
        caps();
        c.fillStyle = RED;
        c.fill();
    }
    function drawLogo() {
        const c = sheet(logo.firstElementChild, 24, 24);
        c.fillStyle = getComputedStyle(logo).getPropertyValue('--accent');
        c.fillRect(0, 0, 24, 24);
        c.translate(12, 12);
        c.rotate(angle);
        c.scale(0.39, 0.39);
        sand(c, '#fff', Math.cos(angle) < 0 ? -1 : 1, Math.abs(speed), false);
        c.strokeStyle = '#fff';
        c.lineWidth = 4.2;
        c.lineJoin = 'round';
        outline(c);
        c.stroke();
    }

    /* ---- Moving ---- */

    const LEAN = 0.95;
    function step(dt) {
        if (mode === 'dondola') {
            const goal = held?.moving ? LEAN * Math.tanh((held.x - held.from) / 52) : forced ? -LEAN : 0;
            spin += ((goal - angle) * (held?.moving || forced ? 260 : 120) - spin * (held?.moving || forced ? 26 : 7)) * dt;
            angle += spin * dt;
            if (calm && !held) angle = goal;
        } else if (!held?.moving) {
            const goal = forced ? forced : target;
            spin += ((goal - angle) * 70 - spin * 12) * dt;
            angle += spin * dt;
            if (calm) { angle = goal; spin = 0; }
        }
        const pull = Math.sin(angle - slosh) * 90 - wave * 7;
        wave += pull * dt;
        slosh += wave * dt;
        if (calm) slosh = angle;
        run += Math.abs(speed || 0) * 24 * dt;
    }
    function reading() {
        if (mode === 'dondola') {
            if (!on && !held?.moving && !forced) return 0;
            const k = clamp(angle / LEAN, -1, 1), v = k > 0 ? 1 + 2 * k : 1 + 4 * k;
            // left alone it wobbles, but the map hardly notices
            return Math.abs(k) < 0.07 ? 1 : held || forced ? v : clamp(v, 0.6, 1.4);
        }
        const k = Math.cos(angle);
        return (Math.abs(k) < 0.06 ? 0 : Math.abs(k) > 0.97 ? Math.sign(k) : k) * (forced ? 3 : 1);
    }
    // In words, and only when time is not running as usual
    const words = v => Math.abs(v) < 0.12 ? 'fermo' : v < 0 ? 'indietro' : v > 1.15 ? 'più veloce' : v < 0.85 ? 'più lento' : 'avanti';
    function tell() {
        const w = held?.moving || forced ? words(speed) : mode === 'dondola' ? (on ? 'avanti' : 'fermo') : words(Math.cos(target));
        if (w !== spoken) {
            until = spoken ? performance.now() + 1100 : 0;
            spoken = w;
            tag.textContent = w;
            const el = mode === 'logo' ? logo : glass, next = mode === 'dondola' ? (w === 'fermo' ? 'Fai ripartire il tempo' : 'Ferma il tempo') : { avanti: 'Ferma il tempo', fermo: 'Manda indietro il tempo' }[w] || 'Rimanda avanti il tempo';
            el.title = next;
            el.setAttribute('aria-label', 'Il tempo nella mappa: ' + w + '. ' + next);
        }
        tag.hidden = w === 'avanti' && performance.now() > until;
        tag.classList.toggle('indietro', w === 'indietro');
    }

    let before = 0;
    Scena.eachFrame(() => {
        const now = performance.now(), dt = Math.min(0.04, (now - before) / 1000 || 0.016);
        before = now;
        for (let i = 0; i < 4; i++) step(dt / 4);
        speed = reading();
        Scena.speed = speed;
        tell();
        mode === 'logo' ? drawLogo() : drawGlass();
    });

    /* ---- Hands on it ---- */

    // Always the same way round: running, on its side, upside down, and up again
    function next() {
        if (mode === 'dondola') { on = !on; if (!calm) spin += on ? 2.6 : -1.6; return; }
        const at = ((Math.round(target / Q) % 4) + 4) % 4;
        target = Math.round(target / Q) * Q + (at === 2 ? PI : Q);
    }
    function lie() {
        if (mode === 'dondola') return next();
        target = Math.abs(Math.cos(target)) < 0.1 ? Math.round((target - Q) / PI) * PI : Math.round(target / Q) * Q + Q;
        if (Math.cos(target) < -0.5) target += PI;
    }
    const aim = e => { const r = glass.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); };
    glass.addEventListener('pointerdown', e => {
        if (e.button) return;
        e.stopPropagation();
        glass.setPointerCapture(e.pointerId);
        held = { id: e.pointerId, from: e.clientX, y: e.clientY, x: e.clientX, at: aim(e), moving: false };
    });
    glass.addEventListener('pointermove', e => {
        if (!held || e.pointerId !== held.id) return;
        held.x = e.clientX;
        if (!held.moving && Math.hypot(e.clientX - held.from, e.clientY - held.y) > 6) { held.moving = true; held.at = aim(e); spin = 0; }
        if (held.moving && mode === 'gira') {
            const at = aim(e), d = at - held.at;
            angle += d - 2 * PI * Math.round(d / (2 * PI));
            held.at = at;
        }
    });
    function release(e) {
        if (!held || e.pointerId !== held.id) return;
        const h = held;
        held = null;
        if (h.moving) { if (mode === 'gira') target = Math.round(angle / Q) * Q; else on = true; }
        else if (e.type === 'pointerup') { next(); h.tapped = true; }
    }
    glass.addEventListener('pointerup', release);
    glass.addEventListener('pointercancel', release);
    // clicks come from the keyboard only: the pointer has already been heard
    glass.addEventListener('click', e => { if (e.detail === 0) next(); });
    logo.addEventListener('click', next);

    function choose(m) {
        mode = m;
        held = null; forced = 0; spin = wave = 0; on = !calm;
        angle = target = slosh = m !== 'dondola' && calm ? Q : 0;
        spoken = '';
        document.body.dataset.clessidra = m;
        (m === 'logo' ? document.querySelector('.topbar') : glass.parentElement).append(tag);
    }
    choose(mode);

    return {
        choose, lie, next,
        // Backwards in a hurry for a while, then as it was
        rewind(ms) {
            if (held) return;
            forced = Math.round(target / (2 * PI)) * 2 * PI + PI;
            setTimeout(() => { forced = 0; }, ms);
        },
        get mode() { return mode; }, get angle() { return angle; }, get speed() { return speed; }
    };
})();
