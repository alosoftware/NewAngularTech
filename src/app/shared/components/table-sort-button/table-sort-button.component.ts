import { Component, EventEmitter, Input, Output } from '@angular/core';

export type TableSortDirection = '' | 'asc' | 'desc';

@Component({
  selector: 'app-table-sort-button',
  standalone: true,
  templateUrl: './table-sort-button.component.html',
  styleUrl: './table-sort-button.component.css'
})
export class TableSortButtonComponent {
  @Input({ required: true }) column = '';
  @Input() activeColumn = '';
  @Input() direction: TableSortDirection = '';
  @Output() readonly sortChange = new EventEmitter<string>();

  get active(): boolean {
    return this.activeColumn === this.column && this.direction !== '';
  }

  get nextDirection(): TableSortDirection {
    if (!this.active || this.direction === '') {
      return 'asc';
    }
    return this.direction === 'asc' ? 'desc' : '';
  }

  get actionLabel(): string {
    if (this.nextDirection === 'asc') {
      return 'Ordina crescente';
    }
    if (this.nextDirection === 'desc') {
      return 'Ordina decrescente';
    }
    return 'Rimuovi ordinamento';
  }
}
