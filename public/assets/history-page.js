(() => {
    'use strict';
    const search = document.querySelector('#historyTableSearch');
    const rows = [...document.querySelectorAll('#historyTable tbody tr[data-search]')];
    const count = document.querySelector('#historyVisibleCount');
    search?.addEventListener('input', () => {
        const term = search.value.trim().toLocaleLowerCase('it');
        let visible = 0;
        rows.forEach((row) => {
            const match = term === '' || row.dataset.search.includes(term);
            row.hidden = !match;
            if (match) visible += 1;
        });
        if (count) count.textContent = String(visible);
    });
})();
