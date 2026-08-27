import { Component, Input } from '@angular/core';
import { TableLoadingOverlayComponent } from '../table-loading-overlay/table-loading-overlay.component';

@Component({
  selector: 'app-table-card',
  standalone: true,
  imports: [TableLoadingOverlayComponent],
  templateUrl: './table-card.component.html',
  styleUrl: './table-card.component.css'
})
export class TableCardComponent {
  @Input() loading = false;
  @Input() loadingLabel = 'Aggiornamento tabella in corso';
}
