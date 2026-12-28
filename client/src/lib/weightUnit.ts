export type WeightUnit = 'kg' | 'lb';

const STORAGE_KEY = 'fitmaster_weight_unit';
const KG_TO_LB = 2.2046226218;

export function getStoredWeightUnit(): WeightUnit {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === 'lb' ? 'lb' : 'kg';
  } catch {
    return 'kg';
  }
}

export function setStoredWeightUnit(unit: WeightUnit): void {
  try {
    localStorage.setItem(STORAGE_KEY, unit);
  } catch {
    // ignore storage errors
  }
}

export function kgToUnit(kg: number, unit: WeightUnit): number {
  if (unit === 'kg') return Math.round(kg * 10) / 10;
  return Math.round(kg * KG_TO_LB * 2) / 2;
}

export function unitToKg(value: number, unit: WeightUnit): number {
  if (unit === 'kg') return Math.round(value * 10) / 10;
  return Math.round((value / KG_TO_LB) * 10) / 10;
}

export function convertWeightText(
  text: string,
  from: WeightUnit,
  to: WeightUnit
): string {
  if (from === to) return text;
  const trimmed = text.trim();
  if (trimmed === '') return '';
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < 0) return text;
  const kg = unitToKg(num, from);
  return String(kgToUnit(kg, to));
}
