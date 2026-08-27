import { CommonModule, DOCUMENT } from '@angular/common';
import { A11yModule } from '@angular/cdk/a11y';
import { Component, DestroyRef, HostListener, OnInit, inject } from '@angular/core';
import { FormBuilder, FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatAutocompleteModule, MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatChipsModule } from '@angular/material/chips';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTimepickerModule } from '@angular/material/timepicker';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, debounceTime, distinctUntilChanged, finalize, map, of, switchMap, tap } from 'rxjs';
import { TestUiItem, TestUiOption, TestUiPayload } from '../../core/models/portal.models';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { StandardTablePaginatorComponent } from '../../shared/components/standard-table-paginator/standard-table-paginator.component';
import { StandardToggleComponent } from '../../shared/components/standard-toggle/standard-toggle.component';
import { TableLoadingOverlayComponent } from '../../shared/components/table-loading-overlay/table-loading-overlay.component';
import { TableSortButtonComponent, TableSortDirection } from '../../shared/components/table-sort-button/table-sort-button.component';

@Component({
  selector: 'app-test-ui',
  imports: [A11yModule, CommonModule, FormsModule, ReactiveFormsModule, MatAutocompleteModule, MatCheckboxModule, MatChipsModule, MatDatepickerModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatTimepickerModule, PageHeaderComponent, StandardTablePaginatorComponent, StandardToggleComponent, TableLoadingOverlayComponent, TableSortButtonComponent],
  standalone: true,
  templateUrl: './test-ui.component.html',
  styleUrl: './test-ui.component.css'
})
export class TestUiComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);
  private readonly filterChanges = new Subject<string>();
  private tableRequestId = 0;
  readonly fixedCategoryOptions: TestUiOption[] = [
    { code: 'RETAIL', label: 'Retail' },
    { code: 'OUTLET', label: 'Outlet' },
    { code: 'SUPERMARKET', label: 'Supermarket' },
    { code: 'FRANCHISE', label: 'Franchise' },
    { code: 'ONLINE', label: 'Online' }
  ];
  readonly referenceUserSearchControl = new FormControl<string | TestUiOption>('', { nonNullable: true });
  readonly openingDatePickerControl = new FormControl<Date | null>(null);
  readonly openingTimePickerControl = new FormControl<Date | null>(null);
  readonly closingTimePickerControl = new FormControl<Date | null>(null);
  readonly lastInventoryDatePickerControl = new FormControl<Date | null>(null);
  readonly lastInventoryTimePickerControl = new FormControl<Date | null>(null);

  readonly form = this.fb.nonNullable.group({
    id: [''],
    uuid: [''],
    code: ['', Validators.required],
    name: ['', Validators.required],
    legalName: [''],
    shortLabel: [''],
    vatNumber: [''],
    taxCode: [''],
    email: [''],
    phone: [''],
    website: [''],
    profileId: [''],
    referenceUserId: [''],
    referenceUserLabel: [''],
    menuIds: this.fb.nonNullable.control<string[]>([]),
    category: ['RETAIL', Validators.required],
    salesChannels: this.fb.nonNullable.control<string[]>([]),
    isActive: [true],
    isFlagship: [false],
    hasParking: [false],
    employeesTiny: [''],
    cashDesksSmall: [''],
    stockItemsMedium: [''],
    yearlyReceiptsInt: [''],
    externalRefBigint: [''],
    revenueDecimal: [''],
    discountNumeric: [''],
    averageTicketFloat: [''],
    ratingDouble: [''],
    openingTime: [''],
    closingTime: [''],
    openingDate: [''],
    contractYear: [''],
    lastInventoryAt: [''],
    shortNote: [''],
    description: [''],
    internalNotes: [''],
    legalNotes: [''],
    configJson: [''],
    codeBinaryHex: [''],
    tokenVarbinaryHex: [''],
    tinyBlobBase64: [''],
    logoBlobBase64: [''],
    attachmentMediumblobBase64: [''],
    archiveLongblobBase64: [''],
    latitude: [''],
    longitude: [''],
    geoPointWkt: ['']
  });

  payload: TestUiPayload = { items: [], categoryOptions: [], salesChannelOptions: [], profileOptions: [], menuOptions: [], page: 1, pageSize: 15, totalPages: 1, totalRecords: 0, sortField: '', sortDirection: '' };
  userLookupOptions: TestUiOption[] = [];
  userLookupLoading = false;
  selectedReferenceUserLabel = '';
  filter = '';
  currentPage = 1;
  pageSize = 15;
  sortField = '';
  sortDirection: TableSortDirection = '';
  loading = true;
  saving = false;
  pageError = '';
  formError = '';
  searchHelpOpen = false;
  modalOpen = false;
  auditCreatedAt = '';
  auditUpdatedAt = '';

  ngOnInit(): void {
    this.destroyRef.onDestroy(() => this.document.body.classList.remove('portal-modal-open'));
    this.bindPickerControls();
    this.bindReferenceUserLookup();
    this.bindTableFilter();
    this.load();
  }

  @HostListener('document:keydown.escape')
  closeTopmostDialog(): void {
    if (this.searchHelpOpen) {
      this.closeSearchHelp();
      return;
    }
    if (this.modalOpen) {
      this.closeEditor();
    }
  }

  onFilterChange(value: string): void {
    this.filter = value;
    this.filterChanges.next(value);
  }

  onPageSizeChange(value: string | number): void {
    if (this.loading) {
      return;
    }
    this.pageSize = Number(value);
    this.currentPage = 1;
    this.load();
  }

  goToPage(page: number): void {
    const target = Math.max(1, Math.min(page, this.payload.totalPages));
    if (target === this.currentPage || this.loading) {
      return;
    }
    this.currentPage = target;
    this.load();
  }

  toggleSort(column: string): void {
    if (this.sortField !== column) {
      this.sortField = column;
      this.sortDirection = 'asc';
    } else if (this.sortDirection === 'asc') {
      this.sortDirection = 'desc';
    } else {
      this.sortField = '';
      this.sortDirection = '';
    }
    this.currentPage = 1;
    this.load();
  }

  ariaSort(column: string): 'ascending' | 'descending' | null {
    if (this.sortField !== column || !this.sortDirection) {
      return null;
    }
    return this.sortDirection === 'asc' ? 'ascending' : 'descending';
  }

  openSearchHelp(): void {
    this.searchHelpOpen = true;
    this.syncBodyScrollLock();
  }

  closeSearchHelp(): void {
    this.searchHelpOpen = false;
    this.syncBodyScrollLock();
  }

  closeEditor(): void {
    if (this.saving) {
      return;
    }
    this.modalOpen = false;
    this.formError = '';
    this.syncBodyScrollLock();
  }

  openNew(): void {
    this.form.reset(this.defaultFormValue());
    this.resetReferenceUserLookup('', '');
    this.syncPickerControlsFromForm();
    this.auditCreatedAt = '';
    this.auditUpdatedAt = '';
    this.formError = '';
    this.modalOpen = true;
    this.syncBodyScrollLock();
  }

  openEdit(item: TestUiItem): void {
    this.form.reset({
      id: item.id || '',
      uuid: item.uuid,
      code: item.code,
      name: item.name,
      legalName: item.legalName,
      shortLabel: item.shortLabel,
      vatNumber: item.vatNumber,
      taxCode: item.taxCode,
      email: item.email,
      phone: item.phone,
      website: item.website,
      profileId: item.profileId,
      referenceUserId: item.referenceUserId,
      referenceUserLabel: item.referenceUserLabel,
      menuIds: [...item.menuIds],
      category: item.category || 'RETAIL',
      salesChannels: [...item.salesChannels],
      isActive: item.isActive,
      isFlagship: item.isFlagship,
      hasParking: item.hasParking,
      employeesTiny: item.employeesTiny,
      cashDesksSmall: item.cashDesksSmall,
      stockItemsMedium: item.stockItemsMedium,
      yearlyReceiptsInt: item.yearlyReceiptsInt,
      externalRefBigint: item.externalRefBigint,
      revenueDecimal: this.currencyPayloadValue(item.revenueDecimal),
      discountNumeric: item.discountNumeric,
      averageTicketFloat: item.averageTicketFloat,
      ratingDouble: item.ratingDouble,
      openingTime: item.openingTime,
      closingTime: item.closingTime,
      openingDate: item.openingDate,
      contractYear: item.contractYear,
      lastInventoryAt: item.lastInventoryAt,
      shortNote: item.shortNote,
      description: item.description,
      internalNotes: item.internalNotes,
      legalNotes: item.legalNotes,
      configJson: item.configJson,
      codeBinaryHex: item.codeBinaryHex,
      tokenVarbinaryHex: item.tokenVarbinaryHex,
      tinyBlobBase64: item.tinyBlobBase64,
      logoBlobBase64: item.logoBlobBase64,
      attachmentMediumblobBase64: item.attachmentMediumblobBase64,
      archiveLongblobBase64: item.archiveLongblobBase64,
      latitude: item.latitude,
      longitude: item.longitude,
      geoPointWkt: item.geoPointWkt
    });
    this.resetReferenceUserLookup(item.referenceUserId, item.referenceUserLabel);
    this.syncPickerControlsFromForm();
    this.auditCreatedAt = item.createdAt || '';
    this.auditUpdatedAt = item.updatedAt || '';
    this.formError = '';
    this.modalOpen = true;
    this.syncBodyScrollLock();
  }

  save(): void {
    if (this.form.invalid || this.saving) {
      this.form.markAllAsTouched();
      this.formError = 'Controlla i campi obbligatori evidenziati prima di salvare.';
      this.focusFirstInvalidControl();
      return;
    }

    this.saving = true;
    this.formError = '';
    const rawValue = this.form.getRawValue();
    this.api.saveTestUi(this.auth.requireToken(), {
      ...rawValue,
      employeesTiny: this.numericPayloadValue(rawValue.employeesTiny),
      cashDesksSmall: this.numericPayloadValue(rawValue.cashDesksSmall),
      stockItemsMedium: this.numericPayloadValue(rawValue.stockItemsMedium),
      yearlyReceiptsInt: this.numericPayloadValue(rawValue.yearlyReceiptsInt),
      externalRefBigint: this.numericPayloadValue(rawValue.externalRefBigint),
      revenueDecimal: this.currencyPayloadValue(rawValue.revenueDecimal),
      discountNumeric: this.numericPayloadValue(rawValue.discountNumeric),
      averageTicketFloat: this.numericPayloadValue(rawValue.averageTicketFloat),
      ratingDouble: this.numericPayloadValue(rawValue.ratingDouble),
      contractYear: this.numericPayloadValue(rawValue.contractYear),
      latitude: this.numericPayloadValue(rawValue.latitude),
      longitude: this.numericPayloadValue(rawValue.longitude),
      openingDate: this.formatDateOnly(rawValue.openingDate),
      lastInventoryAt: this.formatDateTimeLocal(rawValue.lastInventoryAt)
    }, this.currentPage, this.pageSize, this.filter, this.sortField, this.sortDirection).pipe(
      finalize(() => {
        this.saving = false;
      })
    ).subscribe({
      next: (payload) => {
        this.payload = payload;
        this.currentPage = payload.page;
        this.pageSize = payload.pageSize;
        this.sortField = payload.sortField;
        this.sortDirection = payload.sortDirection;
        this.modalOpen = false;
        this.formError = '';
        this.syncBodyScrollLock();
      },
      error: (err: Error) => {
        this.formError = err.message || 'Salvataggio record Test UI non riuscito.';
      }
    });
  }

  toggleSalesChannel(code: string, checked: boolean): void {
    const current = [...this.form.controls.salesChannels.value];
    const next = checked
      ? current.includes(code) ? current : [...current, code]
      : current.filter((entry) => entry !== code);
    this.form.controls.salesChannels.setValue(next);
    this.form.controls.salesChannels.markAsDirty();
  }

  normalizeRevenueCurrency(): void {
    this.form.controls.revenueDecimal.setValue(
      this.currencyPayloadValue(this.form.controls.revenueDecimal.value)
    );
  }

  hasMenu(menuId: string): boolean {
    return this.form.controls.menuIds.value.includes(menuId);
  }

  toggleMenu(menuId: string, selected: boolean): void {
    const current = this.form.controls.menuIds.value;
    const next = selected
      ? current.includes(menuId) ? current : [...current, menuId]
      : current.filter((id) => id !== menuId);
    this.form.controls.menuIds.setValue(next);
    this.form.controls.menuIds.markAsDirty();
  }

  selectReferenceUser(event: MatAutocompleteSelectedEvent): void {
    const option = event.option.value as TestUiOption;
    this.selectedReferenceUserLabel = option.label;
    this.form.controls.referenceUserId.setValue(option.code);
    this.form.controls.referenceUserLabel.setValue(option.label);
    this.referenceUserSearchControl.setValue(option, { emitEvent: false });
  }

  clearReferenceUser(): void {
    this.resetReferenceUserLookup('', '');
    this.form.controls.referenceUserId.markAsDirty();
  }

  readonly displayLookupOption = (value: string | TestUiOption): string =>
    typeof value === 'string' ? value : value?.label || '';

  hasSalesChannel(code: string): boolean {
    return this.form.controls.salesChannels.value.includes(code);
  }

  optionLabel(options: TestUiOption[], code: string): string {
    return options.find((item) => item.code === code)?.label || code || '—';
  }

  channelsLabel(item: TestUiItem): string {
    if (!item.salesChannels.length) {
      return '—';
    }
    return item.salesChannels
      .map((code) => this.optionLabel(this.payload.salesChannelOptions, code))
      .join(', ');
  }

  statusLabel(item: TestUiItem): string {
    if (!item.isActive) {
      return 'Disattivo';
    }
    if (item.isFlagship) {
      return 'Flagship';
    }
    return 'Attivo';
  }

  private load(): void {
    const requestId = ++this.tableRequestId;
    this.loading = true;
    this.pageError = '';
    this.api.testUi(this.auth.requireToken(), this.currentPage, this.pageSize, this.filter, this.sortField, this.sortDirection).pipe(
      finalize(() => {
        if (requestId === this.tableRequestId) {
          this.loading = false;
        }
      })
    ).subscribe({
      next: (payload) => {
        if (requestId !== this.tableRequestId) {
          return;
        }
        this.payload = payload;
        this.currentPage = payload.page;
        this.pageSize = payload.pageSize;
        this.sortField = payload.sortField;
        this.sortDirection = payload.sortDirection;
      },
      error: (err: Error) => {
        if (requestId === this.tableRequestId) {
          this.pageError = err.message || 'Impossibile caricare i record Test UI.';
        }
      }
    });
  }

  private focusFirstInvalidControl(): void {
    setTimeout(() => {
      const control = this.document.querySelector<HTMLElement>(
        '.test-ui-editor-modal input.ng-invalid, .test-ui-editor-modal textarea.ng-invalid, .test-ui-editor-modal select.ng-invalid'
      );
      control?.focus();
    });
  }

  private syncBodyScrollLock(): void {
    this.document.body.classList.toggle('portal-modal-open', this.modalOpen || this.searchHelpOpen);
  }

  private bindTableFilter(): void {
    this.filterChanges.pipe(
      map((value) => value.trim()),
      debounceTime(300),
      distinctUntilChanged(),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(() => {
      this.currentPage = 1;
      this.load();
    });
  }

  private defaultFormValue(): TestUiItem {
    return {
      id: '',
      uuid: '',
      code: '',
      name: '',
      legalName: '',
      shortLabel: '',
      vatNumber: '',
      taxCode: '',
      email: '',
      phone: '',
      website: '',
      profileId: '',
      referenceUserId: '',
      referenceUserLabel: '',
      menuIds: [],
      category: this.fixedCategoryOptions[0]?.code || 'RETAIL',
      salesChannels: [],
      isActive: true,
      isFlagship: false,
      hasParking: false,
      employeesTiny: '',
      cashDesksSmall: '',
      stockItemsMedium: '',
      yearlyReceiptsInt: '',
      externalRefBigint: '',
      revenueDecimal: '',
      discountNumeric: '',
      averageTicketFloat: '',
      ratingDouble: '',
      openingTime: '',
      closingTime: '',
      openingDate: '',
      contractYear: '',
      lastInventoryAt: '',
      shortNote: '',
      description: '',
      internalNotes: '',
      legalNotes: '',
      configJson: '',
      codeBinaryHex: '',
      tokenVarbinaryHex: '',
      tinyBlobBase64: '',
      logoBlobBase64: '',
      attachmentMediumblobBase64: '',
      archiveLongblobBase64: '',
      latitude: '',
      longitude: '',
      geoPointWkt: '',
      createdAt: '',
      updatedAt: ''
    };
  }

  private bindPickerControls(): void {
    this.openingDatePickerControl.valueChanges.subscribe((value) => {
      this.form.controls.openingDate.setValue(this.toIsoDate(value));
      this.form.controls.openingDate.markAsDirty();
    });

    this.openingTimePickerControl.valueChanges.subscribe((value) => {
      this.form.controls.openingTime.setValue(this.toIsoTime(value));
      this.form.controls.openingTime.markAsDirty();
    });

    this.closingTimePickerControl.valueChanges.subscribe((value) => {
      this.form.controls.closingTime.setValue(this.toIsoTime(value));
      this.form.controls.closingTime.markAsDirty();
    });

    this.lastInventoryDatePickerControl.valueChanges.subscribe((value) => {
      const currentTime = this.extractTimePart(this.form.controls.lastInventoryAt.value);
      const nextDate = this.toIsoDate(value);
      this.form.controls.lastInventoryAt.setValue(nextDate ? `${nextDate}T${currentTime || '00:00'}` : '');
      this.form.controls.lastInventoryAt.markAsDirty();
    });

    this.lastInventoryTimePickerControl.valueChanges.subscribe((value) => {
      const currentDate = this.extractDatePart(this.form.controls.lastInventoryAt.value);
      const nextTime = this.toIsoTime(value);
      this.form.controls.lastInventoryAt.setValue(currentDate ? `${currentDate}T${nextTime}` : '');
      this.form.controls.lastInventoryAt.markAsDirty();
    });
  }

  private bindReferenceUserLookup(): void {
    this.referenceUserSearchControl.valueChanges.pipe(
      tap((value) => {
        if (typeof value === 'string' && value.trim() !== this.selectedReferenceUserLabel) {
          this.selectedReferenceUserLabel = '';
          this.form.controls.referenceUserId.setValue('');
          this.form.controls.referenceUserLabel.setValue('');
        }
      }),
      map((value) => typeof value === 'string' ? value.trim() : ''),
      debounceTime(300),
      distinctUntilChanged(),
      switchMap((query) => {
        if (query.length < 2) {
          this.userLookupLoading = false;
          return of<TestUiOption[]>([]);
        }
        this.userLookupLoading = true;
        return this.api.lookupTestUiUsers(this.auth.requireToken(), query).pipe(
          catchError(() => of<TestUiOption[]>([])),
          finalize(() => {
            this.userLookupLoading = false;
          })
        );
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe((options) => {
      this.userLookupOptions = options;
    });
  }

  private resetReferenceUserLookup(id: string, label: string): void {
    this.selectedReferenceUserLabel = label || '';
    this.form.controls.referenceUserId.setValue(id || '');
    this.form.controls.referenceUserLabel.setValue(label || '');
    this.referenceUserSearchControl.setValue(label || '', { emitEvent: false });
    this.userLookupOptions = [];
  }

  private syncPickerControlsFromForm(): void {
    this.openingDatePickerControl.setValue(this.parseLocalDate(this.form.controls.openingDate.value), { emitEvent: false });
    this.openingTimePickerControl.setValue(this.parseLocalTime(this.form.controls.openingTime.value), { emitEvent: false });
    this.closingTimePickerControl.setValue(this.parseLocalTime(this.form.controls.closingTime.value), { emitEvent: false });
    this.lastInventoryDatePickerControl.setValue(this.parseLocalDateTime(this.form.controls.lastInventoryAt.value), { emitEvent: false });
    this.lastInventoryTimePickerControl.setValue(this.parseLocalTime(this.extractTimePart(this.form.controls.lastInventoryAt.value)), { emitEvent: false });
  }

  private formatDateOnly(value: unknown): string {
    if (typeof value === 'string') {
      return value.trim();
    }
    return this.toIsoDate(value instanceof Date ? value : null);
  }

  private formatDateTimeLocal(value: unknown): string {
    if (typeof value === 'string') {
      return value.trim();
    }
    return '';
  }

  private numericPayloadValue(value: unknown): string {
    if (value === null || value === undefined || value === '') {
      return '';
    }
    return String(value).trim();
  }

  private currencyPayloadValue(value: unknown): string {
    const normalized = this.numericPayloadValue(value).replace(',', '.');
    if (!normalized) {
      return '';
    }
    const numericValue = Number(normalized);
    return Number.isFinite(numericValue) ? numericValue.toFixed(2) : normalized;
  }

  private parseLocalDate(value: string | null | undefined): Date | null {
    if (!value) {
      return null;
    }
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
    if (!match) {
      return null;
    }
    const [, year, month, day] = match;
    return new Date(Number(year), Number(month) - 1, Number(day));
  }

  private parseLocalDateTime(value: string | null | undefined): Date | null {
    if (!value) {
      return null;
    }
    const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value);
    if (!match) {
      return this.parseLocalDate(value);
    }
    const [, year, month, day, hours, minutes] = match;
    return new Date(Number(year), Number(month) - 1, Number(day), Number(hours), Number(minutes));
  }

  private parseLocalTime(value: string | null | undefined): Date | null {
    if (!value) {
      return null;
    }
    const match = /^(\d{2}):(\d{2})/.exec(value);
    if (!match) {
      return null;
    }
    const [, hours, minutes] = match;
    return new Date(1970, 0, 1, Number(hours), Number(minutes), 0, 0);
  }

  private toIsoDate(value: Date | null): string {
    if (!value || Number.isNaN(value.getTime())) {
      return '';
    }
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, '0');
    const day = String(value.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private toIsoTime(value: Date | null): string {
    if (!value || Number.isNaN(value.getTime())) {
      return '';
    }
    const hours = String(value.getHours()).padStart(2, '0');
    const minutes = String(value.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
  }

  private extractDatePart(value: string | null | undefined): string {
    if (!value) {
      return '';
    }
    const [datePart = ''] = value.split('T');
    return /^\d{4}-\d{2}-\d{2}$/.test(datePart) ? datePart : '';
  }

  private extractTimePart(value: string | null | undefined): string {
    if (!value || !value.includes('T')) {
      return '';
    }
    const [, timePart = ''] = value.split('T');
    const normalized = timePart.slice(0, 5);
    return /^\d{2}:\d{2}$/.test(normalized) ? normalized : '';
  }
}
