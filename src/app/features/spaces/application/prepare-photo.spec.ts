import { preparePhoto } from './convert-image-to-webp';

describe('preparePhoto', () => {
  it('envoie une photo HEIC telle quelle, même sans type MIME', async () => {
    const heic = new File(['heic'], 'IMG_0001.HEIC', { type: '' });

    const prepared = await preparePhoto(heic);

    expect(prepared.type).toBe('image/heic');
    expect(prepared.name).toBe('IMG_0001.HEIC');
  });

  it('garde l’original quand la conversion échoue', async () => {
    const broken = new File(['pas une image'], 'photo.png', { type: 'image/png' });

    expect(await preparePhoto(broken)).toBe(broken);
  });
});
