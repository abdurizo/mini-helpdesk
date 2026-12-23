
import {
  Component,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  signal
} from '@angular/core';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { DatePickerModule } from 'primeng/datepicker';
import { TextareaModule } from 'primeng/textarea';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { DialogModule } from 'primeng/dialog';

import { ConfirmationService, MessageService } from 'primeng/api';

import { Categories } from '../../api/categories/categories';
import { UserService } from '../../api/users/user.service';
import { TicketsService } from '../../api/tickets/tickets.service';

import {
  Category,
  Priority,
  Ticket,
  TicketStatus,
  User
} from '../../api/tickets/ticket.model';

import { trimmedMinLength } from '../castom-validators/trimmedMinLength';
import { urgentDescriptionValidator } from '../castom-validators/urgentDescriptionValidator';
import { Notification } from '../../core/notification/notification';

@Component({
  selector: 'app-dialog-form',
  standalone: true,

  imports: [
    ReactiveFormsModule,
    InputTextModule,
    ButtonModule,
    SelectModule,
    DatePickerModule,
    TextareaModule,
    ConfirmDialogModule,
    DialogModule
  ],

  providers: [

    ConfirmationService
  ],

  templateUrl: './dialog-form.html',
  styleUrl: './dialog-form.scss'
})
export class DialogForm {

  // Services
  private fb = inject(FormBuilder);
  private categoriesService = inject(Categories);
  private ticketsService = inject(TicketsService);
  private userService = inject(UserService);
  private notification = inject(Notification)

  private confirmationService = inject(ConfirmationService);
  private messageService = inject(MessageService);

  // Inputs / Outputs
  visible = model(false);
  ticket = input<Ticket | null>(null);

  ticketCreated = output<Ticket>();
  upData = output<Ticket>();

  // State
  isSubmitting = signal(false);

  categories = signal<Category[]>([]);
  usersInterface = signal<User[]>([]);

  // Select options
  status = [
    { label: 'Yangi', value: 'new' },
    { label: 'Jarayonda', value: 'in_progress' },
    { label: 'Hal qilingan', value: 'solved' },
    { label: 'Yopilgan', value: 'closed' }
  ];

  priority = [
    { label: 'Shoshilinch', value: 'urgent' },
    { label: 'Yuqori', value: 'high' },
    { label: 'Oʻrta', value: 'medium' },
    { label: 'Past', value: 'low' }
  ];

  // Reactive Form
  form = this.fb.nonNullable.group(
    {
      title: this.fb.nonNullable.control(
        '',
        [
          Validators.required,
          trimmedMinLength(5),
          Validators.maxLength(100)
        ]
      ),

      description: this.fb.nonNullable.control(
        '',
        [Validators.maxLength(200)]
      ),

      status: this.fb.nonNullable.control<TicketStatus>('new'),

      priority: this.fb.control<Priority | null>(
        null,
        Validators.required
      ),

      category: this.fb.nonNullable.control(
        '',
        Validators.required
      ),

      requesterId: this.fb.control<number | null>(null),

      assigneeId: this.fb.control<number | null>(null),

      createdAt: this.fb.control<Date | null>(null),

      updatedAt: this.fb.control<Date | null>(null)
    },
    {
      validators: urgentDescriptionValidator()
    }
  );

  // Computed
  technician = computed(() =>
    this.usersInterface().filter(user => user.role === 'technician')
  );

  requester = computed(() =>
    this.usersInterface().filter(user => user.role === 'requester')
  );

  constructor() {

    // Load ticket data when editing
    effect(() => {
      const ticket = this.ticket();

      if (ticket) {
        this.form.patchValue({
          title: ticket.title,
          description: ticket.description,
          status: ticket.status,
          priority: ticket.priority,
          category: ticket.category,
          requesterId: ticket.requesterId,
          assigneeId: ticket.assigneeId,
          createdAt: ticket.createdAt ? new Date(ticket.createdAt) : null,
          updatedAt: ticket.updatedAt ? new Date(ticket.updatedAt) : null
        });
      } else {
        this.form.reset();
      }

      // Loaded data is not considered unsaved changes
      this.form.markAsPristine();
      this.form.markAsUntouched();
    });

  }

  // Load categories and users
  ngOnInit() {

    this.categoriesService.getAllCategories().subscribe(data => {
      this.categories.set(data);
    });

    this.userService.getAll().subscribe(data => {
      this.usersInterface.set(data);
    });

  }

  // Close dialog with confirmation
  onClose() {

    // No unsaved changes
    if (!this.form.dirty) {
      this.closeDialog();
      return;
    }

    // Ask confirmation
    this.confirmationService.confirm({

      header: 'Tasdiqlash',

      message: "Saqlanmagan o'zgarishlar mavjud. Dialogni yopmoqchimisiz?",

      icon: 'pi pi-exclamation-circle',

      rejectButtonProps: {
        label: 'Rad etish',
        icon: 'pi pi-times',
        variant: 'outlined',
        size: 'small'
      },

      acceptButtonProps: {
        label: 'Yopish',
        icon: 'pi pi-check',
        size: 'small'
      },

      accept: () => {
        this.closeDialog();
      }

    });

  }

  // Close and reset
  private closeDialog() {

    this.visible.set(false);
    this.form.reset();

  }

  // Submit form
  submit() {

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    if (this.isSubmitting()) return;

    this.isSubmitting.set(true);

    const formValue = this.form.getRawValue();

    const now = new Date();

    const value = {
      ...formValue,

      createdAt: formValue.createdAt
        ? formValue.createdAt.toISOString()
        : now.toISOString(),

      updatedAt: now.toISOString()

    } as Omit<Ticket, 'id'>;

    const ticket = this.ticket();

    if (ticket) {
      // Update existing ticket
      this.ticketsService.upData(ticket.id, value).subscribe({
        next: (data) => {
          this.upData.emit(data);
          this.notification.success("Murojaat yangilandi")
          this.closeDialog();
          this.isSubmitting.set(false);
        },
        error: () => {
          this.isSubmitting.set(false);
          this.notification.error("Yuborishda xatolik")
        }
      });

    } else {
      // Create new ticket
      this.ticketsService.createTicket(value).subscribe({
        next: (data) => {
          this.ticketCreated.emit(data);
          this.notification.success("Murojaat yaratildi")
          this.closeDialog();
          this.isSubmitting.set(false);
        },

        error: () => {
          this.isSubmitting.set(false);
          this.notification.error("Yuborishda xatolik")
        }
      });
    }
  }
}
