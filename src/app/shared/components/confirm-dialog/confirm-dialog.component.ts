import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormModalComponent } from '../form-modal/form-modal.component';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [FormModalComponent],
  templateUrl: './confirm-dialog.component.html',
  styleUrl: './confirm-dialog.component.css'
})
export class ConfirmDialogComponent {
  @Input() open = false;
  @Input() busy = false;
  @Input() title = 'Conferma operazione';
  @Input() message = '';
  @Input() confirmLabel = 'Conferma';
  @Input() cancelLabel = 'Annulla';
  @Input() danger = false;
  @Output() readonly confirm = new EventEmitter<void>();
  @Output() readonly cancel = new EventEmitter<void>();
}
