import { CommonModule, DOCUMENT } from '@angular/common';
import { A11yModule } from '@angular/cdk/a11y';
import { Component, EventEmitter, HostListener, Input, OnChanges, OnDestroy, Output, SimpleChanges, inject } from '@angular/core';

export type FormModalSize = 'sm' | 'md' | 'lg' | 'xl';
export type FormModalRole = 'dialog' | 'alertdialog';

@Component({
  selector: 'app-form-modal',
  standalone: true,
  imports: [A11yModule, CommonModule],
  templateUrl: './form-modal.component.html',
  styleUrl: './form-modal.component.css'
})
export class FormModalComponent implements OnChanges, OnDestroy {
  private static openInstances = 0;
  private readonly document = inject(DOCUMENT);
  private bodyLockRegistered = false;

  @Input() open = false;
  @Input() closeDisabled = false;
  @Input() size: FormModalSize = 'md';
  @Input() dialogRole: FormModalRole = 'dialog';
  @Input({ required: true }) labelledBy = '';
  @Input() describedBy = '';
  @Output() readonly close = new EventEmitter<void>();

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open']) {
      this.syncBodyScrollLock();
    }
  }

  ngOnDestroy(): void {
    this.unregisterBodyScrollLock();
  }

  @HostListener('document:keydown.escape')
  closeFromKeyboard(): void {
    this.requestClose();
  }

  requestClose(): void {
    if (this.open && !this.closeDisabled) {
      this.close.emit();
    }
  }

  private syncBodyScrollLock(): void {
    if (this.open && !this.bodyLockRegistered) {
      FormModalComponent.openInstances += 1;
      this.bodyLockRegistered = true;
    } else if (!this.open) {
      this.unregisterBodyScrollLock();
    }
    this.document.body.classList.toggle('portal-modal-open', FormModalComponent.openInstances > 0);
  }

  private unregisterBodyScrollLock(): void {
    if (!this.bodyLockRegistered) {
      return;
    }
    FormModalComponent.openInstances = Math.max(0, FormModalComponent.openInstances - 1);
    this.bodyLockRegistered = false;
    this.document.body.classList.toggle('portal-modal-open', FormModalComponent.openInstances > 0);
  }
}
