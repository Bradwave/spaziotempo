// The pictures arrive in dots, like a print: first ink on paper, then the dots open and the picture is there.
// A cell is all ink, all paper or all open: no shades, no fades
const Retino = (() => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clamp = v => Math.max(0, Math.min(1, v));
    // In which order the 64 cells of a block of 8 × 8 change: each as far as it can be from the ones before
    const ORDER = Array.from({ length: 64 }, (_, i) => {
        const x = i & 7, y = i >> 3;
        let v = 0;
        for (let b = 0; b < 3; b++) v = v << 2 | ((x ^ y) >> b & 1) << 1 | y >> b & 1;
        return (v + 0.5) / 64;
    });
    const colour = name => parseInt(getComputedStyle(document.documentElement).getPropertyValue(name).trim().slice(1), 16);

    // paint(ctx, w, h) draws the picture at one pixel for each cell. The step that comes back wants how much ink there
    // is and how open it is, from 0 to 1: it opens from the middle
    function screen(canvas, cell, w, h, paint) {
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        return (ink, open) => {
            const cols = Math.ceil(w() / cell), rows = Math.ceil(h() / cell);
            if (canvas.width !== cols || canvas.height !== rows) {
                Object.assign(canvas, { width: cols, height: rows });
                Object.assign(canvas.style, { width: cols * cell + 'px', height: rows * cell + 'px' });
            }
            if (!cols || !rows) return;
            ctx.clearRect(0, 0, cols, rows);
            paint(ctx, cols, rows);
            const image = ctx.getImageData(0, 0, cols, rows), d = image.data, dark = document.documentElement.dataset.theme === 'dark';
            const colours = ['--bg', '--dots'].map(colour).map(c => [c >> 16, c >> 8 & 255, c & 255]), far = Math.hypot(cols, rows) / 2;
            for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i += 4) {
                const order = ORDER[(y & 7) << 3 | x & 7];
                if (open && open * 1.6 - Math.hypot(x - cols / 2, y - rows / 2) / far * 0.6 > order) { d[i + 3] = 0; continue; }
                const light = (d[i] * 0.3 + d[i + 1] * 0.55 + d[i + 2] * 0.15) / 255;
                // by day the ink is what is dark, by night what is light
                const tone = clamp(((dark ? light * 0.75 : 1 - light) - 0.12) * 1.25) * d[i + 3] / 255;
                const c = colours[+(tone * ink > order)];
                d[i] = c[0];
                d[i + 1] = c[1];
                d[i + 2] = c[2];
                d[i + 3] = 255;
            }
            ctx.putImageData(image, 0, 0);
        };
    }

    // Over the map, until it is ready. progress() says how much of it has arrived: the ink and the line that draws the
    // mark follow it, never faster than INK. open() waits for them, and comes back when nothing is left
    function map(stage, mark, paint, progress) {
        const INK = 800, OPEN = 700;
        const canvas = document.createElement('canvas'), cell = innerWidth < 600 ? 3 : 4;
        const step = screen(canvas, cell, () => stage.clientWidth, () => stage.clientHeight, (ctx, w, h) => paint(ctx, cell));
        const lines = mark.querySelectorAll('.tratto *');
        let ink = 0, last = 0, since = 0, finish = null;
        canvas.className = 'retino';
        mark.before(canvas);
        const tick = now => {
            ink = calm ? progress() : Math.min(progress(), ink + (last ? Math.min(50, now - last) : 0) / INK);
            last = now;
            for (const line of lines) line.style.strokeDashoffset = 1 - ink;
            if (finish && (ink >= 1 || calm)) {
                since ||= now;
                mark.remove();
                const open = calm ? 1 : (now - since) / OPEN;
                if (open >= 1) {
                    canvas.remove();
                    return finish();
                }
                step(1, open);
            } else step(ink, 0);
            requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        return { open: () => new Promise(done => { finish = done; }) };
    }

    // Over a picture of a problem, the first time it is seen
    const seen = new Set();
    function picture(img) {
        if (calm || seen.has(img.src) || !img.offsetWidth) return;
        const INK = 320, OPEN = 420;
        const canvas = document.createElement('canvas');
        canvas.className = 'retino';
        Object.assign(canvas.style, { left: img.offsetLeft + 'px', top: img.offsetTop + 'px' });
        const step = screen(canvas, 3, () => img.offsetWidth, () => img.offsetHeight, (ctx, w, h) => {
            const { naturalWidth: a, naturalHeight: b } = img, k = Math.min(w / a, h / b);
            if (img.complete && a) ctx.drawImage(img, (w - a * k) / 2, (h - b * k) / 2, a * k, b * k);
        });
        img.after(canvas);
        step(0, 0);
        const start = () => {
            seen.add(img.src);
            let first = 0;
            const tick = now => {
                const t = now - (first ||= now);
                if (t >= INK + OPEN || !canvas.isConnected) return canvas.remove();
                step(Math.min(1, t / INK), Math.max(0, (t - INK) / OPEN));
                requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
        };
        if (img.complete && img.naturalWidth) start();
        else {
            img.addEventListener('load', start, { once: true });
            img.addEventListener('error', () => canvas.remove(), { once: true });
        }
    }

    return { map, picture };
})();
