import { prepareResponsiveTables } from './responsive-tables';

describe('responsive tables adapter', () => {
  let host: HTMLDivElement;

  beforeEach(() => {
    host = document.createElement('div');
    document.body.append(host);
  });

  afterEach(() => {
    host.remove();
  });

  it('adds Italian labels and card widths to native table cells', () => {
    host.innerHTML = `
      <div class="management-table">
        <table>
          <thead><tr><th data-card-width="full">Nome</th><th>Stato</th><th>Azioni</th></tr></thead>
          <tbody><tr><td>Mario Rossi</td><td>Attivo</td><td><button>Modifica</button></td></tr></tbody>
        </table>
      </div>`;

    prepareResponsiveTables(host);

    const table = host.querySelector('table') as HTMLTableElement;
    const cells = Array.from(table.tBodies[0].rows[0].cells);
    expect(table.dataset['responsiveTable']).toBe('native');
    expect(cells.map((cell) => cell.dataset['label'])).toEqual(['Nome', 'Stato', 'Azioni']);
    expect(cells.map((cell) => cell.dataset['cardWidth'])).toEqual(['full', 'half', 'full']);
  });

  it('treats a colspan row as a status message', () => {
    host.innerHTML = `
      <div class="simple-table">
        <table>
          <thead><tr><th>Nome</th><th>Stato</th></tr></thead>
          <tbody><tr><td colspan="2">Nessun risultato.</td></tr></tbody>
        </table>
      </div>`;

    prepareResponsiveTables(host);

    const row = host.querySelector('tbody tr') as HTMLTableRowElement;
    expect(row.classList.contains('responsive-table-status-row')).toBeTrue();
    expect(row.cells[0].dataset['label']).toBeUndefined();
  });

  it('honours the no-mobile-cards opt-out', () => {
    host.innerHTML = `
      <div class="management-table no-mobile-cards">
        <table><thead><tr><th>Nome</th></tr></thead><tbody><tr><td>Mario</td></tr></tbody></table>
      </div>`;

    prepareResponsiveTables(host);

    expect(host.querySelector('table')?.hasAttribute('data-responsive-table')).toBeFalse();
  });

  it('uses cards inside the declared 760px mobile breakpoint', () => {
    host.innerHTML = `
      <div class="management-table">
        <table>
          <thead><tr><th>Nome</th><th>Stato</th></tr></thead>
          <tbody><tr><td>Mario Rossi</td><td>Attivo</td></tr></tbody>
        </table>
      </div>`;
    prepareResponsiveTables(host);

    const table = host.querySelector('table') as HTMLTableElement;
    const row = host.querySelector('tbody tr') as HTMLTableRowElement;

    expect(window.matchMedia('(max-width: 760px)').matches).toBeTrue();
    expect(getComputedStyle(table).display).toBe('block');
    expect(getComputedStyle(row).display).toBe('grid');

    const mediaConditions = Array.from(document.styleSheets).flatMap((styleSheet) =>
      Array.from(styleSheet.cssRules)
        .filter((rule): rule is CSSMediaRule => rule instanceof CSSMediaRule)
        .map((rule) => rule.conditionText.replace(/\s+/g, ' '))
    );
    expect(mediaConditions).toContain('(max-width: 760px)');
  });
});
