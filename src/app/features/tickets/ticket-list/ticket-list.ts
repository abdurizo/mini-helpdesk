import { HttpClient } from '@angular/common/http';
import { Component, computed, DestroyRef, EventEmitter, inject, Output, output, signal, ViewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Button } from 'primeng/button';
import { ProgressBar } from 'primeng/progressbar';
import { TableLazyLoadEvent, TableModule, } from 'primeng/table';
import { Tooltip, TooltipModule } from 'primeng/tooltip';
import { API_URL } from '../../../core/api-url';
import { ConfirmDialog } from '../../../shared/confirm-dialog/confirm-dialog';
import { PriorityBadge } from '../../../shared/priority-badge/priority-badge';
import { StatusBadge } from '../../../shared/status-badge/status-badge';
import { Ticket, User } from '../../../api/tickets/ticket.model';
import { TicketsService } from '../../../api/tickets/tickets.service';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { TimeAgoPipe } from '../../../shared/pipe/time-ago-pipe';
import { UserNamePipe } from '../../../shared/pipe/user-name-pipe';
import { Notification } from '../../../core/notification/notification';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { DialogForm } from '../../../shared/dialog-form/dialog-form';
import { Pencil } from '@primeicons/angular/pencil';
import { UserService } from '../../../api/users/user.service';

@Component({
  imports: [Button, DialogForm, ConfirmDialog, PriorityBadge, ProgressBar, StatusBadge, TableModule, Tooltip, TooltipModule, RouterLink, DatePipe, TimeAgoPipe, UserNamePipe, ButtonModule, DialogModule, Pencil],
  providers: [TicketsService],
  selector: 'app-ticket-list',
  styleUrl: './ticket-list.scss',
  templateUrl: './ticket-list.html',
})
export class TicketList {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);
  private readonly ticketsService = inject(TicketsService);
  private readonly destroyRef = inject(DestroyRef);
  private notification = inject(Notification)

  userService = inject(UserService)

  usersInterface = signal<User[] | null>([])
  protected readonly tickets = signal<Ticket[]>([]);
  readonly ticket = signal<Ticket | null>(null)
  protected readonly users = signal<User[]>([]);
  protected readonly loading = signal(true);

  protected readonly deleteDialogVisible = signal(false);
  protected readonly ticketToDelete = signal<Ticket | null>(null);
  protected readonly deleteMessage = computed(
    () => `«${this.ticketToDelete()?.title ?? ''}» murojaati oʻchiriladi. Davom etasizmi?`,
  );
  page = signal(1);
  perPage = signal(10)
  first = signal(0)
  totalRecords = signal(0)
  visible = signal(false);

  constructor() {
    this.loadTickets()

    this.http
      .get<User[]>(`${this.apiUrl}/users`)
      .pipe(takeUntilDestroyed())
      .subscribe((users) => this.users.set(users));
  }


  loadTickets() {
    this.loading.set(true)
    this.ticketsService
      .getAll(this.page(), this.perPage())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((response) => {
        const sorted = [...(response.body ?? [])].sort(
          (a, b) =>
            new Date(b.createdAt).getTime() -
            new Date(a.createdAt).getTime(),
        );

        this.tickets.set(sorted);
        const total = response.headers.get('X-Total-Count')
        if (total !== null) {
          this.totalRecords.set(Number(total));
        }
        this.loading.set(false);
      });
  }

  onPageChange(event: TableLazyLoadEvent) {
    debugger;

    // const first = event.first ?? 0;
    // const rows = event.rows ?? 10;

    // this.first.set(first);
    // this.perPage.set(rows);
    // this.page.set(Math.floor(first / rows) + 1);


    // console.log('Page:', page);
    // console.log('Rows:', rows);
    // console.log('First:', first);

    this.loadTickets();
  }


  protected assigneeName(assigneeId: number): string {
    return this.users().find((user) => user.id === assigneeId)?.name ?? '';
  }

  protected formatCreatedAt(ticket: Ticket): string {
    const date = new Date(ticket.createdAt);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${day}.${month}.${year} ${hours}:${minutes}`;
  }

  protected formatUpdatedAt(ticket: Ticket): string {
    const date = new Date(ticket.updatedAt);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${day}.${month}.${year} ${hours}:${minutes}`;
  }

  protected confirmDelete(ticket: Ticket): void {
    this.ticketToDelete.set(ticket);
    this.deleteDialogVisible.set(true);
  }

  protected deleteTicket(): void {
    const ticket = this.ticketToDelete();
    if (!ticket) {
      return;
    }

    this.ticketsService
      .delete(ticket.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.notification.success("Murojaat oʻchirildi")
        this.loadTickets()
      });
  }
  onTicketCreated(data: Ticket) {
    this.visible.set(false)
    this.tickets.update(v => [...v, data])
    // this.loadTickets()
  }
  onUpData(upData: Ticket) {
    this.visible.set(false)
    this.tickets.update(tickets =>
      tickets.map(ticket =>
        ticket.id === upData.id ? upData : ticket
      )
    )
    // this.loadTickets()
  }
  editTicket(ticlet: Ticket) {
    this.ticket.set(ticlet)
    this.visible.set(true)
  }
  onCloseDialog() {
    this.ticket.set(null);
    this.visible.set(false)
  }
}
// 