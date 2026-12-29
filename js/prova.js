// Only for comparing the three hourglasses: remove this file once one is chosen
(() => {
    const bar = document.createElement('div');
    bar.className = 'prova hud';
    for (const [m, name] of [['gira', '1 Turn'], ['dondola', '2 Rock'], ['logo', '3 Logo']]) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = name;
        b.addEventListener('click', () => pick(m));
        b.dataset.m = m;
        bar.append(b);
    }
    document.getElementById('scena').append(bar);
    bar.addEventListener('pointerdown', e => e.stopPropagation());
    function pick(m) {
        Clessidra.choose(m);
        for (const b of bar.children) b.setAttribute('aria-pressed', b.dataset.m === m);
        history.replaceState(null, '', '?idea=' + m + location.hash);
    }
    const asked = new URLSearchParams(location.search).get('idea');
    pick(['gira', 'dondola', 'logo'].includes(asked) ? asked : 'gira');
})();
