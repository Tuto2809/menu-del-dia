import type { Lang } from './types';

/** Los 14 alérgenos de declaración obligatoria (Reglamento UE 1169/2011, Anexo II). */
export const ALLERGENS: { id: number; icon: string; names: Record<Lang, string> }[] = [
  { id: 1, icon: '🌾', names: { es: 'Gluten', ca: 'Gluten', en: 'Gluten', de: 'Gluten' } },
  { id: 2, icon: '🦐', names: { es: 'Crustáceos', ca: 'Crustacis', en: 'Crustaceans', de: 'Krebstiere' } },
  { id: 3, icon: '🥚', names: { es: 'Huevo', ca: 'Ou', en: 'Egg', de: 'Ei' } },
  { id: 4, icon: '🐟', names: { es: 'Pescado', ca: 'Peix', en: 'Fish', de: 'Fisch' } },
  { id: 5, icon: '🥜', names: { es: 'Cacahuetes', ca: 'Cacauets', en: 'Peanuts', de: 'Erdnüsse' } },
  { id: 6, icon: '🫘', names: { es: 'Soja', ca: 'Soja', en: 'Soy', de: 'Soja' } },
  { id: 7, icon: '🥛', names: { es: 'Lácteos', ca: 'Lactis', en: 'Milk', de: 'Milch' } },
  { id: 8, icon: '🌰', names: { es: 'Frutos de cáscara', ca: 'Fruits secs', en: 'Tree nuts', de: 'Schalenfrüchte' } },
  { id: 9, icon: '🥬', names: { es: 'Apio', ca: 'Api', en: 'Celery', de: 'Sellerie' } },
  { id: 10, icon: '🟡', names: { es: 'Mostaza', ca: 'Mostassa', en: 'Mustard', de: 'Senf' } },
  { id: 11, icon: '⚪', names: { es: 'Sésamo', ca: 'Sèsam', en: 'Sesame', de: 'Sesam' } },
  { id: 12, icon: '🍷', names: { es: 'Sulfitos', ca: 'Sulfits', en: 'Sulphites', de: 'Sulfite' } },
  { id: 13, icon: '🌸', names: { es: 'Altramuces', ca: 'Tramussos', en: 'Lupin', de: 'Lupinen' } },
  { id: 14, icon: '🦪', names: { es: 'Moluscos', ca: 'Mol·luscs', en: 'Molluscs', de: 'Weichtiere' } },
];

export const allergenById = (id: number) => ALLERGENS.find((a) => a.id === id);
