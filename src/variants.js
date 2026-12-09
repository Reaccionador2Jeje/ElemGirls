// Collectible appearance variants belong to an existing character ID; they never create new identities.
export const VARIANT_RARITIES = [
  { id: 'normal', label: 'Normal', icon: '◇', order: 0, fragmentCost: 0, description: 'Diseño original.', portraitFilter: 'none' },
  { id: 'rare', label: 'Rara', icon: '◆', order: 1, fragmentCost: 3, description: 'Vestuario alternativo, detalles brillantes y aura elemental sutil.', portraitFilter: 'saturate(1.2) brightness(1.08)' },
  { id: 'epic', label: 'Épica', icon: '✦', order: 2, fragmentCost: 8, description: 'Traje ceremonial, accesorios elaborados y efectos elementales visibles.', portraitFilter: 'saturate(1.35) contrast(1.08)' },
  { id: 'legendary', label: 'Legendaria', icon: '★', order: 3, fragmentCost: 20, description: 'Diseño majestuoso, ornamentos únicos y aura de gran intensidad.', portraitFilter: 'saturate(1.5) contrast(1.12) brightness(1.06)' },
  { id: 'celestial', label: 'Celestial', icon: '✧', order: 4, fragmentCost: 50, description: 'Interpretación celestial con motivos cósmicos y acabado extraordinario.', portraitFilter: 'saturate(1.5) hue-rotate(16deg) brightness(1.12)' }
];

export function getVariant(rarityId) {
  const rarity = VARIANT_RARITIES.find((item) => item.id === rarityId);
  if (!rarity) throw new Error('Rareza de variante desconocida: ' + rarityId);
  return rarity;
}

export function getVariantCollection(collection, characterId) {
  const owned = collection && collection[characterId];
  return Array.isArray(owned) ? [...new Set(['normal', ...owned])] : ['normal'];
}

export function unlockVariant(collection, fragments, characterId, rarityId) {
  if (!characterId) return { ok: false, reason: 'No se indicó una ElemGirl.' };
  const variant = getVariant(rarityId);
  if (rarityId === 'normal') return { ok: false, reason: 'La variante Normal ya está disponible.' };
  const owned = getVariantCollection(collection, characterId);
  if (owned.includes(rarityId)) return { ok: false, reason: 'Ya tienes esta variante.' };
  if (Number(fragments) < variant.fragmentCost) return { ok: false, reason: 'Todavía no tienes suficientes Fragmentos de Aura.' };
  return { ok: true, fragments: Number(fragments) - variant.fragmentCost, collection: { ...(collection || {}), [characterId]: [...owned, rarityId] } };
}

export function getVariantPortraitStyle(rarityId) { return getVariant(rarityId).portraitFilter || 'none'; }
