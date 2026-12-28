document.addEventListener('DOMContentLoaded', () => {
    const STORAGE_KEY = 'spaziotempo-progress-v1';
    const triggers = Array.from(document.querySelectorAll('.js-modal-trigger'));
    const hudCount = document.getElementById('hud-count');
    const hudReset = document.getElementById('hud-reset');

    let progress = { visited: [], solved: [] };
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
        if (saved && Array.isArray(saved.visited) && Array.isArray(saved.solved)) {
            progress = saved;
        }
    } catch (e) {}

    const visitedSet = new Set(progress.visited);
    const solvedSet = new Set(progress.solved);
    let activeIndex = -1;

    function saveProgress() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify({
                visited: Array.from(visitedSet),
                solved: Array.from(solvedSet)
            }));
        } catch (e) {}
    }

    function syncUI() {
        triggers.forEach((btn) => {
            const id = btn.id;
            const solved = solvedSet.has(id);
            const visited = !solved && visitedSet.has(id);
            btn.classList.toggle('is-solved', solved);
            btn.classList.toggle('is-visited', visited);
        });

        if (hudCount) {
            hudCount.textContent = `${solvedSet.size} / ${triggers.length}`;
        }
        if (hudReset) {
            hudReset.classList.toggle('is-hidden', solvedSet.size === 0 && visitedSet.size === 0);
        }

        document.querySelectorAll('.modal-solve-btn').forEach((btn) => {
            const solved = solvedSet.has(btn.dataset.problemId);
            btn.classList.toggle('is-solved', solved);
            btn.textContent = solved ? 'Risolto ✓' : 'Segna risolto';
        });
    }

    function closeAllModals() {
        document.querySelectorAll('.modal.is-active').forEach(($modal) => {
            $modal.classList.remove('is-active');
        });
        activeIndex = -1;
    }

    function openByIndex(idx) {
        const wrapped = (idx + triggers.length) % triggers.length;
        const trigger = triggers[wrapped];
        const target = document.getElementById(trigger.dataset.target);
        if (!target) return;

        closeAllModals();
        target.classList.add('is-active');
        activeIndex = wrapped;
        visitedSet.add(trigger.id);
        saveProgress();
        syncUI();
    }

    // Wire map pins and inject prev / solve / next bar into each modal
    triggers.forEach((trigger, index) => {
        const target = document.getElementById(trigger.dataset.target);
        trigger.setAttribute('aria-label', `${trigger.textContent.trim()}. ${trigger.getAttribute('tooltip') || ''}`);

        trigger.addEventListener('click', () => openByIndex(index));

        if (target) {
            const box = target.querySelector('.box');
            if (box && !box.querySelector('.modal-nav-bar')) {
                const bar = document.createElement('div');
                bar.className = 'modal-nav-bar';

                const prevBtn = document.createElement('button');
                prevBtn.type = 'button';
                prevBtn.className = 'modal-nav-btn';
                prevBtn.textContent = '← Prec';
                prevBtn.addEventListener('click', () => openByIndex(index - 1));

                const solveBtn = document.createElement('button');
                solveBtn.type = 'button';
                solveBtn.className = 'modal-nav-btn modal-solve-btn';
                solveBtn.dataset.problemId = trigger.id;
                solveBtn.addEventListener('click', () => {
                    if (solvedSet.has(trigger.id)) {
                        solvedSet.delete(trigger.id);
                    } else {
                        solvedSet.add(trigger.id);
                    }
                    saveProgress();
                    syncUI();
                });

                const nextBtn = document.createElement('button');
                nextBtn.type = 'button';
                nextBtn.className = 'modal-nav-btn';
                nextBtn.textContent = 'Succ →';
                nextBtn.addEventListener('click', () => openByIndex(index + 1));

                bar.append(prevBtn, solveBtn, nextBtn);
                box.appendChild(bar);
            }
        }
    });

    document.querySelectorAll('.modal-background, .modal-close').forEach(($close) => {
        $close.addEventListener('click', closeAllModals);
    });

    if (hudReset) {
        hudReset.addEventListener('click', () => {
            visitedSet.clear();
            solvedSet.clear();
            saveProgress();
            syncUI();
        });
    }

    document.addEventListener('keydown', (event) => {
        if (activeIndex < 0) return;
        if (event.key === 'Escape') {
            closeAllModals();
        } else if (event.key === 'ArrowRight') {
            openByIndex(activeIndex + 1);
        } else if (event.key === 'ArrowLeft') {
            openByIndex(activeIndex - 1);
        }
    });

    syncUI();
});