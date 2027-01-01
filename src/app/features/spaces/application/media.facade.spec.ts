import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../../../core/config/api.config';
import { MediaFacade } from './media.facade';

describe('MediaFacade', () => {
  let facade: MediaFacade;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_BASE_URL, useValue: '/api' }],
    });
    facade = TestBed.inject(MediaFacade);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('envoie une nouvelle version d’un PDF en base64', async () => {
    const file = new File(['%PDF-1.7'], 'reglement.pdf', { type: 'application/pdf' });
    const pending = facade.replace('m1', 'pdf', file);
    await new Promise((resolve) => setTimeout(resolve, 20));
    const request = http.expectOne('/api/mediatheque/m1/replace');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      categorie: 'pdf',
      fileName: 'reglement.pdf',
      mimeType: 'application/pdf',
      contentBase64: btoa('%PDF-1.7'),
    });
    request.flush({ version: '2', previousVersion: '1' });

    expect(await pending).toEqual({ version: '2', previousVersion: '1' });
  });

  it('lit l’historique et supprime un document', async () => {
    const versions = facade.versions('m1');
    http.expectOne('/api/mediatheque/m1/versions').flush({ current: { version: '2' }, previous: [] });
    expect((await versions).current.version).toBe('2');

    const removal = facade.delete('m1');
    const request = http.expectOne('/api/mediatheque/m1');
    expect(request.request.method).toBe('DELETE');
    request.flush(null);
    await removal;
  });

  it('liste les documents d’un espace avec la recherche', async () => {
    const list = facade.list('s1', '  règlement ');
    const request = http.expectOne((r) => r.url === '/api/mediatheque');
    expect(request.request.params.get('espaceId')).toBe('s1');
    expect(request.request.params.get('search')).toBe('règlement');
    request.flush({ items: [{ id: 'm1' }] });
    expect(await list).toEqual([{ id: 'm1' }]);
  });

  it('réunit les documents des espaces parents, du plus proche au plus lointain', async () => {
    const inherited = facade.listInherited('child');
    http.expectOne('/api/spaces/child/path').flush([
      { id: 'root', name: 'École', depth: 0 },
      { id: 'parent', name: 'Licence', depth: 1 },
      { id: 'child', name: 'L1', depth: 2 },
    ]);
    await new Promise((resolve) => setTimeout(resolve, 0));
    http.expectOne((r) => r.url === '/api/mediatheque' && r.params.get('espaceId') === 'parent').flush({ items: [{ id: 'p1' }] });
    http
      .expectOne((r) => r.url === '/api/mediatheque' && r.params.get('espaceId') === 'root')
      .flush({ code: 'MEDIA_ACCESS_FORBIDDEN' }, { status: 403, statusText: 'Forbidden' });

    expect(await inherited).toEqual([{ spaceId: 'parent', spaceName: 'Licence', items: [{ id: 'p1' }] }]);
  });

  it('envoie un fichier local en base64 dans l’espace', async () => {
    const pending = facade.addLocal('s1', 'Règlement', 'pdf', new File(['%PDF'], 'r.pdf', { type: 'application/pdf' }));
    await new Promise((resolve) => setTimeout(resolve, 20));
    const request = http.expectOne('/api/mediatheque/import-local');
    expect(request.request.body).toEqual({
      nom: 'Règlement',
      categorie: 'pdf',
      fileName: 'r.pdf',
      mimeType: 'application/pdf',
      contentBase64: btoa('%PDF'),
      espaceId: 's1',
    });
    request.flush({});
    await pending;
  });

  it('laisse l’API télécharger un document importé par URL', async () => {
    const pending = facade.addFromUrl('s1', 'Guide', 'pdf', 'https://exemple.org/guide.pdf');
    const request = http.expectOne('/api/mediatheque/import-url');
    expect(request.request.body).toEqual({ nom: 'Guide', categorie: 'pdf', sourceUrl: 'https://exemple.org/guide.pdf', espaceId: 's1' });
    request.flush({});
    await pending;
  });
});
