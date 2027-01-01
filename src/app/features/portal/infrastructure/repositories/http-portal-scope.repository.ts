import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API_BASE_URL } from '../../../../core/config/api.config';
import { ManagedSpace } from '../../domain/models/managed-space.model';

@Injectable({ providedIn: 'root' })
export class HttpPortalScopeRepository {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  managedSpaces(): Promise<ManagedSpace[]> {
    return firstValueFrom(this.http.get<ManagedSpace[]>(`${this.baseUrl}/spaces/managed`));
  }
}
