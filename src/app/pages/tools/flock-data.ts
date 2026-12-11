import { MAX_INTEGER } from '../../core/validation';

import { FLOCK_REFERENCE } from './flock-reference';
import type { FlockKind } from './flock-reference';

export const FLOCK_KINDS = { layers: 'Ponedoras', broilers: 'Pollos de engorde' };
export const DEFAULT_END_WEEK = { layers: 80, broilers: 6 };
export const MAX_END_WEEK = { layers: 80, broilers: 7 };
export const NOTES_LIMIT = 2000;

export interface FlockFields {
  kind: FlockKind;
  name: string;
  arrival_date: string;
  arrival_age_weeks: number;
  arrival_condition: string;
  initial_count: number;
  end_week: number;
}

export interface Flock extends FlockFields {
  id: string;
  closed_at: string | null;
}

export const MEASUREMENTS = [
  { key: 'feed_g', label: 'Alimento (g/ave/día)', min: 0, max: 1000 },
  { key: 'water_ml', label: 'Agua (ml/ave/día)', min: 0, max: 5000 },
  { key: 'temperature_c', label: 'Temperatura (°C)', min: -30, max: 65 },
  { key: 'humidity_pct', label: 'Humedad (%)', min: 0, max: 100 },
  { key: 'light_hours', label: 'Horas de luz', min: 0, max: 24 },
  { key: 'weight_g', label: 'Peso corporal (g)', min: 0, max: 15000 },
  { key: 'eggs_collected', label: 'Huevos recogidos en la semana', min: 0, max: MAX_INTEGER, decimals: 0 },
  { key: 'laying_pct', label: 'Postura (%)', min: 0, max: 100 },
  { key: 'mortality', label: 'Mortalidad (aves muertas o descartadas)', min: 0, max: MAX_INTEGER, decimals: 0 },
] as const;
export type MeasurementKey = (typeof MEASUREMENTS)[number]['key'];

export type WeekMeasurements = Record<Exclude<MeasurementKey, 'mortality'>, number | null> & {
  week: number;
  mortality: number;
};

export interface FlockWeek extends WeekMeasurements {
  vaccines: Record<string, boolean>;
  sick_notes: string | null;
  observations: string | null;
}

export interface FlockAlert {
  id: string;
  week: number | null;
  message: string;
  created_at: string;
}

export interface AdminFlock {
  id: string;
  name: string;
  kind: FlockKind;
  full_name: string | null;
  username: string | null;
  email: string | null;
  phone: string | null;
  current_week: number;
  last_week: number | null;
  last_week_at: string | null;
  last_loaded_at: string | null;
  live_count: number;
  mortality_pct: number;
  alert_count: number;
  initial_count: number;
  closed_at: string | null;
  measurements: WeekMeasurements[];
}

const caracasDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Caracas', dateStyle: 'short' });

export function flockDate(date = new Date()): string {
  return caracasDate.format(date);
}

export function currentFlockWeek(flock: Flock): number {
  const date = flockDate(flock.closed_at ? new Date(flock.closed_at) : new Date());
  const days = (Date.parse(date) - Date.parse(flock.arrival_date)) / 86_400_000;
  return days < 0 ? 0 : Math.min(flock.end_week, flock.arrival_age_weeks + Math.floor(days / 7));
}

export function hasLaying(kind: FlockKind, week: number): boolean {
  return kind === 'layers' && week >= 18;
}

export function layingPercent(
  row: Pick<WeekMeasurements, 'laying_pct' | 'eggs_collected'>,
  live: number,
): number | null {
  return row.laying_pct ?? (row.eggs_collected === null || live <= 0 ? null : (100 * row.eggs_collected) / (live * 7));
}

export function flockDeviations(kind: FlockKind, row: WeekMeasurements, live: number): MeasurementKey[] {
  const reference = FLOCK_REFERENCE[kind][row.week - 1];
  const actual = { ...row, laying_pct: layingPercent(row, live) };
  return MEASUREMENTS.map(({ key }) => key).filter((key) => {
    if (key === 'mortality' || key === 'eggs_collected') return false;
    const ideal = reference[key];
    const value = actual[key];
    if (key === 'laying_pct' && ideal && value !== null) {
      // Compara con la precisión que se muestra en el registro.
      const round = (percent: number) => Math.round(percent * 100) / 100;
      return round(value) < round(ideal.min) || round(value) > round(ideal.max);
    }
    return ideal && value !== null && (value < ideal.min || value > ideal.max);
  });
}

export function emptyWeek(week: number): FlockWeek {
  return {
    week,
    feed_g: null,
    water_ml: null,
    temperature_c: null,
    humidity_pct: null,
    light_hours: null,
    weight_g: null,
    laying_pct: null,
    eggs_collected: null,
    mortality: 0,
    vaccines: {},
    sick_notes: null,
    observations: null,
  };
}
