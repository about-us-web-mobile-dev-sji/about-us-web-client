import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API_BASE_URL } from '../../../../core/config/api.config';
import { ReportedAnswersPage } from '../../domain/models/reported-answer.model';

@Injectable({ providedIn: 'root' })
export class HttpReportedAnswersRepository {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  list(page: number, limit: number): Promise<ReportedAnswersPage> {
    const params = new HttpParams().set('page', page).set('limit', limit);
    return firstValueFrom(this.http.get<ReportedAnswersPage>(`${this.baseUrl}/chat/reports`, { params }));
  }
}
