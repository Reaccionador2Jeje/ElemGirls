// Economy & Adoption Pricing System for all 100 ElemGirls (EG-001 to EG-100)

export const CURRENCY_NAME = 'Lumis';
export const STARTING_LUMIS = 350;

export const REWARDS = {
  coinNormal: 20,
  coinRare: 45,
  feed: 10,
  play: 18,
  talk: 14,
  rest: 8,
  interactProp: 25,
  storyChapter: 60
};

export function getCharacterPrice(character) {
  if (!character) return 0;
  if (character.id === 'EG-001') return 0; // Starter companion
  const num = parseInt(String(character.id).replace(/\D+/g, ''), 10) || 1;
  const ch = character.chapter || 1;
  // Smooth tier progression from 120 Lumis (early chapters) to 640 Lumis (late rare concepts)
  const base = 100 + ch * 48;
  const variance = ((num * 17) % 5) * 15;
  return Math.round((base + variance) / 10) * 10;
}

export function getRarityLabel(character) {
  const price = getCharacterPrice(character);
  if (price === 0) return 'Inicial';
  if (price <= 200) return 'Común';
  if (price <= 340) return 'Especial';
  if (price <= 480) return 'Rara';
  return 'Legendaria';
}
