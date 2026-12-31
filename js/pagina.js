// Markers, sheet, notebook, time control
(() => {
    const $ = id => document.getElementById(id);
    const stage = $('scena'), sheet = $('foglio'), signs = $('segnavia');
    const icon = n => `<svg class="ic"><use href="#i-${n}"/></svg>`;
    const phone = matchMedia('(max-width: 768px)');

    /* ---- What is remembered ---- */

    const KEY = 'spaziotempo-progress-v1', KEY_FOUND = 'spaziotempo-trovati-v1', KEY_GIVEN = 'spaziotempo-risposte-v1';
    const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
    const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
    const old = read(KEY, {});
    const list = v => Array.isArray(v) ? v : [];
    const visited = new Set(list(old.visited)), solved = new Set(list(old.solved)), found = new Set(list(read(KEY_FOUND, [])));
    // The answers given: { problem: { testo, ok, volte } }
    const given = Object.assign(Object.create(null), read(KEY_GIVEN, {}));
    const hand = (id, testo, ok) => { given[id] = { testo, ok, volte: ((given[id] || {}).volte || 0) + (ok === undefined ? 0 : 1) }; write(KEY_GIVEN, given); };
    const save = () => { write(KEY, { visited: [...visited], solved: [...solved] }); write(KEY_FOUND, [...found]); };

    /* ---- The codes of the teacher ---- */

    const KEY_OPEN = 'spaziotempo-aperti';      // forgotten when the page is closed
    const unlocked = { aiuti: [], soluzioni: [] };
    try { Object.assign(unlocked, JSON.parse(sessionStorage.getItem(KEY_OPEN))); } catch (e) { }
    const isOpen = (what, id) => unlocked[what].includes('*') || unlocked[what].includes(id);
    const keep = () => { try { sessionStorage.setItem(KEY_OPEN, JSON.stringify(unlocked)); } catch (e) { } };
    // The code opens `what` it is for; the one of the solutions opens everything. `id` is a problem, or '*' for all
    function unlock(code, id) {
        const c = code.trim().toLowerCase(), all = c === CODICI.soluzioni, some = all || c === CODICI.aiuti;
        if (some) unlocked.aiuti.push(id);
        if (all) unlocked.soluzioni.push(id);
        if (some) keep();
        return { aiuti: some, soluzioni: all };
    }
    // A small field for the code, after `place`. then(what it opened) returns false if it was not the right one
    function askCode(button, place, id, then) {
        const old = sheet.querySelector('.codice');
        if (old) old.remove();
        sheet.querySelectorAll('[data-lucchetto]').forEach(b => b.setAttribute('aria-expanded', false));
        if (old && old.from === button) return;
        const form = document.createElement('form');
        form.className = 'codice campo';
        form.from = button;
        form.innerHTML = '<input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="codice" aria-label="Codice"><button class="btn">Apri</button><span role="status"></span>';
        button.setAttribute('aria-expanded', true);
        form.addEventListener('submit', e => {
            e.preventDefault();
            const input = form.querySelector('input'), got = unlock(input.value, id);
            if (then(got) === false) { form.querySelector('span').textContent = got.aiuti ? 'Questo apre solo gli aiuti.' : 'Non è questo.'; input.select(); }
        });
        place.after(form);
        form.querySelector('input').focus();
    }

    let open = null;    // problem id, 'taccuino' or null
    let stopToy = null, clue = null;

    /* ---- Markers ---- */

    const marks = PROBLEMI.map((p, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'segnavia' + (p.segno[0] > 3600 ? ' destra' : p.segno[0] < 500 ? ' sinistra' : '') + (p.segno[1] < 300 ? ' sotto' : '');
        b.innerHTML = `${i + 1}<span>${p.titolo}</span>`;
        b.setAttribute('aria-label', `${i + 1}. ${p.titolo}`);
        b.style.setProperty('--n', i);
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
            <div class="piede"><button type="button" class="btn" id="b-risolto"></button><button type="button" class="btn chiave" id="b-soluzione" data-lucchetto></button></div>
            <section id="soluzione" hidden></section></div>`;
        cover();
        sheet.querySelectorAll('.corpo img').forEach(Retino.picture);
        answers(p, $('risposta'));
        if (p.gioco) play(p, isOpen('aiuti', id));
        solution(p);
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

    // Something to try. With `help` it shows more; the button to get there asks for the code the first time
    function play(p, help) {
        if (stopToy) stopToy();
        const box = $('gioco');
        stopToy = GIOCHI[p.gioco](box, (ok, what) => { if (!solved.has(p.id) || !ok) hand(p.id, what, ok); if (ok) solve(p); }, help) || null;
        if (p.aiuto) helpButton(p, help);
        largeButton(box);
    }
    // The experiment takes all the room under the top strip
    function largeButton(box) {
        const b = document.createElement('button');
        const label = () => {
            const on = box.classList.contains('grande');
            b.title = on ? 'Torna al problema' : 'Ingrandisci';
            b.setAttribute('aria-label', b.title);
            b.innerHTML = icon(on ? 'piccolo' : 'grande');
        };
        b.type = 'button';
        b.className = 'icon-btn ingrandisci';
        b.addEventListener('click', () => { box.classList.toggle('grande'); label(); });
        label();
        box.querySelector('h3').append(b);
    }
    function helpButton(p, help) {
        const box = $('gioco'), title = box.querySelector('h3'), before = title.querySelector('.chiave'), large = title.querySelector('.ingrandisci'), b = document.createElement('button');
        if (before) before.remove();
        b.type = 'button';
        b.className = 'chiave';
        b.dataset.lucchetto = '';
        const free = isOpen('aiuti', p.id);
        b.innerHTML = icon(free ? 'aperto' : 'lucchetto') + 'Aiuto';
        b.title = free ? 'Mostra di più, o torna alla versione semplice' : 'Serve il codice di chi insegna';
        if (free) b.setAttribute('aria-pressed', help);
        b.addEventListener('click', () => {
            if (isOpen('aiuti', p.id)) return play(p, !help);
            askCode(b, title, p.id, got => got.aiuti && (play(p, true), solution(p), true));
        });
        large ? large.before(b) : title.append(b);
    }

    function solution(p) {
        const b = $('b-soluzione'), box = $('soluzione'), free = isOpen('soluzioni', p.id);
        const label = () => { b.innerHTML = icon(free ? 'aperto' : 'lucchetto') + (free && !box.hidden ? 'Nascondi soluzione' : 'Soluzione'); };
        const show = on => {
            box.hidden = !on;
            if (on && !box.firstChild) {
                box.innerHTML = '<h3>Soluzione</h3>' + SOLUZIONI[p.id];
                const picture = GIOCHI.disegni[p.id];
                if (picture) box.append(picture());
            }
            label();
        };
        b.onclick = () => {
            if (free) { show(box.hidden); if (!box.hidden) box.scrollIntoView({ block: 'nearest' }); return; }
            askCode(b, b.parentNode, p.id, got => {
                if (got.aiuti && p.aiuto) helpButton(p, false);     // what is being tried stays as it is
                if (!got.soluzioni) return false;
                sheet.querySelector('.codice').remove();
                solution(p);
                b.click();
            });
        };
        label();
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
        const was = given[p.id], result = document.createElement('p');
        result.className = 'esito';
        const tell = (text, good) => { result.textContent = text; result.classList.toggle('bene', !!good); };
        // Hands in an answer: what was written, whether it is right, what to say if it is not
        const check = (text, ok, hint) => {
            hand(p.id, text, ok);
            tell(ok ? 'Esatto!' : hint || 'Non ancora. Riprova.', ok);
            if (ok) solve(p);
        };
        const button = () => {
            const b = document.createElement('button');
            b.className = 'btn pieno';
            b.textContent = 'Controlla';
            return b;
        };
        if (p.scelte) {
            const grid = document.createElement('div'), go = button(), picked = new Set(), letter = i => 'ABCDE'[i];
            grid.className = 'scelte';
            const buttons = p.scelte.map(([text, ok], i) => {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'btn' + (solved.has(p.id) && was && was.ok && ok ? ' giusta' : '');
                b.innerHTML = `<b>${letter(i)}</b>${text}`;
                b.addEventListener('click', () => {
                    if (!p.piu && !picked.has(i)) picked.clear();
                    picked.has(i) ? picked.delete(i) : picked.add(i);
                    paint();
                    tell('');
                });
                grid.append(b);
                return b;
            });
            const paint = () => { buttons.forEach((b, i) => { b.classList.remove('giusta'); b.setAttribute('aria-pressed', picked.has(i)); }); go.disabled = !picked.size; };
            go.type = 'button';
            go.disabled = true;
            go.addEventListener('click', () => {
                const ok = p.scelte.every(([, right], i) => !!right === picked.has(i));
                if (ok) buttons.forEach((b, i) => { b.removeAttribute('aria-pressed'); b.classList.toggle('giusta', picked.has(i)); });
                else if (!p.piu) buttons[[...picked][0]].classList.add('sbagliata');
                check([...picked].sort().map(letter).join(', '), ok, p.piu ? 'Non ancora. Quanto si alza la fascia?' : 'Non è questa.');
            });
            box.append(grid, go, result);
        } else if (p.campo) {
            const form = document.createElement('form');
            form.className = 'campo';
            form.innerHTML = `<input type="text" ${p.campo.parola ? '' : 'inputmode="decimal"'} autocomplete="off" autocapitalize="off" aria-label="La tua risposta">${p.campo.unita || ''}`;
            const input = form.querySelector('input');
            if (was) input.value = was.testo;
            form.append(button());
            form.addEventListener('submit', e => {
                e.preventDefault();
                const raw = input.value.trim();
                if (!raw) return;
                const v = p.campo.parola ? raw : number(raw);
                if (!p.campo.parola && isNaN(v)) return tell('Scrivi un numero, per esempio 12,5.');
                check(raw, p.campo.ok(v), p.campo.vicino && p.campo.vicino(v));
            });
            box.append(form, result);
        } else if (p.ordine) {
            // tap to give each one its place: 1, 2, 3
            const { chi, cosa } = p.ordine, places = chi.map(() => cosa.map(() => 0)), go = button();
            chi.forEach(([name], r) => {
                const row = document.createElement('div');
                row.className = 'ordine';
                row.append(name);
                cosa.forEach((what, i) => {
                    const b = document.createElement('button');
                    b.type = 'button';
                    b.className = 'btn';
                    const paint = () => { b.innerHTML = `<b>${places[r][i] || '–'}</b>${what}`; b.setAttribute('aria-label', `${name}, ${what}: ${places[r][i] || 'nessun posto'}`); };
                    b.addEventListener('click', () => { places[r][i] = places[r][i] % cosa.length + 1; paint(); tell(''); });
                    paint();
                    row.append(b);
                });
                box.append(row);
            });
            tell('Tocca per dare il posto: 1, 2, 3. Chi salta insieme ha lo stesso posto.');
            go.type = 'button';
            go.addEventListener('click', () => {
                if (places.flat().includes(0)) return tell('Dai un posto a ogni mucca.');
                // 1, 3, 3 and 1, 2, 2 are the same order
                const rank = a => a.map(v => new Set(a.filter(w => w < v)).size + 1);
                const right = places.map((row, r) => String(rank(row)) === String(chi[r][1]));
                check(places.map((row, r) => `${chi[r][0]}: ${row.map((v, i) => v + ' ' + cosa[i]).join(', ')}`).join(' · '), right.every(Boolean), right.some(Boolean) ? 'Una delle due è giusta.' : '');
            });
            box.append(go, result);
        } else if (p.libera) {
            const area = document.createElement('textarea');
            area.rows = 3;
            area.placeholder = 'La tua strategia';
            area.setAttribute('aria-label', 'La tua risposta');
            if (was) area.value = was.testo;
            area.addEventListener('input', () => hand(p.id, area.value.trim()));
            box.append(area);
        }
    }

    /* ---- Notebook ---- */

    const BY_DAY = TESORI.filter(t => !t.notte), BY_NIGHT = TESORI.filter(t => t.notte);
    const count = list => `${list.filter(t => found.has(t.id)).length}/${list.length}`;

    function thumb(t) {
        const c = document.createElement('canvas'), s = Math.max(t.r * 2.3, 90), k = 4096 / 4200;
        c.width = c.height = 160;
        if (t.notte) {
            Promise.all([Scena.picture, Scena.people.decode()])
                .then(([picture]) => c.getContext('2d').drawImage(Scena.portrait(t.id, t.at, Math.max(t.r * 3, 90), picture, 160), 0, 0)).catch(() => { });
            return c;
        }
        Scena.picture.then(picture => c.getContext('2d').drawImage(picture, (Math.min(4200 - s, Math.max(0, t.at[0] - s / 2))) * k, Math.max(0, t.at[1] - s / 2) * k, s * k, s * k, 0, 0, 160, 160)).catch(() => { });
        return c;
    }

    function notebook() {
        if (framed) frame(false);
        if (stopToy) stopToy();
        stopToy = null;
        open = 'taccuino';
        Scena.focus.on = false;
        const some = solved.size || visited.size || found.size, teacher = unlocked.aiuti.includes('*');
        const safe = t => t.replace(/[&<]/g, c => c === '&' ? '&amp;' : '&lt;');
        // with the code of the solutions, what was answered to each problem
        const answer = id => {
            const g = given[id];
            if (!unlocked.soluzioni.includes('*') || !g || !g.testo) return '';
            return `<span class="data ${g.ok ? 'bene' : ''}">${safe(g.testo)}${g.ok === undefined ? '' : ` ${g.ok ? '✓' : '✗'} · ${g.volte === 1 ? '1 tentativo' : g.volte + ' tentativi'}`}</span>`;
        };
        sheet.innerHTML = head('Taccuino') + `<div class="corpo">
            <h3>Da trovare nel disegno <span>${count(BY_DAY)}</span></h3>
            <ul class="tesori"></ul><p class="indizio"></p>
            <div class="notturni"><h3>${icon('luna')}Solo di notte <span>${count(BY_NIGHT)}</span></h3>
            <ul class="tesori"></ul><p class="indizio"></p></div>
            <h3>Problemi <span>${solved.size}/${PROBLEMI.length}</span></h3>
            <ul class="elenco">${PROBLEMI.map((p, i) => `<li class="${solved.has(p.id) ? 'risolto' : ''}"><button type="button" data-p="${p.id}"><span class="numero">${i + 1}</span>${p.titolo}<small>${solved.has(p.id) ? 'risolto' : visited.has(p.id) ? 'letto' : ''}</small>${answer(p.id)}</button></li>`).join('')}</ul>
            <div class="piede">${some ? '<button type="button" class="btn" id="b-zero">Ricomincia da capo</button>' : ''}<button type="button" class="btn chiave" id="b-chi" data-lucchetto>${icon(teacher ? 'aperto' : 'lucchetto')}${teacher ? 'Richiudi tutto' : 'Per chi insegna'}</button></div></div>`;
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
        $('b-chi').addEventListener('click', e => {
            if (teacher) { unlocked.aiuti = []; unlocked.soluzioni = []; keep(); return notebook(); }
            askCode(e.currentTarget, e.currentTarget.parentNode, '*', got => got.aiuti && (notebook(), sheet.querySelector('.elenco').scrollIntoView({ block: 'nearest' }), true));
        });
        const zero = $('b-zero');
        if (zero) zero.addEventListener('click', () => {
            if (zero.dataset.sure) { visited.clear(); solved.clear(); found.clear(); for (const k in given) delete given[k]; write(KEY_GIVEN, given); clue = null; save(); notebook(); }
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

    // The hourglass moves it: see clessidra.js. Touching the magic clock in the castle turns it back for a while
    let back = false;
    Scena.onTouch(name => {
        if (name !== 'tempo' || back) return;
        back = true;
        say('La GiraTempo: per un po’ il tempo torna indietro.');
        setTimeout(() => Clessidra.rewind(4500), 700);
        setTimeout(() => { back = false; }, 5200);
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

    // iPhones cannot do it: better no button than one that does nothing
    if (document.fullscreenEnabled) {
        const b = $('b-schermo');
        b.hidden = false;
        b.addEventListener('click', () => {
            if (document.fullscreenElement) document.exitFullscreen();
            else document.documentElement.requestFullscreen().catch(() => { });
        });
        document.addEventListener('fullscreenchange', () => {
            const on = !!document.fullscreenElement;
            b.title = on ? 'Esci da schermo intero' : 'Schermo intero';
            b.setAttribute('aria-label', b.title);
            b.innerHTML = icon(on ? 'esci' : 'tutto');
        });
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
        const large = sheet.querySelector('.grande .ingrandisci');
        if (e.key === 'Escape' && large) return large.click();
        if (e.key === 'Escape' && open) return close();
        if (e.key === 'Escape' && framed) return frame(false);
        if (e.target.closest('input, textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
        const c = Scena.cam, d = 160 / c.z;
        const go = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d] }[e.key];
        if (go && e.target === stage) {
            e.preventDefault();
            const v = Scena.view;
            Scena.flyTo(c.x - v.right / 2 / c.z + go[0], c.y - v.bottom / 2 / c.z + go[1], Math.min(v.w - v.right, v.h - v.bottom) / c.z, 0.3);
        } else if (e.key === '+' || e.key === '=') zoom(1.5);
        else if (e.key === '-') zoom(1 / 1.5);
        else if (e.key === ' ' && (e.target === stage || e.target === document.body)) { e.preventDefault(); Clessidra.toggle(); }
    });
    addEventListener('resize', cover);
    addEventListener('hashchange', () => show(location.hash.slice(1)));

    refresh();
    Scena.run();
    const preview = new Image();
    preview.src = 'imgs/anteprima.webp';
    const veil = Retino.map(stage, $('segno'), (ctx, cell) => {
        const [x, y] = Scena.toScreen(0, 0), k = Scena.cam.z / cell;
        if (preview.naturalWidth) ctx.drawImage(preview, x / cell, y / cell, Scena.W * k, Scena.H * k);
    }, () => Scena.arrived);
    const unveil = () => veil.open().then(() => stage.classList.add('pronta'));     // now the signs, one by one
    Scena.ready.then(() => {
        unveil();
        const id = location.hash.slice(1);
        if (PROBLEMI.some(p => p.id === id)) show(id);
    }).catch(e => {
        console.error(e);
        // No WebGL: the still drawing follows the camera, the rest works the same
        stage.classList.add('senza-gl');
        const still = new Image();
        still.src = 'imgs/mappa.jpg';
        still.decode().catch(() => { }).then(unveil);
        Scena.eachFrame(() => {
            const z = Scena.cam.z;
            stage.style.backgroundSize = `${Scena.W * z}px ${Scena.H * z}px`;
            stage.style.backgroundPosition = Scena.toScreen(0, 0).map(v => v + 'px').join(' ');
        });
        const id = location.hash.slice(1);
        if (id) show(id);
    });
})();
