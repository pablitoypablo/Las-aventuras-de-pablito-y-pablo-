import { SkinDef, SwordDef } from './types';

export const SWORDS: SwordDef[] = [
  {
    id: 'bronze',
    name: 'Espada Dorada Clásica',
    price: 0,
    damageBonus: 0,
    bladeColor: '#fbbf24',
    edgeColor: '#fef9c3',
    length: 24,
  },
  {
    id: 'emerald',
    name: 'Hoja Esmeralda',
    price: 200,
    damageBonus: 1,
    bladeColor: '#10b981',
    edgeColor: '#a7f3d0',
    length: 27,
  },
  {
    id: 'flame',
    name: 'Sable Volcánico',
    price: 600,
    damageBonus: 2,
    bladeColor: '#f97316',
    edgeColor: '#fde047',
    length: 30,
  },
  {
    id: 'cyber',
    name: 'Sable Láser Futurista',
    price: 1500,
    damageBonus: 3,
    bladeColor: '#06b6d4',
    edgeColor: '#cffafe',
    length: 33,
  },
  {
    id: 'rainbow',
    name: 'Espada Arcoíris Suprema',
    price: 10000,
    damageBonus: 5,
    bladeColor: '#ec4899',
    edgeColor: '#fef08a',
    length: 37,
    rainbow: true,
  },
];

export const PABLO_SKINS: SkinDef[] = [
  {
    id: 'red_guard',
    name: 'Guardia Rojo',
    price: 0,
    suitColor: '#dc2626',
    shadeColor: '#991b1b',
    trimColor: '#18181b',
    maskColor: '#141416',
    emblemColor: '#ffffff',
  },
  {
    id: 'mexico_charro',
    name: 'Pablo Charro Oro',
    price: 300,
    suitColor: '#1c1917',
    shadeColor: '#09090b',
    trimColor: '#eab308',
    maskColor: '#141416',
    emblemColor: '#fde047',
  },
  {
    id: 'cyber_pablo',
    name: 'Pablo Ciber-Neón',
    price: 1200,
    suitColor: '#1d4ed8',
    shadeColor: '#1e3a8a',
    trimColor: '#22d3ee',
    maskColor: '#090d16',
    emblemColor: '#22d3ee',
  },
  {
    id: 'rainbow_pablo',
    name: 'Pablo Arcoíris',
    price: 10000,
    suitColor: '#ec4899',
    shadeColor: '#7e22ce',
    trimColor: '#fde047',
    maskColor: '#141416',
    emblemColor: '#38bdf8',
    rainbow: true,
  },
];

export const PABLITO_SKINS: SkinDef[] = [
  {
    id: 'pink_guard',
    name: 'Pablito Rosa Galleta',
    price: 0,
    suitColor: '#fb568c',
    shadeColor: '#be185d',
    trimColor: '#fda4af',
    maskColor: '#141416',
    emblemColor: '#ffffff',
  },
  {
    id: 'island_pablito',
    name: 'Pablito Isleño',
    price: 300,
    suitColor: '#0d9488',
    shadeColor: '#115e59',
    trimColor: '#fde047',
    maskColor: '#141416',
    emblemColor: '#fde047',
  },
  {
    id: 'cyber_pablito',
    name: 'Pablito Futuro',
    price: 1200,
    suitColor: '#7c3aed',
    shadeColor: '#4c1d95',
    trimColor: '#22d3ee',
    maskColor: '#090d16',
    emblemColor: '#67e8f9',
  },
  {
    id: 'rainbow_pablito',
    name: 'Pablito Arcoíris',
    price: 10000,
    suitColor: '#f59e0b',
    shadeColor: '#db2777',
    trimColor: '#a5f3fc',
    maskColor: '#141416',
    emblemColor: '#fde047',
    rainbow: true,
  },
];

export function getSwordDef(id: string): SwordDef {
  return SWORDS.find((s) => s.id === id) ?? SWORDS[0];
}

export function getPabloSkinDef(id: string): SkinDef {
  return PABLO_SKINS.find((s) => s.id === id) ?? PABLO_SKINS[0];
}

export function getPablitoSkinDef(id: string): SkinDef {
  return PABLITO_SKINS.find((s) => s.id === id) ?? PABLITO_SKINS[0];
}
