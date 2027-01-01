import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../../../core/config/api.config';
import { Dashboard } from '../domain/models/dashboard.model';
import { DashboardFacade } from './dashboard.facade';

const dashboard: Dashboard = {
  schools: { total: 3, active: 2, blocked: 1, inactive: 0 },
  users: { total: 10, active: 9, suspended: 1 },
  spaces: { total: 12, archived: 0 },
  documents: { total: 40, byCategorie: { pdf: 40 } },
  conversations: { total: 8, questionsLast7Days: 15 },
  reportedAnswers: { total: 1, last7Days: 1 },
  indexing: { pending: 0, processing: 1, indexed: 39, failed: 0, deleted: 0 },
  alerts: [{ code: 'REPORTED_ANSWERS', count: 1 }],
  generatedAt: '2027-01-01T08:00:00.000Z',
};

describe('DashboardFacade', () => {
  let facade: DashboardFacade;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_BASE_URL, useValue: '/api' }],
    });
    facade = TestBed.inject(DashboardFacade);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('charge GET /dashboard', async () => {
    const loading = facade.load();
    expect(facade.isLoading()).toBe(true);
    http.expectOne('/api/dashboard').flush(dashboard);
    await loading;

    expect(facade.dashboard()).toEqual(dashboard);
    expect(facade.isLoading()).toBe(false);
    expect(facade.error()).toBeNull();
  });

  it('expose une erreur lisible si le chargement échoue', async () => {
    const loading = facade.load();
    http.expectOne('/api/dashboard').flush({ code: 'FORBIDDEN' }, { status: 403, statusText: 'Forbidden' });
    await loading;

    expect(facade.dashboard()).toBeNull();
    expect(facade.error()).toBe('Impossible de charger le tableau de bord.');
  });
});
