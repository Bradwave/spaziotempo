// With a finger the slider itself does not get the touch (style.css): its row does, and lets the sheet scroll up and
// down. Only a movement to the side, or a clean tap, changes the value. The same as in the other tools of bradwave
{
    const SLOP = 6;
    let held = null, tapped = null, swallow = false;

    const guarded = input => getComputedStyle(input).pointerEvents === 'none' && !input.disabled;

    // The slider under a point: of two on the same line, the one with the nearest handle
    function under(e) {
        let best = null;
        for (const input of e.target.parentElement ? document.querySelectorAll('input[type="range"]') : []) {
            if (!input.parentElement.contains(e.target) || e.target.closest('button, a, input:not([type="range"])')) continue;
            const box = input.getBoundingClientRect();
            if (!box.width || e.clientX < box.left - 8 || e.clientX > box.right + 8 || e.clientY < box.top - 4 || e.clientY > box.bottom + 4) continue;
            if (!guarded(input)) continue;
            const min = +input.min || 0, max = input.max === '' ? 100 : +input.max;
            const far = Math.abs(e.clientX - box.left - (input.value - min) / (max - min) * box.width);
            if (!best || far < best.far) best = { input, box, min, max, far };
        }
        return best;
    }

    function set({ input }, value) {
        const before = input.value;
        input.value = value;
        if (input.value !== before) input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    const settle = ({ input }) => input.dispatchEvent(new Event('change', { bubbles: true }));

    document.addEventListener('pointerdown', e => {
        tapped = null;
        swallow = false;
        if (!e.isPrimary) { held = null; return; } // two fingers: a zoom
        if (e.button) return;
        const found = under(e);
        held = found && { ...found, id: e.pointerId, x: e.clientX, y: e.clientY, from: +found.input.value, moving: false };
    });
    document.addEventListener('pointermove', e => {
        if (!held || e.pointerId !== held.id) return;
        const dx = e.clientX - held.x, dy = e.clientY - held.y;
        if (!held.moving) {
            if (Math.abs(dx) < SLOP && Math.abs(dy) < SLOP) return;
            if (Math.abs(dy) > Math.abs(dx)) { held = null; return; }
            Object.assign(held, { moving: true, x: e.clientX });
            held.input.classList.add('moving');
            return;
        }
        set(held, held.from + dx / held.box.width * (held.max - held.min));
    });
    for (const type of ['pointerup', 'pointercancel']) {
        document.addEventListener(type, e => {
            if (!held || e.pointerId !== held.id) return;
            held.input.classList.remove('moving');
            if (held.moving) { settle(held); swallow = true; }
            else if (type === 'pointerup') tapped = held;
            held = null;
        });
    }
    // The browser sends no click when a tap only stops a page that was still scrolling
    document.addEventListener('click', e => {
        if (tapped && e.isTrusted) {
            const { box, min, max } = tapped;
            e.preventDefault();
            set(tapped, min + Math.max(0, Math.min(1, (e.clientX - box.left) / box.width)) * (max - min));
            settle(tapped);
        } else if (swallow) {
            e.preventDefault();
            e.stopPropagation();
        }
        tapped = null;
        swallow = false;
    }, true);
}
