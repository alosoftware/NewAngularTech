(() => {
    'use strict';
    const modalElement = document.querySelector('#cedolixConfirmModal');
    if (!modalElement || typeof bootstrap === 'undefined') return;
    const modal = bootstrap.Modal.getOrCreateInstance(modalElement);
    const title = document.querySelector('#cedolixConfirmTitle');
    const message = document.querySelector('#cedolixConfirmMessage');
    const accept = document.querySelector('#cedolixConfirmAccept');
    let resolveCurrent = null;

    window.cedolixConfirm = (text, options = {}) => new Promise(resolve => {
        if (resolveCurrent) resolveCurrent(false);
        resolveCurrent = resolve;
        title.textContent = options.title || 'Conferma operazione';
        message.textContent = text || 'Vuoi procedere con questa operazione?';
        accept.textContent = options.confirmLabel || 'Conferma';
        accept.classList.toggle('cedolix-confirm-danger', options.variant === 'danger');
        modal.show();
    });
    accept.addEventListener('click', () => {
        const resolve = resolveCurrent;
        resolveCurrent = null;
        modal.hide();
        if (resolve) resolve(true);
    });
    modalElement.addEventListener('hidden.bs.modal', () => {
        const resolve = resolveCurrent;
        resolveCurrent = null;
        if (resolve) resolve(false);
    });

    const approvedForms = new WeakSet();
    document.addEventListener('submit', async event => {
        const form = event.target;
        if (!(form instanceof HTMLFormElement)) return;
        if (approvedForms.has(form)) {
            approvedForms.delete(form);
            return;
        }
        const submitter = event.submitter;
        const source = submitter?.dataset.confirm ? submitter : (form.dataset.confirm ? form : null);
        if (!source) return;
        event.preventDefault();
        const confirmed = await window.cedolixConfirm(source.dataset.confirm, {
            title: source.dataset.confirmTitle,
            confirmLabel: source.dataset.confirmLabel,
            variant: source.dataset.confirmVariant
        });
        if (!confirmed) return;
        approvedForms.add(form);
        form.requestSubmit(submitter || undefined);
    }, true);
})();
