import { describe, expect, it } from 'vitest';
import { dataUrlToBlob } from '../src/lib/profile';
import { samePerson } from '../src/lib/accountSync';

const base = { phone: '', showPhone: false, spot: '', photo: null, createdAt: 0 };
const me = (name: string, email: string | null) => ({ id: 'x', name, email, photo: null, spot: null, verified: false, phone: null, showPhone: false });

describe('profile ↔ account', () => {
  it('turns the avatar data URL into an upload without fetch (CSP blocks fetch of data:)', async () => {
    const b = dataUrlToBlob('data:image/jpeg;base64,' + Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]).toString('base64'));
    expect(b.type).toBe('image/jpeg');
    expect([...new Uint8Array(await b.arrayBuffer())]).toEqual([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
  });
  it('links the phone profile only to the same person', () => {
    expect(samePerson({ ...base, name: 'Suat Human', email: 'humansuat@gmail.com' }, me('Suat H.', 'HumanSuat@gmail.com'))).toBe(true);
    expect(samePerson({ ...base, name: 'Suat Human', email: '' }, me('Suat Human', 'other@x.ch'))).toBe(true);
    expect(samePerson({ ...base, name: 'Suat Human', email: 'humansuat@gmail.com' }, me('Marco Rossi', 'marco@x.ch'))).toBe(false);
    expect(samePerson({ ...base, name: 'Suat Human', email: '' }, me('Marco Rossi', 'marco@x.ch'))).toBe(false);
  });
});
