import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-standard-table-paginator',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './standard-table-paginator.component.html',
  styleUrl: './standard-table-paginator.component.css'
})
export class StandardTablePaginatorComponent {
  @Input() page = 1;
  @Input() pageSize = 15;
  @Input() totalPages = 1;
  @Input() totalRecords = 0;
  @Input() loading = false;
  @Input() ariaLabel = 'Navigazione pagine tabella';
  @Output() readonly pageChange = new EventEmitter<number>();
  @Output() readonly pageSizeChange = new EventEmitter<number>();

  readonly pageSizeOptions = [15, 25, 50, 100];

  get rangeStart(): number {
    return this.totalRecords === 0 ? 0 : ((this.page - 1) * this.pageSize) + 1;
  }

  get rangeEnd(): number {
    return this.totalRecords === 0 ? 0 : Math.min(this.page * this.pageSize, this.totalRecords);
  }

  get visiblePages(): number[] {
    const safePages = Math.max(1, this.totalPages);
    const blockStart = Math.floor((Math.max(1, this.page) - 1) / 5) * 5 + 1;
    const blockEnd = Math.min(blockStart + 4, safePages);
    return Array.from({ length: blockEnd - blockStart + 1 }, (_, index) => blockStart + index);
  }

  goTo(page: number): void {
    const target = Math.max(1, Math.min(page, Math.max(1, this.totalPages)));
    if (!this.loading && target !== this.page) {
      this.pageChange.emit(target);
    }
  }

  changePageSize(value: string | number): void {
    const parsed = Number(value);
    this.pageSizeChange.emit(this.pageSizeOptions.includes(parsed) ? parsed : 15);
  }
}
