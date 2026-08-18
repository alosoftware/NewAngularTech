(() => {
    'use strict';

    const storageKey = 'cedolix-calculator';
    const launcher = document.querySelector('#calculatorLauncher');
    if (!launcher) return;

    const defaults = {
        visible: false,
        x: null,
        y: null,
        display: '0',
        accumulator: null,
        operator: null,
        waiting: false
    };

    let state = { ...defaults };
    try {
        state = { ...defaults, ...JSON.parse(localStorage.getItem(storageKey) || '{}') };
    } catch (_) {
        state = { ...defaults };
    }

    const style = document.createElement('style');
    style.textContent = `
        .cedolix-calculator {
            position: fixed;
            z-index: 1000;
            width: 292px;
            overflow: hidden;
            border: 1px solid var(--border);
            border-radius: 17px;
            color: var(--text);
            background: color-mix(in srgb, var(--surface) 96%, transparent);
            box-shadow: 0 22px 55px rgba(15, 25, 55, .22);
            backdrop-filter: blur(16px);
            user-select: none;
            opacity: 0;
            visibility: hidden;
            scale: .97;
            transition: opacity .16s, visibility .16s, scale .16s;
        }
        .cedolix-calculator.is-visible { opacity: 1; visibility: visible; scale: 1; }
        .calculator-bar {
            height: 43px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 0 11px 0 15px;
            border-bottom: 1px solid var(--border);
            color: var(--muted);
            font-size: .75rem;
            font-weight: 750;
            letter-spacing: .02em;
            background: var(--surface-2);
            cursor: grab;
            touch-action: none;
        }
        .calculator-bar:active { cursor: grabbing; }
        .calculator-close {
            width: 29px;
            height: 29px;
            display: grid;
            place-items: center;
            padding: 0;
            border: 0;
            border-radius: 8px;
            color: var(--muted);
            background: transparent;
            cursor: pointer;
        }
        .calculator-close:hover { color: var(--text); background: var(--border); }
        .calculator-close svg { width: 16px; height: 16px; }
        .calculator-display {
            min-height: 91px;
            display: flex;
            align-items: flex-end;
            justify-content: flex-end;
            padding: 19px 18px 15px;
            overflow: hidden;
            font-size: 2.15rem;
            font-weight: 700;
            letter-spacing: -.04em;
            white-space: nowrap;
            font-variant-numeric: tabular-nums;
            background: var(--surface);
        }
        .calculator-keys {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 7px;
            padding: 11px;
            background: var(--surface-2);
        }
        .calculator-key {
            height: 50px;
            border: 1px solid var(--border);
            border-radius: 10px;
            color: var(--text);
            font-size: 1rem;
            font-weight: 680;
            background: var(--surface);
            cursor: pointer;
            transition: background .12s, transform .08s;
        }
        .calculator-key:hover { background: var(--primary-soft); }
        .calculator-key:active { transform: scale(.96); }
        .calculator-key.utility { color: var(--muted); background: color-mix(in srgb, var(--border) 48%, var(--surface)); }
        .calculator-key[data-action="clear"] {
            border-color: rgba(220, 53, 69, .22);
            color: #dc3545;
            background: rgba(220, 53, 69, .1);
        }
        .calculator-key[data-action="clear"]:hover { background: rgba(220, 53, 69, .17); }
        .calculator-key.operator { color: var(--primary); font-size: 1.18rem; background: var(--primary-soft); }
        .calculator-key.equals { border-color: transparent; color: #fff; background: var(--primary); }
        .calculator-key.zero { grid-column: span 2; }
        @media (max-width: 520px) {
            .cedolix-calculator { width: min(292px, calc(100vw - 24px)); }
        }
    `;
    document.head.appendChild(style);

    const calculator = document.createElement('section');
    calculator.className = 'cedolix-calculator';
    calculator.setAttribute('aria-label', 'Calcolatrice');
    calculator.innerHTML = `
        <div class="calculator-bar">
            <span>Calcolatrice</span>
            <button class="calculator-close" type="button" aria-label="Chiudi calcolatrice">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 6 12 12M18 6 6 18"/></svg>
            </button>
        </div>
        <output class="calculator-display" aria-live="polite">0</output>
        <div class="calculator-keys">
            <button class="calculator-key utility" type="button" data-action="clear">C</button>
            <button class="calculator-key utility" type="button" data-action="sign">±</button>
            <button class="calculator-key utility" type="button" data-action="percent">%</button>
            <button class="calculator-key operator" type="button" data-operator="/">÷</button>
            <button class="calculator-key" type="button" data-digit="7">7</button>
            <button class="calculator-key" type="button" data-digit="8">8</button>
            <button class="calculator-key" type="button" data-digit="9">9</button>
            <button class="calculator-key operator" type="button" data-operator="*">×</button>
            <button class="calculator-key" type="button" data-digit="4">4</button>
            <button class="calculator-key" type="button" data-digit="5">5</button>
            <button class="calculator-key" type="button" data-digit="6">6</button>
            <button class="calculator-key operator" type="button" data-operator="-">−</button>
            <button class="calculator-key" type="button" data-digit="1">1</button>
            <button class="calculator-key" type="button" data-digit="2">2</button>
            <button class="calculator-key" type="button" data-digit="3">3</button>
            <button class="calculator-key operator" type="button" data-operator="+">+</button>
            <button class="calculator-key zero" type="button" data-digit="0">0</button>
            <button class="calculator-key" type="button" data-action="decimal">,</button>
            <button class="calculator-key equals" type="button" data-action="equals">=</button>
        </div>
    `;
    document.body.appendChild(calculator);

    const display = calculator.querySelector('.calculator-display');
    const bar = calculator.querySelector('.calculator-bar');
    const close = calculator.querySelector('.calculator-close');

    const save = () => localStorage.setItem(storageKey, JSON.stringify(state));
    const cleanNumber = (value) => {
        if (!Number.isFinite(value)) return 'Errore';
        return String(Number(value.toPrecision(12)));
    };
    const updateDisplay = () => {
        display.textContent = state.display.replace('.', ',');
        launcher.classList.toggle('active', state.visible);
        launcher.setAttribute('aria-pressed', String(state.visible));
        launcher.setAttribute('aria-label', state.visible ? 'Chiudi calcolatrice' : 'Apri calcolatrice');
    };
    const clampPosition = () => {
        const margin = 12;
        const width = calculator.offsetWidth || 292;
        const height = calculator.offsetHeight || 390;
        const fallbackX = Math.max(margin, window.innerWidth - width - 24);
        const fallbackY = 92;
        state.x = Number.isFinite(state.x) ? Math.min(Math.max(margin, state.x), Math.max(margin, window.innerWidth - width - margin)) : fallbackX;
        state.y = Number.isFinite(state.y) ? Math.min(Math.max(margin, state.y), Math.max(margin, window.innerHeight - height - margin)) : fallbackY;
        calculator.style.left = `${state.x}px`;
        calculator.style.top = `${state.y}px`;
        calculator.style.right = 'auto';
    };
    const setVisible = (visible) => {
        state.visible = visible;
        calculator.classList.toggle('is-visible', visible);
        if (visible) clampPosition();
        updateDisplay();
        save();
    };
    const calculate = (a, b, operator) => {
        if (operator === '+') return a + b;
        if (operator === '-') return a - b;
        if (operator === '*') return a * b;
        if (operator === '/') return b === 0 ? NaN : a / b;
        return b;
    };
    const inputDigit = (digit) => {
        if (state.waiting || state.display === 'Errore') {
            state.display = digit;
            state.waiting = false;
        } else if (state.display === '0') {
            state.display = digit;
        } else if (state.display.replace('-', '').replace('.', '').length < 14) {
            state.display += digit;
        }
    };
    const chooseOperator = (operator) => {
        const current = Number(state.display);
        if (!Number.isFinite(current)) return;
        if (state.operator && !state.waiting && state.accumulator !== null) {
            const result = calculate(Number(state.accumulator), current, state.operator);
            state.display = cleanNumber(result);
            state.accumulator = result;
        } else {
            state.accumulator = current;
        }
        state.operator = operator;
        state.waiting = true;
    };
    const equals = () => {
        if (!state.operator || state.accumulator === null || state.display === 'Errore') return;
        const result = calculate(Number(state.accumulator), Number(state.display), state.operator);
        state.display = cleanNumber(result);
        state.accumulator = null;
        state.operator = null;
        state.waiting = true;
    };

    calculator.querySelector('.calculator-keys').addEventListener('click', (event) => {
        const key = event.target.closest('.calculator-key');
        if (!key) return;
        if (key.dataset.digit !== undefined) inputDigit(key.dataset.digit);
        if (key.dataset.operator) chooseOperator(key.dataset.operator);
        if (key.dataset.action === 'decimal' && !state.waiting && !state.display.includes('.')) state.display += '.';
        if (key.dataset.action === 'decimal' && state.waiting) {
            state.display = '0.';
            state.waiting = false;
        }
        if (key.dataset.action === 'clear') state = { ...defaults, visible: true, x: state.x, y: state.y };
        if (key.dataset.action === 'sign' && state.display !== '0' && state.display !== 'Errore') {
            state.display = state.display.startsWith('-') ? state.display.slice(1) : `-${state.display}`;
        }
        if (key.dataset.action === 'percent' && state.display !== 'Errore') {
            state.display = cleanNumber(Number(state.display) / 100);
        }
        if (key.dataset.action === 'equals') equals();
        updateDisplay();
        save();
    });

    launcher.addEventListener('click', () => setVisible(!state.visible));
    close.addEventListener('click', () => setVisible(false));

    let drag = null;
    bar.addEventListener('pointerdown', (event) => {
        if (event.target.closest('button')) return;
        drag = { dx: event.clientX - state.x, dy: event.clientY - state.y };
        bar.setPointerCapture(event.pointerId);
    });
    bar.addEventListener('pointermove', (event) => {
        if (!drag) return;
        state.x = event.clientX - drag.dx;
        state.y = event.clientY - drag.dy;
        clampPosition();
    });
    bar.addEventListener('pointerup', (event) => {
        if (!drag) return;
        drag = null;
        bar.releasePointerCapture(event.pointerId);
        save();
    });
    window.addEventListener('resize', () => {
        clampPosition();
        save();
    });

    calculator.classList.toggle('is-visible', state.visible);
    requestAnimationFrame(() => {
        clampPosition();
        updateDisplay();
    });
})();
