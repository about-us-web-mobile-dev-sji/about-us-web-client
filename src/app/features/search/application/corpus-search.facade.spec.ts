import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../../../core/config/api.config';
import { CorpusSearchFacade } from './corpus-search.facade';

describe('CorpusSearchFacade', () => {
  let facade: CorpusSearchFacade;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_BASE_URL, useValue: '/api' }],
    });
    facade = TestBed.inject(CorpusSearchFacade);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('interroge GET /search avec la requête et le type', async () => {
    const pending = facade.search({ q: ' horaires ', categorie: 'pdf' });
    const request = http.expectOne((r) => r.url === '/api/search');
    expect(request.request.params.get('q')).toBe('horaires');
    expect(request.request.params.get('categorie')).toBe('pdf');
    request.flush({ documents: [], passages: [{ resourceId: 'r', espaceId: 'e', version: 1, page: 2, text: 'x' }] });
    await pending;

    expect(facade.result()?.passages).toHaveLength(1);
  });

  it('ignore une réponse dépassée par une frappe plus récente', async () => {
    const first = facade.search({ q: 'ho' });
    const second = facade.search({ q: 'horaires' });
    const [old, recent] = http.match((r) => r.url === '/api/search');
    recent.flush({ documents: [], passages: [] });
    old.flush({ documents: [{ id: 'old' }], passages: [] });
    await Promise.all([first, second]);

    expect(facade.result()?.documents).toEqual([]);
  });

  it('ne lance rien pour une requête vide', async () => {
    await facade.search({ q: '   ' });
    http.expectNone((r) => r.url === '/api/search');
    expect(facade.result()).toBeNull();
  });
});
