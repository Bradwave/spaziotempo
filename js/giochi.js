// Something to try in each problem. GIOCHI[name](box, done, help) builds it. done(ok, what) hands in what was made;
// `help` is true once the code of the teacher has been used: only then numbers that give the answer away are shown.
const GIOCHI = (() => {
    const RED = 'var(--accent)', BLUE = 'var(--blue)', INK = 'var(--ink)', GREY = 'var(--muted)', GREEN = 'var(--good)';
    const NS = 'http://www.w3.org/2000/svg';
    const num = (v, d = 1) => v.toFixed(d).replace('.', ',').replace('-', '−');
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

    function make(tag, at = {}, parent) {
        const e = document.createElementNS(NS, tag);
        for (const k in at) e.setAttribute(k, at[k]);
        if (parent) parent.append(e);
        return e;
    }
    const set = (e, at) => { for (const k in at) e.setAttribute(k, at[k]); return e; };

    // Title, one line of instructions, a drawing, a row of controls
    function frame(box, title, text, w, h, controls = '') {
        box.innerHTML = `<h3>${title}</h3><p>${text}</p>`;
        const svg = make('svg', { class: 'tavola', viewBox: `0 0 ${w} ${h}` });
        if (h) box.append(svg);
        const bar = document.createElement('div');
        bar.className = 'barra';
        bar.innerHTML = controls;
        box.append(bar);
        const at = e => {
            const r = svg.getBoundingClientRect();
            return [(e.clientX - r.left) / r.width * w, (e.clientY - r.top) / r.height * h];
        };
        const drag = (target, move) => {
            let on = false;
            target.addEventListener('pointerdown', e => { on = true; target.setPointerCapture(e.pointerId); move(...at(e)); e.preventDefault(); });
            target.addEventListener('pointermove', e => { if (on) move(...at(e)); });
            for (const n of ['pointerup', 'pointercancel']) target.addEventListener(n, () => { on = false; });
        };
        return { svg, bar, at, drag, q: s => bar.querySelector(s) };
    }
    const handle = (svg, x, y, color = RED) => {
        const g = make('g', { class: 'maniglia', transform: `translate(${x} ${y})` }, svg);
        make('circle', { r: 20, fill: 'transparent' }, g);
        make('rect', { x: -7, y: -7, width: 14, height: 14, fill: color }, g);
        return g;
    };
    /* ---- The characters of the drawing ----
       Cut out of it and packed in one picture: name: x, y, width, height */

    const CAST = {
        scuola: [0, 0, 224, 262], cavallo: [226, 0, 136, 223], coniglio: [364, 0, 119, 182], orso: [485, 0, 125, 182], contadino: [612, 0, 80, 172],
        cartello: [694, 0, 54, 172], albert: [750, 0, 82, 172], capra: [0, 264, 208, 163], nando: [210, 264, 67, 152], sentiero: [279, 264, 126, 152],
        bagnante: [407, 264, 138, 142], escursionista: [547, 264, 68, 134], mucca0: [617, 264, 175, 132], mucca1: [794, 264, 175, 132], mucca2: [0, 429, 176, 132],
        formica1: [178, 429, 105, 132], persona0: [285, 429, 67, 132], persona1: [354, 429, 61, 130], formica0: [417, 429, 141, 122], persona3: [560, 429, 52, 117],
        persona2: [614, 429, 48, 116], rosa: [664, 429, 99, 99], topolino: [765, 429, 142, 84], gatto: [909, 429, 73, 75], h0: [0, 563, 67, 32], h1: [69, 563, 61, 31],
        tu0: [132, 563, 61, 31], tu1: [195, 563, 61, 31], tu2: [258, 563, 61, 31], h2: [321, 563, 48, 28], h3: [371, 563, 52, 28], capelli: [425, 563, 52, 28]
    };
    const SHEETS = { attori: ['imgs/attori.webp', 1000, 595], figure: ['imgs/figure.webp', 651, 160] };
    const TRAVEL = { blu: [109, 0, 65, 54], strega: [258, 0, 98, 101] };
    // Puts one in a drawing, standing on the origin of its group. `part` keeps only the upper part of it
    function actor(parent, name, tall, { flip = false, part = 1, x = 0, y = 0, kind = '' } = {}) {
        const [u, v, w, h] = CAST[name] || TRAVEL[name], [href, W, H] = SHEETS[CAST[name] ? 'attori' : 'figure'], k = tall / h;
        const g = make('g', { class: 'attore ' + kind }, parent), turn = make('g', flip ? { transform: 'scale(-1 1)' } : {}, g);
        const box = make('svg', { x: x - w * k / 2, y: y - tall, width: w * k, height: tall * part, viewBox: `${u} ${v} ${w} ${h * part}`, preserveAspectRatio: 'none' }, turn);
        make('image', { href, width: W, height: H }, box);
        return g;
    }
    // A whole picture as the stage: one for the day, one for the night
    function stage(svg, name, w, h) {
        for (const [c, f] of [['di-giorno', name], ['di-notte', name + '-notte']]) make('image', { class: c, href: `imgs/quiz/${f}.webp`, width: w, height: h }, svg);
    }
    const stand = (g, x, y, more = '') => set(g, { transform: `translate(${x.toFixed(2)} ${y.toFixed(2)})${more}` });
    // Runs a clock from 0 to end; returns play, stop
    function clock(step) {
        let id = 0, last = 0;
        const stop = () => { cancelAnimationFrame(id); id = 0; };
        const tick = t => { const dt = Math.min(0.05, (t - last) / 1000); last = t; id = requestAnimationFrame(tick); if (step(dt) === false) stop(); };
        return { play: () => { if (id) return; last = performance.now(); id = requestAnimationFrame(tick); }, stop, get on() { return !!id; } };
    }

    /* ---- Two ants on a cube ---- */

    function cubo(box, done, help) {
        const { svg, bar, drag } = help ? frame(box, 'Apri il cubo', 'Due facce distese una accanto all’altra. Trascina il punto in cui la formichina passa dall’una all’altra.', 400, 180, '<button type="button" class="btn">Cammina</button><span>strada: <output></output> cm</span>')
            : frame(box, 'Scegli la strada', 'Trascina il punto in cui la formichina passa da una faccia all’altra.', 400, 190, '<button type="button" class="btn">Cammina</button>');
        const s = 108, x0 = 30, y0 = 52;
        const paint = make('g', { filter: 'url(#mano)' }, svg);
        const net = make('g', help ? {} : { display: 'none' }, svg);
        net.append(paint.cloneNode());
        for (const i of [0, 1]) make('rect', { x: x0 + i * s, y: y0, width: s, height: s, class: 'faccia', fill: i ? '#7DA3A7' : '#A8D2E6', stroke: '#E4EEF3', 'stroke-width': 2.5 }, net.firstChild);
        const flat = make('path', { fill: 'none', stroke: RED, 'stroke-width': 3.5, 'stroke-linecap': 'round' }, net);
        // the same path on the closed cube
        const m = help ? 1 : 1.42, O = help ? [277, 162] : [127, 178], Q = (x, y, z) => [O[0] + (x * 6.4 + z * 3.9) * m, O[1] - (y * 6.4 + z * 3.4) * m];
        const face = (p, fill) => make('path', { d: 'M' + p.map(v => Q(...v).map(n => n.toFixed(1)).join(' ')).join('L') + 'z', class: 'faccia', fill, stroke: '#E4EEF3', 'stroke-width': 2 }, paint);
        face([[0, 0, 0], [10, 0, 0], [10, 10, 0], [0, 10, 0]], '#A8D2E6');
        face([[10, 0, 0], [10, 0, 10], [10, 10, 10], [10, 10, 0]], '#7DA3A7');
        face([[0, 10, 0], [10, 10, 0], [10, 10, 10], [0, 10, 10]], '#D9E0E7');
        const solid = make('path', { fill: 'none', stroke: RED, 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);
        stand(actor(net, 'formica1', 34, { kind: 'scura' }), x0 + 2 * s + 9, y0 + 9);
        stand(actor(svg, 'formica1', 24 * m, { kind: 'scura' }), Q(10, 10, 10)[0] + 7, Q(10, 10, 10)[1] + 7);
        const ants = [actor(net, 'formica0', 32, { kind: 'scura' }), actor(svg, 'formica0', 22 * m, { kind: 'scura' })];
        const h = handle(svg, x0 + s, 0);
        const out = bar.querySelector('output');
        let v = 0;
        // k: how much of the road the ant has walked
        const place = k => {
            const a = Math.hypot(10, v), b = Math.hypot(10, 10 - v), d = k * (a + b), one = d < a, q = one ? d / a : (d - a) / b, step = k % 1 ? Math.abs(Math.sin(d * 2.4)) * 2 : 0;
            stand(ants[0], x0 + s * (one ? q : 1 + q) - 4, y0 + s - (one ? v * q : v + (10 - v) * q) / 10 * s + 3 - step);
            const p = one ? Q(10 * q, v * q, 0) : Q(10, v + (10 - v) * q, 10 * q);
            stand(ants[1], p[0] - 3, p[1] + 2 - step * 0.7);
        };
        let k = 0;
        const c = clock(dt => { k = Math.min(1, k + dt * 5 / (Math.hypot(10, v) + Math.hypot(10, 10 - v))); place(k); if (k === 1) return false; });
        bar.querySelector('.btn').addEventListener('click', () => { k = 0; c.play(); });
        const go = y => {
            v = clamp(help ? (y0 + s - y) / s * 10 : (Q(10, 0, 0)[1] - y) / 6.4 / m, 0, 10);
            c.stop();
            place(0);
            set(h, { transform: `translate(${help ? [x0 + s, y0 + s - v / 10 * s] : Q(10, v, 0)})` });
            set(flat, { d: `M${x0} ${y0 + s}L${x0 + s} ${y0 + s - v / 10 * s}L${x0 + 2 * s} ${y0}` });
            set(solid, { d: 'M' + [Q(0, 0, 0), Q(10, v, 0), Q(10, 10, 10)].map(p => p.join(' ')).join('L') });
            if (out) out.textContent = num(Math.hypot(10, v) + Math.hypot(10, 10 - v));
        };
        drag(h, (x, y) => go(y));
        go(help ? y0 + 12 : Q(10, 8, 0)[1]);
        return c.stop;
    }

    /* ---- The lifeguard ---- */

    function soccorso(box, done, help) {
        const { svg, q, drag } = frame(box, 'Scegli dove tuffarti', 'Trascina il punto sulla riva, poi fai partire Nando.', 400, 306,
            '<button type="button" class="btn">Via!</button>' + (help ? '<span>corsa <output id="g1"></output> + nuoto <output id="g2"></output> = <output id="g3"></output> s</span>' : ''));
        const X = x => 70.7 + x * 2.06, Y = y => 160 - y * 1.7, seat = [268.4, 237.4];
        stage(svg, 'riva', 400, 306.3);
        for (let x = 0; x <= 100; x += 20) { make('path', { d: `M${X(x)} 156v8`, stroke: INK, 'stroke-width': 1.8 }, svg); if (x) make('text', { x: X(x), y: 178, 'text-anchor': 'middle', class: 'scuro' }, svg).textContent = x; }
        const run = make('path', { stroke: INK, 'stroke-width': 2.5, 'stroke-dasharray': '6 5', fill: 'none' }, svg);
        const swim = make('path', { stroke: '#fff', 'stroke-width': 3, 'stroke-dasharray': '6 5', fill: 'none' }, svg);
        const sw = actor(svg, 'bagnante', 29);
        const nando = make('g', {}, svg), dry = actor(nando, 'nando', 38.7), wet = actor(nando, 'nando', 38.7, { part: 0.6, y: 18 });
        make('path', { d: 'M-15 3q7 5 14 1M3 5q8 1 13 -5M-9 9q9 3 17 -2', fill: 'none', stroke: '#D3ECF0', 'stroke-width': 2.2, 'stroke-linecap': 'round' }, wet);
        const h = handle(svg, 0, 160);
        let x = 72;
        const times = () => [Math.hypot(100 - x, 40) / 4, Math.hypot(x, 40) / 2];
        const place = t => {
            const [a, b] = times(), dive = t >= a, m = clamp((t - a) / b, 0, 0.93), k = Math.min(1, t / a), step = t ? Math.abs(Math.sin(t * 2.2)) : 0;
            set(dry, { opacity: dive ? 0 : 1 });
            set(wet, { opacity: dive ? 1 : 0 });
            dive ? stand(nando, X(x * (1 - m)), Y(40 * m) + Math.sin(t * 1.4) * 1.5) : stand(nando, seat[0] + (X(x) - seat[0]) * k, seat[1] + (172 - seat[1]) * k - step * 4);
            stand(sw, X(0), Y(40) + 14.5 + (t ? Math.sin(t * 1.1) * 2 : 0));
        };
        const show = () => {
            const [a, b] = times();
            set(h, { transform: `translate(${X(x)} 160)` });
            set(run, { d: `M${X(100)} ${Y(-40)}L${X(x)} 160` });
            set(swim, { d: `M${X(x)} 160L${X(0)} ${Y(40)}` });
            if (!help) return;
            q('#g1').textContent = num(a);
            q('#g2').textContent = num(b);
            q('#g3').textContent = num(a + b);
        };
        let t = 0;
        const c = clock(dt => { t += dt * 12; place(t); const [a, b] = times(); if (t > a + b) return false; });
        drag(h, px => { c.stop(); t = 0; x = Math.round(clamp((px - 70.7) / 2.06, 0, 100)); show(); place(0); });
        q('.btn').addEventListener('click', () => { t = 0; c.play(); });
        show();
        place(0);
        return c.stop;
    }

    /* ---- The hats ---- */

    // Five people in the square. `paint` puts on their hats: true is red; your own shows only at the end
    function crowd(svg) {
        make('path', { d: 'M6 46Q100 38 200 43T394 41L396 143Q300 148 200 144T5 145z', fill: 'var(--sabbia)', filter: 'url(#mano)' }, svg);
        for (const [x, y] of [[82, 60], [161, 132], [243, 57], [325, 135], [372, 62]]) make('ellipse', { cx: x, cy: y, rx: 9, ry: 3.4, fill: 'none', stroke: 'var(--sabbia-2)', 'stroke-width': 2.4 }, svg);
        // you are seen from behind: you do not know your own hat
        const tall = n => CAST[n][3] * 0.62;
        const folk = ['escursionista', 'persona0', 'persona1', 'persona2', 'persona3'].map((n, i) => {
            const g = make('g', {}, svg);
            make('ellipse', { cx: 13, cy: -2, rx: 24, ry: 5, fill: 'var(--sabbia-2)' }, g);
            actor(g, n, tall(n));
            g.hats = (i ? ['h' + (i - 1)] : ['tu0', 'tu1', 'tu2']).map(h => i ? actor(g, h, tall(h), { y: tall(h) - tall(n) }) : actor(g, h, tall(h) * 1.08, { x: 0.5, y: tall(h) - tall(n) - 7 }));
            return g;
        });
        const you = make('text', { x: 40, y: 20, 'text-anchor': 'middle' }, svg);
        you.textContent = 'tu';
        const place = () => folk.forEach((g, i) => set(g, { transform: `translate(${40 + i * 80} ${g.on ? 138 : 118})` }));
        // in the drawing the hats are red, blue, blue, red: the other colour goes over them
        const paint = (hats, open) => folk.forEach((g, i) => i ? set(g.hats[0], { opacity: hats[i] === [0, 1, 0, 0, 1][i] > 0 ? 0 : 1 }) : g.hats.forEach((h, k) => set(h, { opacity: k === (open ? +hats[0] : 2) ? 1 : 0 })));
        return { folk, place, paint };
    }

    // Without help: everybody moves as you say, to try any strategy
    function piazza(box) {
        const { svg, bar } = frame(box, 'Mettila alla prova', 'Tocca chi deve fare un passo avanti, poi fischia.', 400, 150,
            '<button type="button" class="btn" id="via">Fischio</button><button type="button" class="btn" id="re">Altri cappelli</button><button type="button" class="btn" id="occhi"></button><span role="status"></span>');
        const { folk, place, paint } = crowd(svg), say = bar.querySelector('span'), whistle = bar.querySelector('#via'), eyes = bar.querySelector('#occhi');
        const signs = folk.map(g => {
            const s = make('g', { transform: 'translate(0 -72)' }, g);
            make('rect', { x: -15, y: -11, width: 30, height: 30, fill: 'var(--bg)', stroke: INK, 'stroke-width': 1.5 }, s);
            make('text', { y: 9, 'text-anchor': 'middle', style: 'font-size:16px;font-weight:700;fill:var(--ink)' }, s).textContent = '?';
            return s;
        });
        let hats, n, who = -1, over;
        const show = () => {
            paint(hats, true);
            place();
            signs.forEach((s, i) => set(s, { display: i === who ? '' : 'none' }));
            eyes.textContent = who < 0 ? 'Vista: dall’alto' : `Vista: persona ${who + 1}`;
            whistle.disabled = over;
        };
        const start = () => {
            do hats = folk.map(() => Math.random() < 0.5); while (!hats.some(Boolean) || hats.every(Boolean));
            n = 1;
            over = false;
            folk.forEach(g => { g.on = false; });
            say.className = '';
            say.textContent = 'Fischio 1.';
            show();
        };
        const end = (text, good) => { over = true; who = -1; say.textContent = text; say.className = good ? 'bene' : ''; show(); };
        folk.forEach((g, i) => { g.style.cursor = 'pointer'; g.addEventListener('click', () => { if (!over) { g.on = !g.on; show(); } }); });
        whistle.addEventListener('click', () => {
            if (folk.some((g, i) => g.on && !hats[i])) return end('È avanzato un cappello blu: avete perso.');
            if (folk.every((g, i) => g.on === hats[i])) return end(`Avete vinto al fischio ${n}!`, true);
            if (n === 4) return end('Sono passati 2 minuti.');
            n++;
            say.textContent = `C’è ancora un cappello rosso fermo. Fischio ${n}.`;
            show();
        });
        bar.querySelector('#re').addEventListener('click', start);
        eyes.addEventListener('click', () => { who = who === folk.length - 1 ? -1 : who + 1; if (!over) show(); });
        start();
    }

    function cappelli(box, done, help) {
        if (!help) return piazza(box);
        const { svg, bar } = frame(box, 'Gioca con loro', 'Le altre quattro persone seguono tutte la stessa strategia, quella giusta. Tu vedi i loro cappelli, non il tuo.', 400, 150, '<button type="button" class="btn" id="si">Passo avanti</button><button type="button" class="btn" id="no">Resto fermo</button><button type="button" class="btn" id="re" hidden>Ancora</button><span role="status"></span>');
        const { folk, place, paint } = crowd(svg);
        const say = bar.querySelector('span'), yes = bar.querySelector('#si'), no = bar.querySelector('#no'), again = bar.querySelector('#re');
        let hats, n;
        const total = () => hats.filter(Boolean).length;
        function start() {
            do hats = folk.map(() => Math.random() < 0.5); while (total() < 1 || total() > 4);
            n = 1;
            folk.forEach(g => { g.on = false; });
            paint(hats);
            place();
            yes.hidden = no.hidden = false;
            again.hidden = true;
            say.textContent = 'Primo fischio.';
        }
        function end(text, good) {
            paint(hats, true);
            place();
            yes.hidden = no.hidden = true;
            again.hidden = false;
            say.textContent = text;
            say.className = good ? 'bene' : '';
        }
        function whistle(step) {
            say.className = '';
            const R = total(), now = n === R;      // with the right strategy all the red hats go at whistle R
            folk[0].on = step;
            if (now) folk.forEach((g, i) => { if (i && hats[i]) g.on = true; });
            if (step && !hats[0]) return end('Il tuo cappello era blu: avete perso.');
            if (step && !now) return end(n < R ? 'Il tuo cappello era rosso, ma non potevi ancora saperlo.' : 'Troppo tardi.');
            if (now) return hats[0] === step ? end(`Avete vinto al fischio ${n}!`, true) : end('Avevi il cappello rosso: gli altri sono partiti senza di te.');
            n++;
            say.textContent = `Nessuno si è mosso. Fischio ${n}.`;
        }
        yes.addEventListener('click', () => whistle(true));
        no.addEventListener('click', () => whistle(false));
        again.addEventListener('click', start);
        start();
    }

    /* ---- Circles on the chessboard ---- */

    const REACH = {
        cavallo: (dx, dy) => dx * dx + dy * dy === 5,
        regina: (dx, dy) => (dx || dy) && (!dx || !dy || Math.abs(dx) === Math.abs(dy))
    };
    function circle2(piece) {
        const go = REACH[piece], near = new Set(), far = new Set();
        const each = f => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) f(x, y); };
        each((x, y) => { if (go(x - 1, y - 1)) near.add(y * 8 + x); });
        each((x, y) => { const k = y * 8 + x; if (k !== 9 && !near.has(k) && [...near].some(m => go(x - m % 8, y - Math.floor(m / 8)))) far.add(k); });
        return far;
    }
    const colour = (on, n) => on ? (n % 2 ? '#F26B4C' : '#DB4A30') : n % 2 ? '#EFDCA4' : '#BF9560';
    function scacchi(box, done, help) {
        const { svg, at, bar } = frame(box, 'Colora le caselle', help ? 'Il punto segna dove si arriva con una mossa.' : 'Tocca o trascina per colorare; tocca di nuovo per cancellare.', 400, 400,
            '<button type="button" class="btn" data-p="cavallo">Cavallo</button><button type="button" class="btn" data-p="regina">Regina</button><button type="button" class="btn pieno" id="ok">Controlla</button><span role="status"></span>');
        const c = 45, x0 = 28, y0 = 8, boards = { cavallo: new Set(), regina: new Set() }, good = {};
        let piece = 'cavallo';
        const cells = [];
        for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) cells.push(make('rect', { x: x0 + x * c, y: y0 + (7 - y) * c, width: c, height: c, class: 'casella' }, svg));
        for (let i = 0; i < 8; i++) {
            make('text', { x: x0 + (i + 0.5) * c, y: y0 + 8 * c + 17, 'text-anchor': 'middle' }, svg).textContent = 'ABCDEFGH'[i];
            make('text', { x: 12, y: y0 + (7.5 - i) * c + 4, 'text-anchor': 'middle' }, svg).textContent = i + 1;
        }
        // with help, a dot where one move arrives
        const dots = help ? cells.map((r, k) => make('circle', { cx: x0 + (k % 8 + 0.5) * c, cy: y0 + (7.5 - (k >> 3)) * c, r: 6, fill: '#1C2B3A', 'pointer-events': 'none' }, svg)) : [];
        const figures = { cavallo: make('g', {}, svg), regina: make('g', {}, svg) }, foot = [x0 + 1.5 * c, y0 + 7 * c - 3];
        actor(figures.cavallo, 'cavallo', 64);
        actor(figures.regina, 'persona3', 56);
        actor(figures.regina, 'capelli', 56 * CAST.capelli[3] / CAST.persona3[3], { y: 56 * CAST.capelli[3] / CAST.persona3[3] - 56 });
        make('path', { d: 'M-7 -50L-10 -63L-4.5 -57.5L1 -66L6.5 -57.5L12 -63L9 -50z', fill: '#F6C233', stroke: '#C58A1C', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }, figures.regina);
        for (const f of Object.values(figures)) { stand(f, ...foot); f.style.pointerEvents = 'none'; }
        const say = bar.querySelector('span');
        const paint = () => {
            cells.forEach((r, k) => set(r, { fill: colour(boards[piece].has(k), k % 8 + (k >> 3)) }));
            dots.forEach((d, k) => set(d, { display: REACH[piece](k % 8 - 1, (k >> 3) - 1) ? '' : 'none' }));
            for (const n in figures) set(figures[n], { display: n === piece ? '' : 'none' });
            bar.querySelectorAll('[data-p]').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === piece));
        };
        let mode = null;
        const cell = e => { const [x, y] = at(e), i = Math.floor((x - x0) / c), j = 7 - Math.floor((y - y0) / c); return i < 0 || j < 0 || i > 7 || j > 7 ? -1 : j * 8 + i; };
        svg.addEventListener('pointerdown', e => {
            const k = cell(e);
            if (k < 0) return;
            svg.setPointerCapture(e.pointerId);
            mode = !boards[piece].has(k);
            boards[piece][mode ? 'add' : 'delete'](k);
            say.textContent = '';
            paint();
        });
        svg.addEventListener('pointermove', e => { const k = cell(e); if (mode === null || k < 0) return; boards[piece][mode ? 'add' : 'delete'](k); paint(); });
        for (const n of ['pointerup', 'pointercancel']) svg.addEventListener(n, () => { mode = null; });
        bar.querySelectorAll('[data-p]').forEach(b => b.addEventListener('click', () => { piece = b.dataset.p; say.textContent = ''; paint(); }));
        bar.querySelector('#ok').addEventListener('click', () => {
            const want = circle2(piece), got = new Set(boards[piece]);
            got.delete(9);    // the starting square: two moves can also bring back there
            const missing = [...want].filter(k => !got.has(k)).length, extra = [...got].filter(k => !want.has(k)).length;
            say.className = missing || extra ? '' : 'bene';
            say.textContent = !missing && !extra ? 'Esatto!' : !help ? (missing && extra ? 'Non ancora.' : missing ? 'Ne manca qualcuna.' : 'Qualcuna è di troppo.') : [missing && (missing === 1 ? 'ne manca 1' : `ne mancano ${missing}`), extra && (extra === 1 ? '1 è di troppo' : `${extra} sono di troppo`)].filter(Boolean).join(', ');
            good[piece] = !missing && !extra;
            done(!!(good.cavallo && good.regina), ['cavallo', 'regina'].map(p => p + (good[p] ? ' giusto' : ' no')).join(', '));
        });
        paint();
    }

    /* ---- Cows and light ---- */

    function mucche(box) {
        const { svg, q } = frame(box, 'Segui la luce', 'Quando una mucca salta, la sua immagine parte in tutte le direzioni alla velocità della luce. Chi la riceve, e quando?', 400, 216,
            '<button type="button" class="btn">Via!</button><input type="range" min="0" max="7" step="0.01" value="0" aria-label="Tempo in secondi"><span><output>0,0</output> s</span>');
        const X = i => 40 + i * 80, y = 110, colors = ['#F2AE34', '#C8202A', '#1B6FA8'];
        make('path', { d: `M4 ${y + 1}Q100 ${y - 3} 200 ${y}T396 ${y - 1}L388 ${y + 20}Q290 ${y + 25} 200 ${y + 22}T16 ${y + 21}z`, fill: 'var(--prato)', filter: 'url(#mano)' }, svg);
        make('path', { d: `M${X(0)} ${y - 18}H${X(4)}`, stroke: '#B47014', 'stroke-width': 3.4 }, svg);
        const waves = colors.map(c => make('circle', { fill: 'none', stroke: c, 'stroke-width': 2.5 }, svg));
        stand(actor(svg, 'cartello', 54), X(0) + 27, y + 9);
        stand(actor(svg, 'contadino', 54), X(0) - 4, y + 10);
        stand(actor(svg, 'albert', 50), X(4) + 6, y + 9);
        const cows = colors.map((c, i) => actor(svg, 'mucca' + i, 44));
        const spark = make('circle', { r: 7, fill: '#FFE24A', stroke: '#C9A227', 'stroke-width': 2 }, svg);
        const seen = [0, 4].map(o => {
            const t = make('text', { x: o ? 390 : 10, y: 153, 'text-anchor': o ? 'end' : 'start' }, svg);
            t.textContent = o ? 'Albert ha visto' : 'il contadino ha visto';
            return colors.map((c, i) => actor(svg, 'mucca' + i, 17));
        });
        const input = q('input'), out = q('output');
        const show = t => {
            set(spark, { cx: X(Math.min(4, t)), cy: y - 18, opacity: t < 4 ? 1 : 0 });
            colors.forEach((c, i) => {
                const s = t - (i + 1);
                stand(cows[i], X(i + 1), y + 12 - (s > 0 && s < 0.6 ? Math.sin(s / 0.6 * Math.PI) * 26 : 0), s > 0 && s < 0.6 ? ` rotate(${(Math.sin(s / 0.6 * 2 * Math.PI) * -7).toFixed(1)})` : '');
                set(waves[i], { cx: X(i + 1), cy: y - 18, r: Math.max(0, s * 80), opacity: s > 0 ? clamp(1.1 - s / 4.5, 0, 1) : 0 });
            });
            [0, 4].forEach((o, k) => {
                // in the order of arrival; images that arrive together are stacked
                const come = colors.map((c, i) => [i, i + 1 + Math.abs(i + 1 - o)]).filter(a => a[1] <= t + 1e-6).sort((a, b) => a[1] - b[1]);
                seen[k].forEach(r => set(r, { opacity: 0 }));
                let col = -1, row = 0, was = null;
                for (const [i, when] of come) {
                    if (when !== was) { col++; row = 0; } else row++;
                    was = when;
                    set(stand(seen[k][i], o ? 378 - col * 30 : 22 + col * 30, 178 + row * 17 - (come.filter(a => a[1] === when).length > 1 ? 0 : 0)), { opacity: 1 });
                }
            });
            out.textContent = num(t);
        };
        const c = clock(dt => { const t = Math.min(7, +input.value + dt * 1.1); input.value = t; show(t); if (t >= 7) return false; });
        input.addEventListener('input', () => { c.stop(); show(+input.value); });
        q('.btn').addEventListener('click', () => { if (+input.value >= 7) input.value = 0; c.play(); });
        show(0);
        return c.stop;
    }

    /* ---- Two Hermiones ---- */

    function tempo(box, done, help) {
        const { svg, q } = help ? frame(box, 'L’orologio del castello', 'Muovi l’orologio avanti e indietro, e guarda chi c’è nel corridoio.', 400, 118,
            '<input type="range" min="0" max="10" step="0.1" value="0" aria-label="Ora del castello, in secondi"><span><output></output> s</span>')
            : frame(box, 'Segui Hermione', 'Falla camminare e tieni d’occhio l’orologio del castello.', 400, 118,
                '<input type="range" min="0" max="20" step="0.1" value="0" aria-label="Passi di Hermione"><span>orologio: <output></output> s</span>');
        const X = s => 30 + s * 17, castle = make('g', { filter: 'url(#mano)' }, svg);
        make('rect', { x: 3, y: 4, width: 394, height: 80, fill: 'var(--mura)' }, castle);
        for (let i = 0; i < 7; i++) {
            make('path', { d: `M${19 + i * 56} 72V32q16 -26 32 0v40z`, fill: '#B8845A', class: 'faccia' }, castle);
            make('path', { d: `M${24 + i * 56} 70V35q11 -17 22 0v35z`, fill: 'var(--vetro)' }, castle);
            make('path', { d: `M${35 + i * 56} 28V70M${24 + i * 56} 48h22`, stroke: '#3F3440', 'stroke-width': 2 }, castle);
        }
        make('rect', { x: 3, y: 82, width: 394, height: 34, fill: 'var(--sabbia)' }, castle);
        for (let i = 0; i <= 20; i++) { make('path', { d: `M${X(i)} 84v${i % 5 ? 5 : 10}`, stroke: INK, 'stroke-width': 1.5 }, svg); if (i % 5 === 0) make('text', { x: X(i), y: 108, 'text-anchor': 'middle', class: 'scuro' }, svg).textContent = i; }
        const a = make('g', {}, svg), b = make('g', {}, svg);
        actor(a, 'strega', 46);
        actor(b, 'strega', 46);
        // the magic clock is around the neck of the one that goes back
        make('path', { d: 'M4 -29l-1.500 5', stroke: '#F07CC4', 'stroke-width': 1.5 }, b);
        make('circle', { cx: 2, cy: -20, r: 4.6, fill: '#3A1D36', stroke: '#F07CC4', 'stroke-width': 2.4 }, b);
        make('circle', { cy: -24, r: 27, fill: 'none', stroke: '#F07CC4', 'stroke-width': 1.8, 'stroke-dasharray': '2 7', 'stroke-linecap': 'round' }, b);
        const go = () => {
            const t = +q('input').value;
            if (!help) {        // one Hermione, along her own walk
                const back = t > 10;
                set(a, { display: back ? 'none' : '' });
                set(b, { display: back ? '' : 'none' });
                stand(back ? b : a, X(t), 82 + Math.sin(t * 3) * 2);
                q('output').textContent = num(back ? 20 - t : t);
                return;
            }
            stand(a, X(t), 82 + Math.sin(t * 3) * 2);
            stand(b, X(20 - t), 82 + Math.sin(t * 3) * 2);
            q('output').textContent = num(t);
        };
        q('input').addEventListener('input', go);
        go();
    }

    /* ---- The belt ---- */

    function fascia(box, done, help) {
        const { svg, q, bar } = frame(box, 'Allunga la fascia', 'Aggiungi un pezzo di fascia. Poi prova a cambiare la sfera.', 400, help ? 170 : 190,
            '<label>pezzo in più</label><input type="range" min="0" max="6.3" step="0.1" value="0" aria-label="Lunghezza aggiunta, in metri"><span><output id="g1"></output> m</span><button type="button" class="btn" data-r="0.04">Arancia</button><button type="button" class="btn" data-r="0.11">Pallone</button>' + (help ? '<button type="button" class="btn" data-r="6371000">Terra</button><span>si alza di <output id="g2"></output> cm</span>' : ''));
        // each animal at its real size; the flea is there, but it is three millimetres tall
        const zoo = make('g', {}, svg);
        stand(actor(zoo, 'capra', 96), 333, 160);
        stand(actor(zoo, 'gatto', 22), 166, 151);
        stand(actor(zoo, 'topolino', 8), 118, 151);
        make('circle', { cx: 84, cy: 149, r: 1, fill: INK }, zoo);
        make('text', { x: 84, y: 143, 'text-anchor': 'middle' }, zoo).textContent = 'pulce';
        const ground = make('path', { class: 'attore', filter: 'url(#mano)' }, svg), belt = make('path', { fill: 'none', stroke: '#F6DC3E', 'stroke-width': 7 }, svg);
        const gap = make('path', { stroke: RED, 'stroke-width': 2 }, svg);
        const k = 1.35;     // pixels for a centimetre
        if (help) for (let c = 0; c <= 100; c += 20) { make('path', { d: `M34 ${150 - c * k}h6`, stroke: GREY }, svg); make('text', { x: 30, y: 154 - c * k, 'text-anchor': 'end' }, svg).textContent = c; }
        if (help) make('text', { x: 44, y: 14 }, svg).textContent = 'cm';
        let R = help ? 6371000 : 0.11;
        const go = () => {
            const L = +q('input').value, h = L / (2 * Math.PI) * 100, r = Math.min(R * 100 * k, 1e6), cx = 225, top = 150;
            const arc = d => `M${cx - Math.min(r + d, 170)} ${top + r - Math.sqrt(Math.max(0, (r + d) ** 2 - Math.min(r + d, 170) ** 2))}A${r + d} ${r + d} 0 0 1 ${cx + Math.min(r + d, 170)} ${top + r - Math.sqrt(Math.max(0, (r + d) ** 2 - Math.min(r + d, 170) ** 2))}`;
            set(ground, { d: arc(0) + (r > 200 ? `V170H${cx - 170}z` : `A${r} ${r} 0 0 1 ${cx - r} ${top + r}`), fill: R > 1 ? '#A9CC82' : R > 0.1 ? '#E9E4DA' : '#EE9A34' });
            set(belt, { d: arc(h * k + 3.5) });
            set(zoo, { display: R > 1 ? '' : 'none' });
            set(gap, { d: `M${cx} ${top}V${top - h * k}` });
            q('#g1').textContent = num(L);
            if (help) q('#g2').textContent = num(h);
            bar.querySelectorAll('[data-r]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.r === R));
        };
        q('input').addEventListener('input', go);
        bar.querySelectorAll('[data-r]').forEach(b => b.addEventListener('click', () => { R = +b.dataset.r; go(); }));
        go();
    }

    /* ---- The path in the forest ---- */

    function bosco(box, done, help) {
        const { svg, q } = frame(box, 'Un giorno dopo l’altro', (help ? 'Cambia il giorno e guarda crescere il sentiero.' : 'I primi tre giorni del sentiero.') + ' Il topolino cammina sempre alla stessa velocità.', 400, 152,
            '<button type="button" class="btn">Cammina</button><span>giorno</span><input type="range" min="1" max="' + (help ? 7 : 3) + '" step="1" value="1" aria-label="Giorno"><output id="g1"></output>' + (help ? '<span>tratti uguali: <output id="g2"></output></span>' : ''));
        const line = make('polyline', { class: 'incantato', fill: 'none', 'stroke-width': 2.4, 'stroke-linejoin': 'round' }, svg);
        stand(actor(svg, 'coniglio', 46), 19, 141);
        stand(actor(svg, 'scuola', 62), 371, 143);
        const mouse = actor(svg, 'topolino', 15, { flip: true });
        let road = [], way = 0;
        // along the road for `way` steps of the drawing
        const walk = () => {
            let left = way, i = 1, L = 0;
            for (; i < road.length; i++) { L = Math.hypot(road[i][0] - road[i - 1][0], road[i][1] - road[i - 1][1]); if (left <= L) break; left -= L; }
            if (i >= road.length) { stand(mouse, ...road[road.length - 1]); return false; }
            const [x, y] = road[i - 1], [u, v] = road[i], f = left / L;
            stand(mouse, x + (u - x) * f, y + (v - y) * f + 2 - (way ? Math.abs(Math.sin(way * 0.3)) * 1.6 : 0));
        };
        const c = clock(dt => { way += dt * 110; return walk(); });
        q('.btn').addEventListener('click', () => { way = 0; c.play(); });
        const go = () => {
            const n = +q('input').value;
            let p = [[46, 138], [342, 138]];
            for (let i = 1; i < n; i++) {
                const o = [p[0]];
                for (let j = 1; j < p.length; j++) {
                    const [x, y] = p[j - 1], [u, v] = p[j], dx = (u - x) / 3, dy = (v - y) / 3;
                    o.push([x + dx, y + dy], [x + 1.5 * dx + dy * Math.sqrt(3) / 2, y + 1.5 * dy - dx * Math.sqrt(3) / 2], [x + 2 * dx, y + 2 * dy], [u, v]);
                }
                p = o;
            }
            road = p;
            way = 0;
            c.stop();
            walk();
            set(line, { points: p.map(a => a.map(v => v.toFixed(1)).join(',')).join(' '), 'stroke-width': n > 5 ? 1.2 : 2.4 });
            q('#g1').textContent = n;
            if (help) q('#g2').textContent = 4 ** (n - 1);
        };
        q('input').addEventListener('input', go);
        go();
        return c.stop;
    }

    /* ---- The bear on a very small planet ---- */

    function orso(box, done, help) {
        const { svg, q, bar } = frame(box, 'Un pianeta piccolissimo', 'Qui un chilometro è tanto. Sposta la partenza e guarda dove arriva l’orso.', 400, 250,
            '<span>nord</span><input type="range" min="0" max="2.6" step="0.005" value="1" aria-label="Partenza, da nord a sud"><span>sud</span><span role="status"></span>');
        const d = 0.45, R = 105, cx = 200, cy = 125;
        make('circle', { cx, cy, r: R, class: 'faccia', fill: '#8FD0DA', filter: 'url(#mano)' }, svg);
        const net = make('path', { fill: 'none', stroke: '#D5EEF2', 'stroke-width': 1, opacity: 0.7 }, svg);
        stand(actor(svg, 'rosa', 78), 352, 88);
        const legs = [RED, BLUE, GREEN].map(c => make('path', { fill: 'none', stroke: c, 'stroke-width': 4, 'stroke-linejoin': 'round' }, svg));
        const from = make('circle', { r: 6, fill: INK }, svg), to = make('circle', { r: 6, fill: 'var(--bg)', stroke: INK, 'stroke-width': 2.5 }, svg);
        const label = make('text', { style: 'font-size:14px;font-weight:700;fill:var(--ink)' }, svg);
        label.textContent = 'P';
        const bear = actor(svg, 'orso', 48);
        const say = bar.querySelector('[role=status]');
        const go = () => {
            const a = +q('input').value, b = a + d, turn = d / Math.sin(b);
            const tilt = clamp(a + d / 2, 0.5, 2.6), mid = Math.min(turn, 2) / 2;
            const at = (t, f) => {      // colatitude, longitude → plane
                const x = Math.sin(t) * Math.sin(f - mid), y = Math.cos(t), z = Math.sin(t) * Math.cos(f - mid);
                return [cx + R * x, cy - R * (y * Math.sin(tilt) - z * Math.cos(tilt)), y * Math.cos(tilt) + z * Math.sin(tilt)];
            };
            const curve = f => { let s = '', on = false; for (let i = 0; i <= 80; i++) { const [x, y, z] = f(i / 80); if (z < -0.02) { on = false; continue; } s += (on ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); on = true; } return s || 'M0 0'; };
            let g = '';
            for (let i = 1; i < 7; i++) g += curve(k => at(i * d, k * 2 * Math.PI));
            for (let i = 0; i < 12; i++) g += curve(k => at(k * Math.PI, i * Math.PI / 6));
            set(net, { d: g });
            set(legs[0], { d: curve(k => at(a + k * d, 0)) });
            set(legs[1], { d: curve(k => at(b, k * turn)) });
            set(legs[2], { d: curve(k => at(b - k * d, turn)) });
            const p = at(a, 0), e = at(a, turn);
            set(from, { cx: p[0], cy: p[1] });
            set(to, { cx: e[0], cy: e[1], opacity: e[2] < 0 ? 0.3 : 1 });
            set(stand(bear, e[0] + 1, e[1] + 2), { opacity: e[2] < 0 ? 0.35 : 1 });
            set(label, { x: p[0] - 18, y: p[1] + 16 });
            const gap = Math.hypot(Math.sin(a) * (Math.cos(turn) - 1), Math.sin(a) * Math.sin(turn)) / d;
            if (!help) return;
            say.className = gap < 0.05 ? 'bene' : '';
            say.textContent = gap < 0.05 ? 'È tornato in P!' : `Arriva a ${num(gap, 2)} km da P.`;
        };
        q('input').addEventListener('input', go);
        go();
    }

    /* ---- Straightedge, set square and compass ---- */

    // Where two shapes meet. A shape is { line: true, p: [two points] } or a circle, { p: [centre, a point] }
    const far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    function cross(s, t) {
        if (s.line && t.line) {
            const [[a, b], [c, d]] = s.p, [[e, f], [g, h]] = t.p, D = (a - c) * (f - h) - (b - d) * (e - g);
            if (Math.abs(D) < 1e-6) return [];
            const m = a * d - b * c, n = e * h - f * g;
            return [[(m * (e - g) - (a - c) * n) / D, (m * (f - h) - (b - d) * n) / D]];
        }
        if (s.line) return cross(t, s);
        const [c] = s.p, r = far(...s.p);
        if (t.line) {
            const m = foot(c, t.p), L = far(...t.p), u = [(t.p[1][0] - t.p[0][0]) / L, (t.p[1][1] - t.p[0][1]) / L], h2 = r * r - far(m, c) ** 2;
            if (h2 < -1e-6) return [];
            const h = Math.sqrt(Math.max(0, h2));
            return [[m[0] + u[0] * h, m[1] + u[1] * h], [m[0] - u[0] * h, m[1] - u[1] * h]];
        }
        const [e] = t.p, q = far(...t.p), D = far(c, e);
        if (D < 1e-9 || D > r + q + 1e-6 || D < Math.abs(r - q) - 1e-6) return [];
        const k = (r * r - q * q + D * D) / (2 * D), h = Math.sqrt(Math.max(0, r * r - k * k)), u = [(e[0] - c[0]) / D, (e[1] - c[1]) / D];
        return [[c[0] + u[0] * k - u[1] * h, c[1] + u[1] * k + u[0] * h], [c[0] + u[0] * k + u[1] * h, c[1] + u[1] * k - u[0] * h]];
    }
    function foot(p, [a, b]) {      // of the perpendicular from p
        const L = far(a, b), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], k = (p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1];
        return [a[0] + u[0] * k, a[1] + u[1] * k];
    }

    // √3 written inside a drawing
    const root3 = (parent, x, y, color, k = 1) => {
        const g = make('g', { transform: `translate(${x} ${y}) scale(${k})` }, parent);
        make('path', { d: 'M-10 1l2.5 -1.5l3 6l4 -14h10', fill: 'none', stroke: color, 'stroke-width': 1.5 }, g);
        make('text', { x: 1.5, y: 5.5, style: `font-size:13px;font-weight:700;fill:${color}` }, g).textContent = '3';
        return g;
    };

    function radice(box, done) {
        const { svg, bar } = frame(box, 'Riga, squadra e compasso', '', 400, 320,
            ['compasso', 'riga', 'squadra', 'segna'].map(t => `<button type="button" class="btn" data-t="${t}">${t === 'segna' ? 'Segna ' + MAT.math(MAT.rad(3)) : t[0].toUpperCase() + t.slice(1)}</button>`).join('') +
            '<button type="button" class="btn" id="undo">Annulla</button><button type="button" class="btn pieno" id="ok" disabled>Controlla</button><span role="status"></span>');
        const help = {
            compasso: ['Tocca il centro della circonferenza.', 'Ora un punto da cui passa.'],
            riga: ['Tocca un punto.', 'Ora un altro: la riga passa per entrambi.'],
            squadra: ['Tocca una linea.', 'Ora un punto: la perpendicolare passa di lì.'],
            segna: ['Tocca il primo estremo del segmento.', 'Ora il secondo.']
        };
        const W = 400, H = 320, U = 80, A = [160, 160], B = [240, 160], unit = { line: true, p: [A, B] };
        const text = box.querySelector('p'), say = bar.querySelector('span'), ok = bar.querySelector('#ok');
        const world = make('g', {}, svg), over = document.createElement('div');
        over.className = 'lente';
        over.innerHTML = '<button type="button" class="icon-btn" title="Ingrandisci" aria-label="Ingrandisci"><svg class="ic"><use href="#i-piu"/></svg></button><button type="button" class="icon-btn" title="Rimpicciolisci" aria-label="Rimpicciolisci"><svg class="ic"><use href="#i-meno"/></svg></button><button type="button" class="icon-btn" title="Vedi tutto" aria-label="Vedi tutto"><svg class="ic"><use href="#i-tutto"/></svg></button>';
        const hold = document.createElement('div');
        hold.className = 'con-lente';
        svg.replaceWith(hold);
        hold.append(svg, over);

        // steps: what has been drawn, in order; the marked segment is one of them
        let steps = [], first = null, tool = 'compasso', hover = null;
        const view = { x: 0, y: 0, k: 1 };      // screen = world · k + (x, y)
        const shapes = () => steps.filter(s => !s.mark), marked = () => steps.filter(s => s.mark).pop();
        let known = [A, B];
        function meet() {
            known = [A, B];
            const all = [unit, ...shapes()], add = p => { if (Math.hypot(p[0] - 200, p[1] - 160) < 1500 && !known.some(q => far(p, q) < 0.3)) known.push(p); };
            all.forEach((s, i) => all.slice(0, i).forEach(t => cross(s, t).forEach(p => { if ((s !== unit && t !== unit) || inside(p)) add(p); })));
        }
        // the segment is drawn only between its ends
        const inside = p => p[0] > A[0] - 0.01 && p[0] < B[0] + 0.01;
        const on = e => { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
        const plane = ([x, y]) => [(x - view.x) / view.k, (y - view.y) / view.k];
        const nearest = m => known.map(q => [q, far(q, m) * view.k]).sort((a, b) => a[1] - b[1])[0];
        const wire = m => [unit, ...shapes().filter(s => s.line)].map(s => [s, (s === unit ? far(m, [clamp(m[0], A[0], B[0]), A[1]]) : far(m, foot(m, s.p))) * view.k]).sort((a, b) => a[1] - b[1])[0];
        const ask = () => tool === 'squadra' && !first;     // a line is wanted, not a point
        const pick = m => { const [what, d] = ask() ? wire(m) : nearest(m); return d < 20 ? what : null; };
        const build = p => tool === 'squadra' ? { line: true, square: foot(p, first.p), p: [p, [p[0] - (first.p[1][1] - first.p[0][1]), p[1] + (first.p[1][0] - first.p[0][0])]] } : tool === 'segna' ? { mark: true, p: [first, p] } : { line: tool === 'riga', p: [first, p] };

        function draw(s, color, width, dash) {
            const k = view.k, style = { fill: 'none', stroke: color, 'stroke-width': width / k };
            if (dash) style['stroke-dasharray'] = `${5 / k} ${4 / k}`;
            if (s.mark) {
                make('path', { d: `M${s.p[0]}L${s.p[1]}`, ...style }, world);
                const [[a, b], [c, d]] = s.p, L = far(...s.p) || 1, side = Math.abs(c - a) > Math.abs(d - b) ? Math.sign(c - a) : Math.sign(b - d) || 1;
                if (!dash) root3(world, a + (c - a) * 0.3 + (d - b) / L * 17 / k * side, b + (d - b) * 0.3 - (c - a) / L * 17 / k * side, color, 1 / k);
            } else if (s.line) {
                const [p, q] = s.p, L = far(p, q) || 1, u = [(q[0] - p[0]) / L * 4000, (q[1] - p[1]) / L * 4000];
                make('path', { d: `M${p[0] - u[0]} ${p[1] - u[1]}L${p[0] + u[0]} ${p[1] + u[1]}`, ...style }, world);
                if (s.square) {     // the little square of the right angle
                    const [x, y] = s.square, a = Math.atan2(u[1], u[0]) * 180 / Math.PI;
                    make('path', { d: `M0 ${8 / k}h${8 / k}v${-8 / k}`, transform: `translate(${x} ${y}) rotate(${a})`, ...style, 'stroke-dasharray': 'none' }, world);
                }
            } else make('circle', { cx: s.p[0][0], cy: s.p[0][1], r: far(...s.p), ...style }, world);
        }
        function paint() {
            const k = view.k;
            world.innerHTML = '';
            set(world, { transform: `translate(${view.x} ${view.y}) scale(${k})` });
            for (const s of shapes()) draw(s, s === first ? RED : '#8E9499', s === first ? 2.5 : 1.3);
            make('path', { d: `M${A}L${B}`, stroke: first === unit ? RED : INK, 'stroke-width': 3.2 / k }, world);
            make('text', { x: 200, y: 160 + 17 / k, 'text-anchor': 'middle', style: `font-size:${12 / k}px` }, world).textContent = '1';
            if (ask() && hover) hover === unit ? make('path', { d: `M${A}L${B}`, stroke: RED, 'stroke-width': 3.2 / k }, world) : draw(hover, RED, 2.2);
            const m = marked();
            if (m) draw(m, m.good ? GREEN : RED, 3.2);
            if (first && hover && !ask() && hover !== first) draw(build(hover), RED, 1.4, true);
            for (const p of known) {
                const hot = p === first || (p === hover && !ask());
                make('circle', { cx: p[0], cy: p[1], r: (hot ? 6.5 : p === A || p === B ? 4.5 : 3.2) / k, fill: hot ? RED : ask() ? GREY : INK }, world);
            }
            bar.querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === tool));
            bar.querySelector('#undo').disabled = !steps.length && !first;
            ok.disabled = !m;
            text.textContent = help[tool][first ? 1 : 0];
        }
        function tap(m) {
            const p = pick(m);
            if (!p || p === first) { first = null; return paint(); }
            if (!first) { first = p; hover = null; return paint(); }
            const s = build(p);
            if (s.mark) steps = steps.filter(t => !t.mark);
            steps.push(s);
            first = hover = null;
            say.textContent = '';
            meet();
            paint();
        }

        /* Moving the sheet of paper: drag, two fingers, buttons, pinch on the trackpad */
        const fingers = new Map();
        let start = null, moved = false, grip = null;
        const zoom = (k, [x, y]) => { k = clamp(view.k * k, 0.25, 8) / view.k; view.x = x + (view.x - x) * k; view.y = y + (view.y - y) * k; view.k *= k; paint(); };
        const two = () => { const [a, b] = [...fingers.values()]; return [[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], far(a, b)]; };
        svg.addEventListener('pointerdown', e => {
            svg.setPointerCapture(e.pointerId);
            fingers.set(e.pointerId, on(e));
            if (fingers.size === 1) { start = { at: on(e), x: view.x, y: view.y }; moved = false; } else { grip = two(); moved = true; }
            e.preventDefault();
        });
        svg.addEventListener('pointermove', e => {
            const p = on(e);
            if (!fingers.size) {
                const h = pick(plane(p));
                if (h !== hover) { hover = h; paint(); }
                return;
            }
            if (!fingers.has(e.pointerId)) return;
            fingers.set(e.pointerId, p);
            if (fingers.size === 2 && grip) {
                const now = two();
                view.x += now[0][0] - grip[0][0];
                view.y += now[0][1] - grip[0][1];
                zoom(now[1] / (grip[1] || 1), now[0]);
                grip = now;
            } else if (start && (moved || far(p, start.at) > 5)) {
                moved = true;
                view.x = start.x + p[0] - start.at[0];
                view.y = start.y + p[1] - start.at[1];
                svg.style.cursor = 'grabbing';
                paint();
            }
        });
        svg.addEventListener('pointerup', e => {
            const p = on(e);
            fingers.delete(e.pointerId);
            svg.style.cursor = '';
            if (!fingers.size) { if (!moved) tap(plane(p)); start = null; } else { start = null; grip = null; }
        });
        svg.addEventListener('pointercancel', e => { fingers.delete(e.pointerId); start = grip = null; });
        svg.addEventListener('pointerleave', () => { if (hover && !fingers.size) { hover = null; paint(); } });
        svg.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); zoom(Math.exp(-e.deltaY * 0.01), on(e)); }, { passive: false });
        const [more, less, all] = over.children;
        more.addEventListener('click', () => zoom(1.4, [W / 2, H / 2]));
        less.addEventListener('click', () => zoom(1 / 1.4, [W / 2, H / 2]));
        all.addEventListener('click', () => {       // the segment and every circle, with a margin
            let x0 = A[0], x1 = B[0], y0 = A[1], y1 = A[1];
            for (const s of shapes()) if (!s.line) { const [[x, y]] = s.p, r = far(...s.p); x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); }
            view.k = clamp(Math.min((W - 50) / (x1 - x0), (H - 50) / (y1 - y0 || 1)), 0.25, 1);
            view.x = W / 2 - (x0 + x1) / 2 * view.k;
            view.y = H / 2 - (y0 + y1) / 2 * view.k;
            paint();
        });

        bar.querySelectorAll('[data-t]').forEach(b => b.addEventListener('click', () => { tool = b.dataset.t; first = hover = null; paint(); }));
        bar.querySelector('#undo').addEventListener('click', () => { if (first) first = null; else steps.pop(); hover = null; say.textContent = ''; meet(); paint(); });
        ok.addEventListener('click', () => {
            const m = marked(), L = far(...m.p) / U;
            m.good = Math.abs(L - Math.sqrt(3)) < 1e-4;
            say.className = m.good ? 'bene' : '';
            say.textContent = m.good ? 'Esatto!' : L < Math.sqrt(3) ? 'Non ancora: è troppo corto.' : 'Non ancora: è troppo lungo.';
            done(m.good, 'segmento segnato');
            paint();
        });
        paint();
    }

    /* ---- Streets ---- */

    function strade(box, done, help) {
        const { svg, at, bar } = frame(box, 'Percorri la città', 'Parti dal primo semaforo e trascina lungo le strade.', 400, 400,
            (help ? '<span>strada percorsa: <output></output> m</span>' : '') + '<button type="button" class="btn">Da capo</button>');
        const X = x => 55.1 + x * 28.9, Y = y => 345 - y * 28.9, start = [2, 2];
        stage(svg, 'strade', 400, 400);
        const line = make('polyline', { fill: 'none', stroke: RED, 'stroke-width': 5, 'stroke-linejoin': 'round' }, svg);
        const car = make('g', {}, svg), sides = [false, true].map(flip => actor(car, 'blu', 25, { flip, y: 9 }));
        let path = [start], on = false;
        const show = () => {
            const [x, y] = path[path.length - 1];
            set(line, { points: path.map(p => X(p[0]) + ',' + Y(p[1])).join(' ') });
            const before = path[path.length - 2], back = before && before[0] > x;
            sides.forEach((g, i) => set(g, { display: i === +!!back ? '' : 'none' }));
            stand(car, X(x), Y(y));
            if (help) bar.querySelector('output').textContent = (path.length - 1) * 100;
        };
        const go = e => {
            const [px, py] = at(e), gx = clamp((px - 55.1) / 28.9, 0, 10), gy = clamp((345 - py) / 28.9, 0, 10);
            for (let i = 0; i < 24; i++) {
                const [x, y] = path[path.length - 1], dx = gx - x, dy = gy - y;
                if (Math.max(Math.abs(dx), Math.abs(dy)) < 0.62) break;
                const next = Math.abs(dx) >= Math.abs(dy) ? [x + Math.sign(dx), y] : [x, y + Math.sign(dy)];
                const before = path[path.length - 2];
                before && before[0] === next[0] && before[1] === next[1] ? path.pop() : path.push(next);
            }
            show();
        };
        svg.addEventListener('pointerdown', e => { on = true; svg.setPointerCapture(e.pointerId); go(e); });
        svg.addEventListener('pointermove', e => { if (on) go(e); });
        for (const n of ['pointerup', 'pointercancel']) svg.addEventListener(n, () => { on = false; });
        bar.querySelector('.btn').addEventListener('click', () => { path = [start]; show(); });
        show();
    }

    /* ---- Distance between words ---- */

    const letters = s => s.value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z]/g, '');
    function alfabeto(box, done, help) {
        if (!help) {
            const { bar } = frame(box, 'Lettere e numeri', 'Scrivi una parola: ecco i suoi numeri.', 400, 0, '<input type="text" value="SPAZIO" maxlength="12" aria-label="Parola" autocomplete="off" spellcheck="false"><output class="cifre"></output>');
            const word = bar.querySelector('input'), go = () => { bar.querySelector('output').innerHTML = [...letters(word)].map(c => `<span><b>${c}</b>${c.charCodeAt(0) - 64}</span>`).join(''); };
            word.addEventListener('input', go);
            return go();
        }
        const { bar } = frame(box, 'Misura le tue parole', 'Due parole qualsiasi, lunghe uguali.', 400, 0,
            '<input type="text" value="SPAZIO" maxlength="12" aria-label="Prima parola" autocomplete="off" spellcheck="false"><input type="text" value="ATTIMO" maxlength="12" aria-label="Seconda parola" autocomplete="off" spellcheck="false"><span>distanza: <output></output></span>');
        const [a, b] = bar.querySelectorAll('input'), out = bar.querySelector('output');
        const go = () => {
            const p = letters(a), q = letters(b);
            out.textContent = !p || !q ? '…' : p.length !== q.length ? `${p.length} e ${q.length} lettere` : num([...p].reduce((s, c, i) => s + Math.abs(c.charCodeAt(0) - q.charCodeAt(i)) / 26 ** i, 0), 3);
        };
        a.addEventListener('input', go);
        b.addEventListener('input', go);
        go();
    }

    /* ---- Acute triangles ----
       The segments join the points by the Delaunay rule: every division into acute triangles follows it,
       so no solution is lost and only the points have to be chosen. */

    function delaunay(points) {
        const n = points.length, p = [...points, [-9000, -8000], [9000, -8000], [100, 15000]];
        let tri = [[n, n + 1, n + 2]];
        const inCircle = ([a, b, c], d) => {
            const [ax, ay] = p[a], [bx, by] = p[b], [cx, cy] = p[c], D = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
            if (Math.abs(D) < 1e-9) return true;
            const A = ax * ax + ay * ay, B = bx * bx + by * by, C = cx * cx + cy * cy;
            const x = (A * (by - cy) + B * (cy - ay) + C * (ay - by)) / D, y = (A * (cx - bx) + B * (ax - cx) + C * (bx - ax)) / D;
            return Math.hypot(p[d][0] - x, p[d][1] - y) < Math.hypot(ax - x, ay - y) - 1e-7;
        };
        for (let i = 0; i < n; i++) {
            const bad = tri.filter(t => inCircle(t, i)), edges = [];
            for (const t of bad) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) {
                const e = [t[a], t[b]].sort((u, v) => u - v), k = edges.findIndex(f => f[0] === e[0] && f[1] === e[1]);
                k < 0 ? edges.push(e) : edges.splice(k, 1);
            }
            tri = tri.filter(t => !bad.includes(t)).concat(edges.map(e => [...e, i]));
        }
        const area = ([a, b, c]) => Math.abs((p[b][0] - p[a][0]) * (p[c][1] - p[a][1]) - (p[c][0] - p[a][0]) * (p[b][1] - p[a][1])) / 2;
        return tri.filter(t => t.every(i => i < n) && area(t) > 2);
    }
    const angles = (p, t) => t.map((v, i) => {
        const a = p[v], b = p[t[(i + 1) % 3]], c = p[t[(i + 2) % 3]], u = [b[0] - a[0], b[1] - a[1]], w = [c[0] - a[0], c[1] - a[1]];
        return Math.acos(clamp((u[0] * w[0] + u[1] * w[1]) / Math.hypot(...u) / Math.hypot(...w), -1, 1)) * 180 / Math.PI;
    });

    const CORNERS = [[15, 215], [385, 215], [140, 85]];
    function triangolo(box, done) {
        const { svg, at, bar } = frame(box, 'Dividi il triangolo', 'Tocca per aggiungere un punto, trascinalo per spostarlo, toccalo per toglierlo. I segmenti si disegnano da soli.', 400, 235,
            '<span role="status"></span><button type="button" class="btn">Da capo</button>');
        const faces = make('g', {}, svg), dots = make('g', {}, svg), say = bar.querySelector('span');
        let pts = [], held = -1, moved = false;
        const side = (p, a, b) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
        // Keep a point inside, and on a side when it is close to it
        const fit = p => {
            const edges = [[0, 1], [1, 2], [2, 0]].map(([i, j]) => [CORNERS[i], CORNERS[j]]);
            const drop = edges.map(([a, b]) => {
                const L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = clamp(((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / L / L, 0.02, 0.98);
                const q = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
                return [q, Math.hypot(q[0] - p[0], q[1] - p[1])];
            }).sort((a, b) => a[1] - b[1])[0];
            const inside = edges.every(([a, b]) => side(p, a, b) <= 0);
            return !inside || drop[1] < 9 ? drop[0] : p;
        };
        function paint() {
            const all = [...CORNERS, ...pts], tri = delaunay(all);
            faces.innerHTML = dots.innerHTML = '';
            let good = 0;
            for (const t of tri) {
                const a = angles(all, t), i = a.findIndex(v => v >= 89.95);
                if (i < 0) good++;
                make('path', { d: 'M' + t.map(k => all[k].join(' ')).join('L') + 'z', fill: i < 0 ? 'var(--acute)' : 'var(--obtuse)', stroke: INK, 'stroke-width': 1.8, 'stroke-linejoin': 'round' }, faces);
                if (i >= 0) {
                    const v = all[t[i]], m = t.reduce((s, k) => [s[0] + all[k][0] / 3, s[1] + all[k][1] / 3], [0, 0]), L = Math.hypot(m[0] - v[0], m[1] - v[1]) || 1, r = Math.min(13, L * 0.6);
                    make('circle', { cx: v[0] + (m[0] - v[0]) / L * r, cy: v[1] + (m[1] - v[1]) / L * r, r: 3, fill: RED }, faces);
                }
            }
            CORNERS.forEach(p => make('circle', { cx: p[0], cy: p[1], r: 4, fill: INK }, dots));
            pts.forEach(p => make('rect', { x: p[0] - 5.5, y: p[1] - 5.5, width: 11, height: 11, fill: RED, class: 'maniglia' }, dots));
            const win = good === tri.length;
            say.className = win ? 'bene' : '';
            say.textContent = win ? `Tutti acutangoli: ${good}!` : `acutangoli: ${good} su ${tri.length}`;
            if (win && held < 0) done(true, `diviso in ${good}`);
        }
        svg.addEventListener('pointerdown', e => {
            const p = at(e);
            held = pts.findIndex(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 16);
            moved = false;
            if (held < 0) {
                if (pts.length >= 14 || CORNERS.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 12)) return;
                pts.push(fit(p));
                held = pts.length - 1;
                moved = true;
            }
            svg.setPointerCapture(e.pointerId);
            paint();
        });
        svg.addEventListener('pointermove', e => {
            if (held < 0) return;
            const p = at(e);
            if (!moved && Math.hypot(pts[held][0] - p[0], pts[held][1] - p[1]) < 4) return;
            moved = true;
            pts[held] = fit(p);
            paint();
        });
        const up = () => { if (held < 0) return; if (!moved) pts.splice(held, 1); held = -1; paint(); };
        svg.addEventListener('pointerup', up);
        svg.addEventListener('pointercancel', up);
        bar.querySelector('.btn').addEventListener('click', () => { pts = []; paint(); });
        paint();
    }

    /* ---- Drawings of the solutions ---- */

    const plain = (w, h) => make('svg', { class: 'tavola', viewBox: `0 0 ${w} ${h}` });
    const disegni = {
        cubo() {
            const svg = plain(400, 170), s = 120, x = 80, y = 28;
            for (const i of [0, 1]) make('rect', { x: x + i * s, y, width: s, height: s, class: 'faccia', fill: i ? '#7DA3A7' : '#A8D2E6', stroke: '#E4EEF3', 'stroke-width': 2 }, svg);
            make('path', { d: `M${x} ${y + s}L${x + 2 * s} ${y}`, stroke: RED, 'stroke-width': 3 }, svg);
            for (const [u, v, t] of [[x + s, y + s + 17, '20 cm'], [x + 2 * s + 27, y + s / 2 + 4, '10 cm']]) make('text', { x: u, y: v, 'text-anchor': 'middle' }, svg).textContent = t;
            return svg;
        },
        scacchi() {
            const svg = plain(400, 208), c = 22;
            ['cavallo', 'regina'].forEach((piece, i) => {
                const far = circle2(piece), x0 = 12 + i * 200, y0 = 4;
                for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) make('rect', { x: x0 + x * c, y: y0 + (7 - y) * c, width: c, height: c, class: 'casella', fill: colour(far.has(y * 8 + x), x + y) }, svg);
                make('circle', { cx: x0 + 1.5 * c, cy: y0 + 6.5 * c, r: 6, fill: '#1C2B3A' }, svg);
                make('text', { x: x0 + 4 * c, y: y0 + 8 * c + 17, 'text-anchor': 'middle' }, svg).textContent = piece;
            });
            return svg;
        },
        radice() {
            const svg = plain(400, 230), A = [160, 115], B = [240, 115], d = 80 * Math.sqrt(3) / 2;
            for (const p of [A, B]) make('circle', { cx: p[0], cy: p[1], r: 80, fill: 'none', stroke: '#8E9499', 'stroke-width': 1.4 }, svg);
            make('path', { d: `M${A}H${B[0]}`, stroke: INK, 'stroke-width': 3 }, svg);
            make('path', { d: `M200 ${115 - d}V${115 + d}`, stroke: RED, 'stroke-width': 3 }, svg);
            for (const p of [A, B, [200, 115 - d], [200, 115 + d]]) make('circle', { cx: p[0], cy: p[1], r: 4.5, fill: INK }, svg);
            make('text', { x: 180, y: 131, 'text-anchor': 'middle' }, svg).textContent = '1';
            root3(svg, 218, 90, RED);
            return svg;
        },
        triangolo() {
            const svg = plain(400, 225), [A, B, C] = CORNERS, [P, S, Q, V, O] = [[105.2, 215], [196.8, 215], [218.8, 126.8], [85.6, 141.6], [146.3, 155.8]];
            for (const t of [[A, P, V], [B, Q, S], [O, P, S], [O, S, Q], [O, Q, C], [O, C, V], [O, V, P]]) make('path', { d: 'M' + t.map(p => p.join(' ')).join('L') + 'z', fill: 'var(--acute)', stroke: INK, 'stroke-width': 1.8, 'stroke-linejoin': 'round' }, svg);
            return svg;
        }
    };

    return { cubo, soccorso, cappelli, scacchi, mucche, tempo, fascia, bosco, orso, radice, strade, alfabeto, triangolo, disegni };
})();
