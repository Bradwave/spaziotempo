// Markers, sheet, notebook, time control
(() => {
    const $ = id => document.getElementById(id);
    const stage = $('scena'), sheet = $('foglio'), signs = $('segnavia');
    const icon = n => `<svg class="ic"><use href="#i-${n}"/></svg>`;
    const phone = matchMedia('(max-width: 768px)');

    /* ---- What is remembered ---- */

    const KEY = 'spaziotempo-progress-v1', KEY_FOUND = 'spaziotempo-trovati-v1';
    const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
    const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
    const old = read(KEY, {});
    const list = v => Array.isArray(v) ? v : [];
    const visited = new Set(list(old.visited)), solved = new Set(list(old.solved)), found = new Set(list(read(KEY_FOUND, [])));
    const save = () => { write(KEY, { visited: [...visited], solved: [...solved] }); write(KEY_FOUND, [...found]); };

    let open = null;    // problem id, 'taccuino' or null
    let stopToy = null, clue = null;

    /* ---- Markers ---- */

    const marks = PROBLEMI.map((p, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'segnavia' + (p.segno[0] > 3600 ? ' destra' : p.segno[0] < 500 ? ' sinistra' : '') + (p.segno[1] < 300 ? ' sotto' : '');
        b.innerHTML = `${i + 1}<span>${p.titolo}</span>`;
        b.setAttribute('aria-label', `${i + 1}. ${p.titolo}`);
        b.addEventListener('click', () => show(p.id));
        signs.append(b);
        return b;
    });
    Scena.eachFrame(() => {
        PROBLEMI.forEach((p, i) => {
            const [x, y] = Scena.toScreen(...p.segno);
            marks[i].style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
        });
    });

    function refresh() {
        PROBLEMI.forEach((p, i) => {
            marks[i].classList.toggle('risolto', solved.has(p.id));
            marks[i].classList.toggle('aperto', open === p.id);
        });
        const n = sheet.querySelector('.testa .numero');
        if (n) n.classList.toggle('risolto', solved.has(open));
        const b = sheet.querySelector('#b-risolto');
        if (b) b.textContent = solved.has(open) ? 'Risolto ✓' : 'Segna come risolto';
        $('b-taccuino').setAttribute('aria-expanded', open === 'taccuino');
    }

    /* ---- Sheet ---- */

    function cover() {
        sheet.hidden = !open;
        document.body.classList.toggle('con-foglio', !!open);
        Scena.view.right = open && !phone.matches ? sheet.offsetWidth : 0;
        Scena.view.bottom = open && phone.matches ? sheet.offsetHeight : 0;
        stage.style.setProperty('--coperto', Scena.view.right + 'px');
    }

    function close() {
        const was = open;
        if (stopToy) stopToy();
        stopToy = null;
        open = null;
        Scena.focus.on = false;
        sheet.innerHTML = '';
        cover();
        refresh();
        const i = PROBLEMI.findIndex(p => p.id === was);
        if (i >= 0) marks[i].focus({ preventScroll: true });
        if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    }

    function head(title, number, arrows) {
        return `<div class="testa">${number ? `<span class="numero">${number}</span>` : ''}<h2 tabindex="-1">${title}</h2>
            ${arrows ? `<button type="button" class="icon-btn" data-vai="-1" title="Problema precedente" aria-label="Problema precedente">${icon('prima')}</button>
            <button type="button" class="icon-btn" data-vai="1" title="Problema successivo" aria-label="Problema successivo">${icon('dopo')}</button>` : ''}
            <button type="button" class="icon-btn" data-chiudi title="Chiudi" aria-label="Chiudi">${icon('chiudi')}</button></div>`;
    }

    function show(id) {
        const i = PROBLEMI.findIndex(p => p.id === id), p = PROBLEMI[i];
        if (!p) return;
        if (framed) frame(false);
        if (stopToy) stopToy();
        stopToy = null;
        open = id;
        visited.add(id);
        save();
        sheet.innerHTML = head(p.titolo, i + 1, true) + `<div class="corpo">${p.testo}<div class="domanda">${p.domanda}</div>
            <div id="risposta"></div>${p.gioco ? '<section class="gioco" id="gioco"></section>' : ''}
            <div class="piede"><button type="button" class="btn" id="b-risolto"></button></div></div>`;
        cover();
        answers(p, $('risposta'));
        if (p.gioco) stopToy = GIOCHI[p.gioco]($('gioco'), () => solve(p)) || null;
        $('b-risolto').addEventListener('click', () => {
            if (solved.has(id)) { solved.delete(id); save(); refresh(); } else solve(p);
        });
        refresh();
        const [x, y, size] = p.vista;
        Object.assign(Scena.focus, { x, y, r: size * 0.5, on: true });
        Scena.flyTo(x, y, size * 1.12);
        if (p.tocco) setTimeout(() => open === id && Scena.start(p.tocco), Scena.calm ? 0 : 1200);
        sheet.querySelector('h2').focus({ preventScroll: true });
        history.replaceState(null, '', '#' + id);
    }

    function solve(p) {
        if (solved.has(p.id)) return;
        solved.add(p.id);
        save();
        refresh();
        const [x, y] = p.segno;
        [70, 130, 200].forEach((r, i) => setTimeout(() => Scena.ring(x, y, r, i % 2 ? '#ffffff' : '#C22A12', 5, 1.1), i * 140));
        if (p.tocco) Scena.start(p.tocco);
        if (solved.size === PROBLEMI.length) say('Tutti i problemi risolti: hai attraversato lo spazio e il tempo.', '', 6000);
    }

    // "22,4", "10√5" and "√500" are all numbers
    function number(s) {
        const [a, b] = s.replace(/,/g, '.').replace(/\s/g, '').split('√');
        return b === undefined ? parseFloat(a) : (a ? parseFloat(a) : 1) * Math.sqrt(parseFloat(b.replace(/[()]/g, '')));
    }

    function answers(p, box) {
        const done = solved.has(p.id);
        const result = document.createElement('p');
        result.className = 'esito';
        const tell = (text, good) => { result.textContent = text; result.classList.toggle('bene', !!good); };
        if (p.scelte) {
            const grid = document.createElement('div');
            grid.className = 'scelte';
            const picked = new Set();
            const buttons = p.scelte.map(([text, ok], i) => {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'btn' + (done && ok ? ' giusta' : '');
                b.innerHTML = `<b>${'ABCDE'[i]}</b>${text}`;
                b.addEventListener('click', () => {
                    if (p.piu) {
                        picked.has(i) ? picked.delete(i) : picked.add(i);
                        b.setAttribute('aria-pressed', picked.has(i));
                        tell('');
                    } else if (ok) {
                        b.classList.add('giusta');
                        tell('Esatto!', true);
                        solve(p);
                    } else {
                        b.classList.add('sbagliata');
                        tell('Non è questa. Riprova.');
                    }
                });
                grid.append(b);
                return b;
            });
            box.append(grid);
            if (p.piu) {
                const check = document.createElement('button');
                check.type = 'button';
                check.className = 'btn pieno';
                check.textContent = 'Controlla';
                check.addEventListener('click', () => {
                    if (!picked.size) return tell('Scegli almeno un animale.');
                    if (p.scelte.every(([, ok], i) => !!ok === picked.has(i))) {
                        buttons.forEach((b, i) => { b.removeAttribute('aria-pressed'); b.classList.toggle('giusta', picked.has(i)); });
                        tell('Esatto!', true);
                        solve(p);
                    } else tell('Non ancora. Quanto si alza la fascia?');
                });
                box.append(check);
            }
            box.append(result);
        } else if (p.campo) {
            const form = document.createElement('form');
            form.className = 'campo';
            form.innerHTML = `<input type="text" ${p.campo.parola ? '' : 'inputmode="decimal"'} autocomplete="off" autocapitalize="off" aria-label="La tua risposta">${p.campo.unita || ''}<button class="btn pieno">Controlla</button>`;
            form.addEventListener('submit', e => {
                e.preventDefault();
                const raw = form.querySelector('input').value.trim();
                if (!raw) return;
                const v = p.campo.parola ? raw : number(raw);
                if (!p.campo.parola && isNaN(v)) return tell('Scrivi un numero, per esempio 12,5.');
                if (p.campo.ok(v)) { tell('Esatto!', true); solve(p); }
                else tell((p.campo.vicino && p.campo.vicino(v)) || 'Non ancora. Riprova.');
            });
            box.append(form, result);
        }
    }

    /* ---- Notebook ---- */

    const BY_DAY = TESORI.filter(t => !t.notte), BY_NIGHT = TESORI.filter(t => t.notte);
    const count = list => `${list.filter(t => found.has(t.id)).length}/${list.length}`;

    const picture = new Image();
    picture.src = 'imgs/disegno.webp';
    function thumb(t) {
        const c = document.createElement('canvas'), s = Math.max(t.r * 2.3, 90), k = 4096 / 4200;
        c.width = c.height = 160;
        if (t.notte) {
            const show = () => c.getContext('2d').drawImage(Scena.portrait(t.id, t.at, Math.max(t.r * 3, 90), picture, 160), 0, 0);
            Promise.all([picture, Scena.people].map(i => i.decode())).then(show).catch(() => { });
            return c;
        }
        const draw = () => c.getContext('2d').drawImage(picture, (Math.min(4200 - s, Math.max(0, t.at[0] - s / 2))) * k, Math.max(0, t.at[1] - s / 2) * k, s * k, s * k, 0, 0, 160, 160);
        picture.complete ? draw() : picture.addEventListener('load', draw, { once: true });
        return c;
    }

    function notebook() {
        if (framed) frame(false);
        if (stopToy) stopToy();
        stopToy = null;
        open = 'taccuino';
        Scena.focus.on = false;
        const some = solved.size || visited.size || found.size;
        sheet.innerHTML = head('Taccuino') + `<div class="corpo">
            <h3>Da trovare nel disegno <span>${count(BY_DAY)}</span></h3>
            <ul class="tesori"></ul><p class="indizio"></p>
            <div class="notturni"><h3>${icon('luna')}Solo di notte <span>${count(BY_NIGHT)}</span></h3>
            <ul class="tesori"></ul><p class="indizio"></p></div>
            <h3>Problemi <span>${solved.size}/${PROBLEMI.length}</span></h3>
            <ul class="elenco">${PROBLEMI.map((p, i) => `<li class="${solved.has(p.id) ? 'risolto' : ''}"><button type="button" data-p="${p.id}"><span class="numero">${i + 1}</span>${p.titolo}<small>${solved.has(p.id) ? 'risolto' : visited.has(p.id) ? 'letto' : ''}</small></button></li>`).join('')}</ul>
            ${some ? '<button type="button" class="btn" id="b-zero">Ricomincia da capo</button>' : ''}</div>`;
        cover();
        const lists = [...sheet.querySelectorAll('.tesori')], hints = [...sheet.querySelectorAll('.indizio')];
        const usual = ['Tocca un punto interrogativo per leggere un indizio, poi cerca nel disegno e tocca ciò che trovi.', Scena.isNight ? 'Queste si vedono solo adesso, con il buio.' : 'Queste escono con il buio: accendi la notte con la luna in alto.'];
        const pick = (t, b, fly) => {
            clue = t.id;
            lists.forEach(l => l.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)));
            hints.forEach((h, i) => { h.textContent = usual[i]; });
            hints[t.notte ? 1 : 0].innerHTML = found.has(t.id) ? `<b>${t.nome}.</b> ${t.indizio}` : t.indizio;
            if (t.notte && !Scena.isNight) hints[1].append(' Si vede solo di notte.');
            else if (fly && found.has(t.id)) {
                Scena.flyTo(...t.at, 420);
                setTimeout(() => Scena.start(t.id), Scena.calm ? 0 : 1200);
            }
        };
        TESORI.forEach((t, i) => {
            const li = document.createElement('li'), b = document.createElement('button');
            b.type = 'button';
            const got = found.has(t.id);
            b.setAttribute('aria-label', got ? t.nome : `Indizio ${i + 1}`);
            got ? b.append(thumb(t)) : b.append('?');
            b.addEventListener('click', () => pick(t, b, true));
            li.append(b);
            lists[t.notte ? 1 : 0].append(li);
            if (t.id === clue) pick(t, b);
        });
        hints.forEach((h, i) => { if (!h.textContent) h.textContent = usual[i]; });
        const zero = $('b-zero');
        if (zero) zero.addEventListener('click', () => {
            if (zero.dataset.sure) { visited.clear(); solved.clear(); found.clear(); clue = null; save(); notebook(); }
            else { zero.dataset.sure = 1; zero.textContent = 'Cancella tutto quello che hai trovato e risolto?'; }
        });
        refresh();
        sheet.querySelector('h2').focus({ preventScroll: true });
    }

    sheet.addEventListener('click', e => {
        const b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.chiudi !== undefined) close();
        else if (b.dataset.p) show(b.dataset.p);
        else if (b.dataset.vai) {
            const i = PROBLEMI.findIndex(p => p.id === open);
            show(PROBLEMI[(i + +b.dataset.vai + PROBLEMI.length) % PROBLEMI.length].id);
        }
    });

    /* ---- Finding things ---- */

    let quiet;
    function say(text, count = '', time = 3200) {
        const a = $('avviso');
        a.innerHTML = '';
        a.append(text);
        if (count) { const b = document.createElement('b'); b.textContent = count; a.append(b); }
        a.hidden = false;
        clearTimeout(quiet);
        quiet = setTimeout(() => { a.hidden = true; }, time);
    }

    Scena.onTap = (x, y) => {
        const near = TESORI.filter(t => !t.notte || Scena.isNight && !stage.classList.contains('senza-gl')).map(t => [t, Math.hypot(t.at[0] - x, t.at[1] - y) / Math.max(t.r, 15 / Scena.cam.z)]).filter(t => t[1] < 1).sort((a, b) => a[1] - b[1])[0];
        if (!near) return false;
        const t = near[0];
        Scena.start(t.id);
        if (!found.has(t.id)) {
            found.add(t.id);
            save();
            [60, 110].forEach((r, i) => setTimeout(() => Scena.ring(...t.at, r, i ? '#ffffff' : '#C22A12', 5, 1), i * 150));
            const group = t.notte ? BY_NIGHT : BY_DAY;
            say('Trovato! ' + t.nome, count(group));
            if (group.every(g => found.has(g.id))) say(t.notte ? 'Hai trovato tutto quello che esce di notte.' : 'Hai trovato tutto quello che si nascondeva nel disegno.', '', 6000);
            if (open === 'taccuino') { clue = t.id; notebook(); }
        }
        return true;
    };

    /* ---- Time ---- */

    const slider = $('velocita'), pause = $('b-pausa'), clock = $('b-tempo'), panel = $('tempo-mappa');
    let kept = 1;
    function setSpeed(v, hold) {
        v = Math.round(v * 10) / 10;
        if (Math.abs(v) < 0.25) v = 0;
        if (Math.abs(v - 1) < 0.15) v = 1;
        if (Math.abs(v + 1) < 0.15) v = -1;
        Scena.speed = v;
        if (!hold) slider.value = v;
        if (v) kept = v;
        const many = String(Math.abs(v)).replace('.', ',');
        $('velocita-val').textContent = v ? (v < 0 ? '−' : '') + '×' + many : 'fermo';
        panel.classList.toggle('indietro', v < 0);
        // a clock while time runs as usual or the slider is open, otherwise what time is doing
        clock.innerHTML = v === 1 || !panel.hidden ? icon('tempo') : v ? `<span>${v < 0 ? '−' : '×'}${many}</span>` : icon('pausa');
        clock.classList.toggle('diverso', v !== 1);
        clock.title = 'Il tempo nella mappa' + (v === 1 ? '' : ': ' + $('velocita-val').textContent);
        clock.setAttribute('aria-label', clock.title);
        pause.innerHTML = icon(v ? 'pausa' : 'via');
        pause.setAttribute('aria-label', v ? 'Ferma il tempo' : 'Fai scorrere il tempo');
        pause.title = pause.getAttribute('aria-label');
    }
    slider.addEventListener('input', () => { back = null; setSpeed(+slider.value, true); });
    slider.addEventListener('change', () => setSpeed(Scena.speed));
    pause.addEventListener('click', () => { back = null; setSpeed(Scena.speed ? 0 : kept); });

    // The slider stays folded in its button, out of the way of the drawing
    function unfold(on) {
        panel.hidden = !on;
        clock.setAttribute('aria-expanded', on);
        setSpeed(Scena.speed);
    }
    clock.addEventListener('click', () => { unfold(panel.hidden); if (!panel.hidden) slider.focus({ preventScroll: true }); });
    stage.addEventListener('pointerdown', e => { if (!e.target.closest('.hud')) unfold(false); });

    // Touching the magic clock in the castle turns time back for a while
    let back = null;
    Scena.onTouch(name => {
        if (name !== 'tempo' || back) return;
        const was = Scena.speed;
        const mine = back = {};
        say('La GiraTempo: per un po’ il tempo torna indietro.');
        setTimeout(() => back === mine && setSpeed(-3), 700);
        setTimeout(() => { if (back === mine) { back = null; setSpeed(was); } }, 5200);
    });

    /* ---- Buttons and keys ---- */

    $('b-taccuino').addEventListener('click', () => open === 'taccuino' ? close() : notebook());
    $('b-tutto').addEventListener('click', () => frame(!framed));

    // The whole drawing, without signs and controls
    let framed = false;
    function frame(on) {
        if (on && open) close();
        framed = on;
        document.body.classList.toggle('quadro', on);
        $('b-tutto').setAttribute('aria-pressed', on);
        Scena.whole(on);
    }

    // Day and night
    function light(now) {
        const root = document.documentElement, c = getComputedStyle(root).getPropertyValue('--bg').trim();
        Scena.night(root.dataset.theme === 'dark', [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255), now);
    }
    $('b-notte').addEventListener('click', () => {
        const root = document.documentElement;
        root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
        try { localStorage.setItem('spaziotempo-luce', root.dataset.theme === 'dark' ? 'notte' : 'giorno'); } catch (e) { }
        light();
        if (open === 'taccuino') notebook();
    });
    light(true);
    $('b-piu').addEventListener('click', () => zoom(1.5));
    $('b-meno').addEventListener('click', () => zoom(1 / 1.5));
    function zoom(k) {
        const v = Scena.view, c = Scena.cam, z = c.z * k;
        const x = c.x - v.right / 2 / c.z, y = c.y - v.bottom / 2 / c.z;
        Scena.flyTo(x, y, Math.min(v.w - v.right, v.h - v.bottom) / z, 0.35);
    }
    const places = [[1980, 200, 560], [3776, 200, 620], [445, 1475, 700], [1335, 1900, 620], [3100, 900, 900], [330, 400, 800], [3945, 1090, 640], [2355, 960, 620], [650, 1650, 1100], [2328, 150, 480], [3850, 760, 800], [1150, 380, 560], [1900, 940, 700], [2920, 1900, 620], [1800, 1500, 620]];
    let last = -1;
    $('b-caso').addEventListener('click', () => {
        if (framed) frame(false);
        if (open && open !== 'taccuino') close();
        let i;
        do i = Math.floor(Math.random() * places.length); while (i === last);
        last = i;
        Scena.flyTo(...places[i], 1.7);
    });
    addEventListener('keydown', e => {
        if (e.key === 'Escape' && !panel.hidden) { if (panel.contains(document.activeElement)) clock.focus(); return unfold(false); }
        if (e.key === 'Escape' && open) return close();
        if (e.key === 'Escape' && framed) return frame(false);
        if (e.target.closest('input') || e.metaKey || e.ctrlKey || e.altKey) return;
        const c = Scena.cam, d = 160 / c.z;
        const go = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d] }[e.key];
        if (go && e.target === stage) {
            e.preventDefault();
            const v = Scena.view;
            Scena.flyTo(c.x - v.right / 2 / c.z + go[0], c.y - v.bottom / 2 / c.z + go[1], Math.min(v.w - v.right, v.h - v.bottom) / c.z, 0.3);
        } else if (e.key === '+' || e.key === '=') zoom(1.5);
        else if (e.key === '-') zoom(1 / 1.5);
        else if (e.key === ' ' && (e.target === stage || e.target === document.body)) { e.preventDefault(); pause.click(); }
    });
    addEventListener('resize', cover);
    addEventListener('hashchange', () => show(location.hash.slice(1)));

    setSpeed(Scena.speed);
    refresh();
    Scena.run();
    Scena.ready.then(() => {
        const id = location.hash.slice(1);
        if (PROBLEMI.some(p => p.id === id)) show(id);
    }).catch(e => {
        console.error(e);
        // No WebGL: the still drawing follows the camera, the rest works the same
        stage.classList.add('senza-gl', 'pronta');
        Scena.eachFrame(() => {
            const z = Scena.cam.z;
            stage.style.backgroundSize = `${Scena.W * z}px ${Scena.H * z}px`;
            stage.style.backgroundPosition = Scena.toScreen(0, 0).map(v => v + 'px').join(' ');
        });
        const id = location.hash.slice(1);
        if (id) show(id);
    });
})();
