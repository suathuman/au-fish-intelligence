/**
 * First public profile: the developer's own catches at Au (Zürichsee), photos supplied by him.
 * Dates as he stated them: the first two on 3 Nov 2026, the others in October 2026 (day not given → month only).
 */
export interface Post { img: string; species: string; date: string; place: string }
export interface Profile { name: string; initials: string; topSpot: string; posts: Post[] }

const AU = 'Halbinsel Au, Zürichsee';
export const COMMUNITY: Profile = {
  name: 'Suat Human',
  initials: 'SH',
  topSpot: AU,
  posts: [
    { img: 'su-1', species: 'Hecht', date: '2026-11-03', place: AU },
    { img: 'su-2', species: 'Egli', date: '2026-11-03', place: AU },
    ...[3, 4, 5, 6, 7, 8, 9].map((i) => ({ img: `su-${i}`, species: 'Egli', date: '2026-10', place: AU })),
  ],
};
