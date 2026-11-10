/**
 * A few warm ways to say the same thing, so a message never sounds like a machine repeating itself.
 * Same facts, same placeholders as the base keys in the dictionaries; picked per day and person.
 * Languages without variants use the base text.
 */
export const PUSH_VARIANTS: Partial<Record<string, Partial<Record<string, string[]>>>> = {
  de: {
    'push.mornN': [
      'Guten Morgen, {name}! Heute lohnt es sich: {species} gegen {hour}:00 Uhr ({score}/10). Petri Heil! 🎣',
      'Morgen, {name} ☀️ Heute sieht’s richtig gut aus: {species} gegen {hour}:00 Uhr ({score}/10).',
      '{name}, heute ist so ein Tag 🎣 {species} am besten gegen {hour}:00 Uhr ({score}/10). Viel Spass am Wasser!',
    ],
    'push.dailyN': [
      '{name}, morgen am besten gegen {hour}:00 Uhr: {species}, {label} ({score}/10). Schlaf gut! 🌙',
      'Kleiner Ausblick, {name}: Morgen gegen {hour}:00 Uhr {species}, {label} ({score}/10). Gute Nacht 🌙',
      '{name}, merk dir {hour}:00 Uhr für morgen: {species}, {label} ({score}/10). 🎣',
    ],
    'push.mineN': [
      '{name}, heute sieht’s aus wie an deinen Fangtagen ({what}): {species} gegen {hour}:00 Uhr ({score}/10). Das könnte was werden! 🎣',
      'Das kennst du, {name}: {what}. Genau wie an deinen guten Tagen. {species} gegen {hour}:00 Uhr ({score}/10).',
    ],
  },
  en: {
    'push.mornN': [
      'Good morning, {name}! Today is worth it: {species} around {hour}:00 ({score}/10). Tight lines! 🎣',
      'Morning, {name} ☀️ Today looks really good: {species} around {hour}:00 ({score}/10).',
      '{name}, it’s one of those days 🎣 {species} best around {hour}:00 ({score}/10). Enjoy the water!',
    ],
    'push.dailyN': [
      '{name}, best tomorrow around {hour}:00: {species}, {label} ({score}/10). Sleep well! 🌙',
      'A quick look ahead, {name}: tomorrow around {hour}:00, {species}, {label} ({score}/10). Good night 🌙',
    ],
    'push.mineN': [
      '{name}, today looks like your catch days ({what}): {species} around {hour}:00 ({score}/10). This could be a good one! 🎣',
      'You know this one, {name}: {what}. Just like your good days. {species} around {hour}:00 ({score}/10).',
    ],
  },
  tr: {
    'push.mornN': [
      'Günaydın {name}! Bugün değer: {species}, saat {hour}:00 civarı ({score}/10). Rastgele! 🎣',
      'Günaydın {name} ☀️ Bugün gerçekten iyi görünüyor: {species}, saat {hour}:00 civarı ({score}/10).',
      '{name}, bugün o günlerden 🎣 {species} en iyi saat {hour}:00 civarı ({score}/10). Keyifli avlar!',
    ],
    'push.dailyN': [
      '{name}, yarın en iyisi saat {hour}:00 civarı: {species}, {label} ({score}/10). İyi geceler! 🌙',
      'Yarına kısa bir bakış {name}: saat {hour}:00 civarı {species}, {label} ({score}/10). İyi uykular 🌙',
    ],
    'push.mineN': [
      '{name}, bugün av tuttuğun günlere benziyor ({what}): {species}, saat {hour}:00 civarı ({score}/10). Güzel olabilir! 🎣',
      'Bunu tanıyorsun {name}: {what}. Tıpkı iyi günlerin gibi. {species}, saat {hour}:00 civarı ({score}/10).',
    ],
  },
  fr: {
    'push.mornN': [
      'Bonjour {name} ! Aujourd’hui ça vaut le coup : {species} vers {hour}h ({score}/10). Petri Heil ! 🎣',
      '{name}, c’est un de ces jours 🎣 {species} au mieux vers {hour}h ({score}/10). Profite de l’eau !',
    ],
    'push.dailyN': [
      '{name}, demain le mieux vers {hour}h : {species}, {label} ({score}/10). Bonne nuit ! 🌙',
      'Petit aperçu, {name} : demain vers {hour}h, {species}, {label} ({score}/10). Bonne nuit 🌙',
    ],
  },
  it: {
    'push.mornN': [
      'Buongiorno {name}! Oggi merita: {species} verso le {hour}:00 ({score}/10). Petri Heil! 🎣',
      '{name}, oggi è una di quelle giornate 🎣 {species} al meglio verso le {hour}:00 ({score}/10). Goditi l’acqua!',
    ],
    'push.dailyN': [
      '{name}, domani il meglio verso le {hour}:00: {species}, {label} ({score}/10). Buonanotte! 🌙',
      'Uno sguardo a domani, {name}: verso le {hour}:00 {species}, {label} ({score}/10). Buonanotte 🌙',
    ],
  },
};

/** Deterministic pick (same person + day → same text, next day another one). */
export function pickVariant(lang: string, key: string, seed: string): string | null {
  const list = PUSH_VARIANTS[lang]?.[key];
  if (!list?.length) return null;
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return list[h % list.length]!;
}
