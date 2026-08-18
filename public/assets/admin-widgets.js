(() => {
    'use strict';

    if (window.jQuery?.fn?.jstree) {
        window.jQuery('[data-jstree-field]').each(function () {
            const tree = window.jQuery(this);
            const field = this.dataset.jstreeField;
            const hiddenContainer = this.parentElement.querySelector('.jstree-hidden-values');
            const sync = (_, data) => {
                const instance = data?.instance || tree.jstree(true);
                const selected = instance.get_selected(true).filter((node) => node.data?.value || node.li_attr?.['data-value']);
                hiddenContainer.replaceChildren(...selected.map((node) => {
                    const input = document.createElement('input');
                    input.type = 'hidden';
                    const inputField = node.data?.field || node.li_attr?.['data-field'] || field;
                    input.name = `${inputField}[]`;
                    input.value = node.data?.value || node.li_attr['data-value'];
                    return input;
                }));
            };
            tree.on('ready.jstree changed.jstree', sync).jstree({
                core: {
                    themes: { name: 'default', dots: true, icons: true, responsive: true },
                    multiple: true
                },
                checkbox: {
                    three_state: true,
                    cascade: 'up+down',
                    keep_selected_style: false,
                    tie_selection: true
                },
                plugins: ['checkbox', 'wholerow']
            });
        });
    }

    document.querySelectorAll('.resource-picker').forEach((picker) => {
        const input = picker.querySelector('input[type="hidden"]');
        const toggle = picker.querySelector('.resource-picker-toggle');
        const label = toggle.querySelector('.picker-label');
        const selected = [...picker.querySelectorAll('.resource-option')].find((option) => option.dataset.value === input.value);

        const applyOption = (option) => {
            input.value = option.dataset.value;
            label.textContent = option.dataset.label;
            const oldVisual = toggle.querySelector('.picker-swatch, .picker-icon');
            const newVisual = option.querySelector('.picker-swatch, .picker-icon')?.cloneNode(true);
            if (oldVisual && newVisual) oldVisual.replaceWith(newVisual);
            picker.querySelectorAll('.resource-option').forEach((item) => item.classList.toggle('active', item === option));
        };

        if (selected) applyOption(selected);
        picker.querySelectorAll('.resource-option').forEach((option) => {
            option.addEventListener('click', () => applyOption(option));
        });
    });
})();
