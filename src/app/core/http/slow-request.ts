import { Injectable, computed, inject, signal } from '@angular/core';
import type { HttpInterceptorFn } from '@angular/common/http';
import { defer, finalize, type Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';

/** Au-delà de ce délai, une lecture est « lente » : l'API sort sans doute de veille. */
export const SLOW_REQUEST_MS = 8000;

/**
 * Compte les lectures de l'API qui tardent. L'API est hébergée sur une offre gratuite qui
 * s'endort : la première requête après une pause peut prendre une minute. Les squelettes
 * tiennent la place des données ; ce compteur permet d'expliquer l'attente (voir App).
 */
@Injectable({ providedIn: 'root' })
export class SlowRequestTracker {
  private readonly slowCount = signal(0);
  readonly isSlow = computed(() => this.slowCount() > 0);

  track<T>(request: Observable<T>): Observable<T> {
    return defer(() => {
      let slow = false;
      const timer = setTimeout(() => {
        slow = true;
        this.slowCount.update((count) => count + 1);
      }, SLOW_REQUEST_MS);
      return request.pipe(
        finalize(() => {
          clearTimeout(timer);
          if (slow) this.slowCount.update((count) => count - 1);
        }),
      );
    });
  }
}

/**
 * Suit les lectures (GET) de l'API. Les envois (import d'un fichier, enregistrement) ne sont pas
 * suivis : leur bouton montre déjà qu'ils tournent, et un gros fichier est lent sans que l'API dorme.
 */
export const slowRequestInterceptor: HttpInterceptorFn = (req, next) => {
  if (req.method !== 'GET' || !req.url.startsWith(inject(API_BASE_URL))) return next(req);
  return inject(SlowRequestTracker).track(next(req));
};
