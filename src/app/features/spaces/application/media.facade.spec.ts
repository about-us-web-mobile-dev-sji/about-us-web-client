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
});
