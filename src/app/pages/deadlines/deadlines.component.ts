import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import {
  CalendarOptions,
  EventInput,
  FullCalendarModule
} from '@fullcalendar/angular';
import interactionPlugin from '@fullcalendar/angular/interaction';
import dayGridPlugin from '@fullcalendar/angular/daygrid';
import themePlugin from '@fullcalendar/angular/themes/monarch';
import { DateClickInfo, EventClickInfo, EventDropInfo } from 'fullcalendar';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import localeIt from 'fullcalendar/locales/it';
import { finalize } from 'rxjs';
import { DeadlineItem, DeadlinePayload } from '../../core/models/portal.models';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-deadlines',
  imports: [CommonModule, FormsModule, ReactiveFormsModule, FullCalendarModule],
  templateUrl: './deadlines.component.html',
  styleUrl: './deadlines.component.css'
})
export class DeadlinesComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);

  readonly form = this.fb.nonNullable.group({
    id: [''],
    title: ['', Validators.required],
    description: [''],
    dueDate: ['', Validators.required],
    status: ['OPEN'],
    color: ['#16845b'],
    assignedUserId: ['']
  });

  payload: DeadlinePayload = { users: [], items: [] };
  calendarEvents: EventInput[] = [];
  loading = true;
  saving = false;
  error = '';
  modalOpen = false;
  readonly calendarOptions: CalendarOptions = {
    plugins: [themePlugin, dayGridPlugin, interactionPlugin],
    initialView: 'dayGridMonth',
    locale: localeIt,
    firstDay: 1,
    height: 'auto',
    fixedWeekCount: false,
    editable: true,
    eventStartEditable: true,
    dayMaxEvents: 3,
    headerToolbar: {
      left: 'prev,next today',
      center: 'title',
      right: 'dayGridMonth'
    },
    dateClick: (arg) => this.onDateClick(arg),
    eventClick: (arg) => this.onEventClick(arg),
    eventDrop: (arg) => this.onEventDrop(arg)
  };

  ngOnInit(): void {
    this.load();
  }

  openNew(): void {
    this.form.reset({
      id: '',
      title: '',
      description: '',
      dueDate: '',
      status: 'OPEN',
      color: '#16845b',
      assignedUserId: ''
    });
    this.modalOpen = true;
  }

  openEdit(item: DeadlineItem): void {
    this.form.reset({
      id: item.id || '',
      title: item.title,
      description: item.description,
      dueDate: item.dueDate,
      status: item.status,
      color: item.color,
      assignedUserId: item.assignedUserId
    });
    this.modalOpen = true;
  }

  save(): void {
    if (this.form.invalid || this.saving) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving = true;
    this.api.saveDeadline(this.auth.requireToken(), this.form.getRawValue()).pipe(
      finalize(() => {
        this.saving = false;
      })
    ).subscribe({
      next: (payload) => {
        this.payload = payload;
        this.calendarEvents = this.toCalendarEvents(payload.items);
        this.modalOpen = false;
      },
      error: (err: Error) => {
        this.error = err.message || 'Salvataggio scadenza non riuscito.';
      }
    });
  }

  private load(): void {
    this.loading = true;
    this.api.deadlines(this.auth.requireToken()).pipe(
      finalize(() => {
        this.loading = false;
      })
    ).subscribe({
      next: (payload) => {
        this.payload = payload;
        this.calendarEvents = this.toCalendarEvents(payload.items);
      },
      error: (err: Error) => {
        this.error = err.message || 'Impossibile caricare le scadenze.';
      }
    });
  }

  private onDateClick(arg: DateClickInfo): void {
    this.openNew();
    this.form.patchValue({
      dueDate: arg.dateStr
    });
  }

  private onEventClick(arg: EventClickInfo): void {
    const item = this.payload.items.find((entry) => entry.id === arg.event.id);
    if (item) {
      this.openEdit(item);
    }
  }

  private onEventDrop(arg: EventDropInfo): void {
    const item = this.payload.items.find((entry) => entry.id === arg.event.id);
    if (!item) {
      arg.revert();
      return;
    }

    const nextDueDate = arg.event.startStr.slice(0, 10);
    const updated: DeadlineItem = {
      ...item,
      dueDate: nextDueDate
    };

    this.saving = true;
    this.error = '';
    this.api.saveDeadline(this.auth.requireToken(), updated).pipe(
      finalize(() => {
        this.saving = false;
      })
    ).subscribe({
      next: (payload) => {
        this.payload = payload;
        this.calendarEvents = this.toCalendarEvents(payload.items);
      },
      error: (err: Error) => {
        arg.revert();
        this.error = err.message || 'Spostamento scadenza non riuscito.';
      }
    });
  }

  private toCalendarEvents(items: DeadlineItem[]): EventInput[] {
    return items.map((item) => ({
      id: item.id ?? '',
      title: item.title,
      start: item.dueDate,
      allDay: true,
      color: item.color || '#16845b',
      extendedProps: {
        description: item.description,
        assignedLabel: item.assignedLabel,
        status: item.status
      }
    }));
  }
}
