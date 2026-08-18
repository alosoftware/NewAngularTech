(() => {
    'use strict';
    const element = document.querySelector('#apiKeysTable');
    if (!element || typeof Tabulator === 'undefined') return;
    const data = JSON.parse(document.querySelector('#apiKeysTableData')?.textContent || '[]');
    const modalElement = document.querySelector('#apiKeyEditorModal');
    const modal = bootstrap.Modal.getOrCreateInstance(modalElement);
    const escapeHtml = value => {
        const span = document.createElement('span');
        span.textContent = value ?? '';
        return span.innerHTML;
    };
    const formatDate = value => value
        ? new Intl.DateTimeFormat('it-IT', {dateStyle: 'short', timeStyle: 'short'}).format(new Date(value))
        : '—';
    const toLocalInput = value => {
        if (!value) return '';
        const date = new Date(value);
        const offset = date.getTimezoneOffset();
        return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 16);
    };
    const copyValue = async (value, button) => {
        if (!value) return;
        try {
            await navigator.clipboard.writeText(value);
        } catch (_) {
            const input = document.createElement('textarea');
            input.value = value;
            input.style.position = 'fixed';
            input.style.opacity = '0';
            document.body.appendChild(input);
            input.select();
            document.execCommand('copy');
            input.remove();
        }
        iziToast.success({title: 'Chiave copiata', message: 'La chiave API è stata copiata negli appunti.', position: 'topRight', timeout: 2500});
    };
    const openEditor = row => {
        document.querySelector('#apiKeyEditorId').value = row.id;
        document.querySelector('#apiKeyEditorName').value = row.name;
        document.querySelector('#apiKeyEditorExpires').value = toLocalInput(row.expires_at);
        document.querySelector('#apiKeyEditorPunches').checked = Boolean(row.can_create_punches);
        document.querySelector('#apiKeyEditorActive').checked = Boolean(row.is_active);
        const value = document.querySelector('#apiKeyEditorValue');
        const unavailable = document.querySelector('#apiKeyUnavailable');
        value.value = row.plain_key || '';
        value.placeholder = row.plain_key ? '' : 'Valore non recuperabile';
        unavailable.hidden = Boolean(row.plain_key);
        value.closest('.api-key-modal-value').querySelector('button').disabled = !row.plain_key;
        document.querySelector('#apiKeyEditorTitle').textContent = row.name;
        modal.show();
    };

    const table = new Tabulator(element, {
        data,
        index: 'id',
        height: '100%',
        layout: 'fitColumns',
        pagination: true,
        paginationSize: 10,
        paginationSizeSelector: [10, 20, 50],
        paginationCounter: 'rows',
        locale: 'it-it',
        langs: {'it-it': {pagination: {page_size: 'Righe per pagina', first: 'Prima', last: 'Ultima', prev: 'Precedente', next: 'Successiva', counter: {showing: 'Visualizzate', of: 'di', rows: 'chiavi', pages: 'pagine'}}}},
        placeholder: 'Nessuna chiave API configurata per l’azienda attiva',
        initialSort: [{column: 'created_at', dir: 'desc'}],
        columns: [
            {title: 'Chiave', field: 'name', minWidth: 240, widthGrow: 1.5, formatter: cell => {
                const row = cell.getRow().getData();
                return `<span class="user-cell-copy"><strong>${escapeHtml(row.name)}</strong><small>${escapeHtml(row.key_prefix)}••••</small></span>`;
            }},
            {title: 'Permessi', field: 'can_create_punches', width: 155, formatter: cell => cell.getValue() ? '<span class="api-key-permission">Bollature</span>' : '<span class="api-key-muted">Nessuno</span>'},
            {title: 'Stato', field: 'is_active', width: 115, hozAlign: 'center', formatter: cell => `<span class="employee-status ${cell.getValue() ? 'active' : 'suspended'}">${cell.getValue() ? 'Attiva' : 'Disattivata'}</span>`},
            {title: 'Scadenza', field: 'expires_at', width: 155, formatter: cell => formatDate(cell.getValue())},
            {title: 'Ultimo utilizzo', field: 'last_used_at', width: 175, formatter: cell => {
                const row = cell.getRow().getData();
                return `<span class="api-key-date">${formatDate(row.last_used_at)}<small>${escapeHtml(row.last_used_ip || '')}</small></span>`;
            }},
            {title: 'Creata il', field: 'created_at', width: 155, formatter: cell => formatDate(cell.getValue())},
            {title: 'Copia', field: 'copy', width: 82, headerSort: false, hozAlign: 'center', formatter: cell => `<button class="api-table-copy" type="button" aria-label="Copia chiave" title="Copia chiave" ${cell.getRow().getData().plain_key ? '' : 'disabled'}><img src="assets/vendor/bootstrap-icons/icons/copy.svg" alt=""></button>`},
            {title: 'Azioni', field: 'actions', width: 68, headerSort: false, hozAlign: 'center', formatter: () => '<button class="user-edit-button" type="button" aria-label="Modifica chiave"><img src="assets/vendor/bootstrap-icons/icons/pencil.svg" alt=""></button>'}
        ]
    });
    table.on('cellClick', (event, cell) => {
        const field = cell.getColumn().getField();
        const row = cell.getRow().getData();
        if (field === 'copy' && row.plain_key) {
            event.stopPropagation();
            copyValue(row.plain_key, event.target.closest('button'));
        } else if (field === 'actions') {
            event.stopPropagation();
            openEditor(row);
        }
    });
    table.on('rowDblClick', (_event, row) => openEditor(row.getData()));
    let timer;
    document.querySelector('#apiKeysTableSearch')?.addEventListener('input', event => {
        clearTimeout(timer);
        timer = setTimeout(() => {
            const query = event.target.value.trim().toLowerCase();
            query
                ? table.setFilter(row => [row.name, row.key_prefix, row.last_used_ip, row.is_active ? 'attiva' : 'disattivata', row.can_create_punches ? 'bollature' : 'nessuno'].some(value => String(value || '').toLowerCase().includes(query)))
                : table.clearFilter();
        }, 150);
    });
    document.querySelectorAll('.api-copy-button').forEach(button => button.addEventListener('click', () => {
        const target = document.getElementById(button.dataset.copyTarget);
        copyValue(target instanceof HTMLInputElement ? target.value : target.textContent, button);
    }));
})();
