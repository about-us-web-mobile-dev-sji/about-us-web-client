import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastModule } from 'primeng/toast';
import { SlowRequestTracker } from './core/http/slow-request';

@Component({
  imports: [RouterOutlet, ToastModule],
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('about-us');
  /** Une lecture de l'API tarde : les squelettes restent, un bandeau explique pourquoi. */
  protected readonly slowApi = inject(SlowRequestTracker).isSlow;
}
