const MOBILE_TABLE_QUERY = '(max-width: 760px)';
const RESPONSIVE_CONTAINER_SELECTOR = '.management-table, .simple-table';
const RESPONSIVE_NATIVE_TABLE_SELECTOR = '.management-table table, .simple-table table';
const FULL_WIDTH_LABELS = /^(azioni|chiave|denominazione|descrizione|dettaglio|email|errore|indirizzo|menu|negozio|nome|pagina|profilo|riferimento|voce)$/i;

type ResponsiveView = 'cards' | 'table';
type CardWidth = 'full' | 'half';

let updateScheduled = false;

function normalizedText(element: Element | null | undefined): string {
  return (element?.textContent || '').replace(/\s+/g, ' ').trim();
}

function headerLabel(header: HTMLElement | undefined, index: number, total: number): string {
  const label = header?.dataset['cardLabel']
    || header?.getAttribute('aria-label')
    || normalizedText(header);
  return label || (index === total - 1 ? 'Azioni' : `Campo ${index + 1}`);
}

function inferredWidth(header: HTMLElement | undefined, cells: HTMLTableCellElement[]): CardWidth {
  const explicitWidth = header?.dataset['cardWidth'];
  if (explicitWidth === 'full' || explicitWidth === 'half') {
    return explicitWidth;
  }

  const label = headerLabel(header, 0, 0);
  const containsSecondaryText = cells.some((cell) => Boolean(cell.querySelector('small')));
  const containsLongValue = cells.some((cell) => normalizedText(cell).length > 36);
  return FULL_WIDTH_LABELS.test(label) || containsSecondaryText || containsLongValue ? 'full' : 'half';
}

function prepareNativeTable(table: HTMLTableElement): void {
  if (table.closest('.no-mobile-cards')) {
    table.removeAttribute('data-responsive-table');
    return;
  }

  const headers = Array.from(table.tHead?.rows.item(table.tHead.rows.length - 1)?.cells || []) as HTMLElement[];
  if (!headers.length) {
    return;
  }

  table.dataset['responsiveTable'] = 'native';
  const rows = Array.from(table.tBodies).flatMap((body) => Array.from(body.rows));
  const widths = headers.map((header, index) => inferredWidth(
    header,
    rows.flatMap((row) => row.cells[index] ? [row.cells[index]] : [])
  ));

  for (const row of rows) {
    const cells = Array.from(row.cells);
    const isStatusRow = cells.length === 1 && cells[0].colSpan > 1;
    row.classList.toggle('responsive-table-status-row', isStatusRow);

    cells.forEach((cell, index) => {
      if (isStatusRow) {
        delete cell.dataset['label'];
        delete cell.dataset['cardWidth'];
        return;
      }

      cell.dataset['label'] = headerLabel(headers[index], index, headers.length);
      cell.dataset['cardWidth'] = widths[index] || 'full';
    });
  }
}

function tabulatorHeaders(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(
    ':scope > .tabulator > .tabulator-header .tabulator-col:not(.tabulator-col-group), :scope.tabulator > .tabulator-header .tabulator-col:not(.tabulator-col-group)'
  )).filter((header) => !header.closest('.tabulator-col-group'));
}

function prepareTabulator(root: HTMLElement): void {
  const tabulator = root.classList.contains('tabulator')
    ? root
    : root.querySelector<HTMLElement>(':scope > .tabulator');
  if (!tabulator || tabulator.closest('.no-mobile-cards')) {
    tabulator?.removeAttribute('data-responsive-table');
    return;
  }

  const headers = tabulatorHeaders(tabulator);
  if (!headers.length) {
    return;
  }

  tabulator.dataset['responsiveTable'] = 'tabulator';
  const labelsByField = new Map<string, { label: string; width: CardWidth }>();
  headers.forEach((header, index) => {
    const field = header.getAttribute('tabulator-field') || String(index);
    const title = header.querySelector<HTMLElement>('.tabulator-col-title');
    const label = title?.dataset['cardLabel']
      || header.dataset['cardLabel']
      || normalizedText(title || header)
      || (index === headers.length - 1 ? 'Azioni' : `Campo ${index + 1}`);
    const explicitWidth = title?.dataset['cardWidth'] || header.dataset['cardWidth'];
    const width = explicitWidth === 'full' || explicitWidth === 'half'
      ? explicitWidth
      : FULL_WIDTH_LABELS.test(label) ? 'full' : 'half';
    labelsByField.set(field, { label, width });
  });

  tabulator.querySelectorAll<HTMLElement>('.tabulator-row').forEach((row) => {
    row.querySelectorAll<HTMLElement>(':scope > .tabulator-cell').forEach((cell, index) => {
      const field = cell.getAttribute('tabulator-field') || String(index);
      const metadata = labelsByField.get(field) || {
        label: index === headers.length - 1 ? 'Azioni' : `Campo ${index + 1}`,
        width: 'full' as CardWidth
      };
      cell.dataset['label'] = metadata.label;
      cell.dataset['cardWidth'] = metadata.width;
    });
  });
}

export function prepareResponsiveTables(root: ParentNode = document): void {
  root.querySelectorAll<HTMLTableElement>(RESPONSIVE_NATIVE_TABLE_SELECTOR).forEach(prepareNativeTable);
  root.querySelectorAll<HTMLElement>(RESPONSIVE_CONTAINER_SELECTOR).forEach(prepareTabulator);
}

function schedulePreparation(): void {
  if (updateScheduled) {
    return;
  }
  updateScheduled = true;
  requestAnimationFrame(() => {
    updateScheduled = false;
    prepareResponsiveTables();
  });
}

function updateResponsiveView(mediaQuery: MediaQueryList): void {
  const view: ResponsiveView = mediaQuery.matches ? 'cards' : 'table';
  if (document.documentElement.dataset['responsiveView'] === view) {
    return;
  }

  document.documentElement.dataset['responsiveView'] = view;
  document.dispatchEvent(new CustomEvent('portal:responsive-view-change', {
    detail: { view }
  }));
  schedulePreparation();
}

export function initializeResponsiveTables(): void {
  const start = (): void => {
    const mediaQuery = window.matchMedia(MOBILE_TABLE_QUERY);
    prepareResponsiveTables();
    updateResponsiveView(mediaQuery);

    const observer = new MutationObserver(schedulePreparation);
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    mediaQuery.addEventListener('change', () => updateResponsiveView(mediaQuery));
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
}

if (typeof document !== 'undefined' && typeof window !== 'undefined') {
  initializeResponsiveTables();
}
