import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-form-error-summary',
  standalone: true,
  templateUrl: './form-error-summary.component.html',
  styleUrl: './form-error-summary.component.css'
})
export class FormErrorSummaryComponent {
  @Input() error = '';
  @Input() title = 'Impossibile completare il salvataggio.';
}
