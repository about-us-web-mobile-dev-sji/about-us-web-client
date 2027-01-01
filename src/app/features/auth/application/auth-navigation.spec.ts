import { postLoginUrl } from './auth-navigation';

describe('postLoginUrl', () => {
  it('ramène un administrateur d’école ou un gérant (rôle USER) vers le lien du portail qu’il suivait', () => {
    expect(postLoginUrl('USER', '/s/schools/abc/members')).toBe('/s/schools/abc/members');
    expect(postLoginUrl('USER', '/invitations/accept?schoolId=a&token=b')).toBe('/invitations/accept?schoolId=a&token=b');
  });

  it('garde le super-administrateur dans l’espace d’administration', () => {
    expect(postLoginUrl('SUPER_ADMIN', '/s/events')).toBe('/s/events');
    expect(postLoginUrl('SUPER_ADMIN', '/home')).toBe('/s/home');
  });

  it('refuse les adresses externes ou la page de connexion', () => {
    expect(postLoginUrl('USER', '//evil.example')).toBe('/s/home');
    expect(postLoginUrl('USER', 'https://evil.example')).toBe('/s/home');
    expect(postLoginUrl('USER', '/login?returnUrl=/s')).toBe('/s/home');
    expect(postLoginUrl('USER', null)).toBe('/s/home');
  });
});
