import { Component, EventEmitter, Input, Output, forwardRef } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

@Component({
  selector: 'app-standard-toggle',
  standalone: true,
  templateUrl: './standard-toggle.component.html',
  styleUrl: './standard-toggle.component.css',
  providers: [{
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => StandardToggleComponent),
    multi: true
  }]
})
export class StandardToggleComponent implements ControlValueAccessor {
  @Input()
  checked = false;
  @Input()
  disabled = false;
  @Output() readonly checkedChange = new EventEmitter<boolean>();

  private onChange: (value: boolean) => void = () => undefined;
  onTouched: () => void = () => undefined;

  writeValue(value: boolean | null | undefined): void {
    this.checked = Boolean(value);
  }

  registerOnChange(fn: (value: boolean) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.disabled = disabled;
  }

  update(checked: boolean): void {
    if (this.disabled) {
      return;
    }
    this.checked = checked;
    this.onChange(checked);
    this.checkedChange.emit(checked);
    this.onTouched();
  }
}
