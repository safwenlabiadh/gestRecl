// ✅ Canonical Tunisia governorates (24)
const TN_GOVERNORATES = Object.freeze([
  'Ariana', 'Béja', 'Ben Arous', 'Bizerte', 'Gabès', 'Gafsa', 'Jendouba',
  'Kairouan', 'Kasserine', 'Kébili', 'Kef', 'Mahdia', 'Manouba', 'Medenine',
  'Monastir', 'Nabeul', 'Sfax', 'Sidi Bouzid', 'Siliana', 'Sousse',
  'Tataouine', 'Tozeur', 'Tunis', 'Zaghouan',
]);

function stripDiacritics(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function normKey(s) {
  return stripDiacritics(s)
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

/**
 * ✅ Known legacy spellings you may already have in DB / frontend
 * Keep this list small and intentional.
 */
const LEGACY_VARIANTS = Object.freeze({
  Kef: ['Le Kef'],
  'Kébili': ['Kebili'],
  'Béja': ['Beja'],
  'Gabès': ['Gabes'],
  Manouba: ['La Manouba'],
  'Ben Arous': ['Benarous', 'Ben Arous'],
  'Sidi Bouzid': ['Sidi Bou Zid'],
});

/**
 * ✅ Aliases (normalized input -> canonical)
 * Important: keys MUST be normKey(...) results
 */
const ALIASES = new Map([
  [normKey('Le Kef'), 'Kef'],
  [normKey('Kef'), 'Kef'],

  [normKey('Kebili'), 'Kébili'],
  [normKey('Kébili'), 'Kébili'],

  [normKey('Beja'), 'Béja'],
  [normKey('Béja'), 'Béja'],

  [normKey('Gabes'), 'Gabès'],
  [normKey('Gabès'), 'Gabès'],

  [normKey('La Manouba'), 'Manouba'],
  [normKey('Manouba'), 'Manouba'],

  [normKey('Ben Arous'), 'Ben Arous'],
  [normKey('Benarous'), 'Ben Arous'],

  [normKey('Sidi Bou Zid'), 'Sidi Bouzid'],
  [normKey('Sidi Bouzid'), 'Sidi Bouzid'],
]);

function toCanonicalGovernorate(input) {
  const key = normKey(input);
  if (!key) return null;

  const aliased = ALIASES.get(key);
  if (aliased) return aliased;

  const found = TN_GOVERNORATES.find((g) => normKey(g) === key);
  return found || null;
}

/**
 * ✅ For querying old DB values:
 * e.g. adminRegions=['Kef'] should match claim.data.region in ['Kef','Le Kef']
 */
function variantsForGovernorate(input) {
  const canon = toCanonicalGovernorate(input) || String(input || '').trim();
  if (!canon) return [];

  const out = new Set([canon]);

  const legacy = LEGACY_VARIANTS[canon] || [];
  for (const v of legacy) out.add(String(v).trim());

  return Array.from(out);
}

module.exports = { TN_GOVERNORATES, toCanonicalGovernorate, variantsForGovernorate, normKey };

// backward compatible export style
module.exports.TN_GOVERNORATES = TN_GOVERNORATES;