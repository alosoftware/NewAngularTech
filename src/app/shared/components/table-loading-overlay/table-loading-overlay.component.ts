import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-table-loading-overlay',
  standalone: true,
  templateUrl: './table-loading-overlay.component.html',
  styleUrl: './table-loading-overlay.component.css'
})
export class TableLoadingOverlayComponent {
  @Input() loading = false;
  @Input() label = 'Aggiornamento tabella in corso';
}
