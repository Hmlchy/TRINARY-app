/** Pordcast state: saved cities, units, cached forecasts and advisories already broadcast. */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { safeStorage } from '../lib/storage';
import type { City } from '../data/types';
import { CITY_DB, DEFAULT_CITY_IDS } from '../data/cities';
import { fetchForecast, synthForecast, type Forecast } from '../lib/weather';
import type { TempUnit } from '../lib/pord';

const FRESH_MS = 20 * 60_000;

interface WeatherState {
  cities: City[];
  unit: TempUnit;
  forecasts: Record<string, { data: Forecast; fetchedAt: number }>;
  loading: Record<string, boolean>;
  alertsSent: Record<string, true>;
  activeIndex: number;

  load(city: City, force?: boolean): Promise<void>;
  loadAll(): void;
  addCity(c: City): void;
  removeCity(id: string): void;
  setUnit(u: TempUnit): void;
  setActive(i: number): void;
  markAlert(key: string): boolean;
}

export const useWeather = create<WeatherState>()(
  persist(
    (set, get) => ({
      cities: DEFAULT_CITY_IDS.map((id) => CITY_DB.find((c) => c.id === id)!).filter(Boolean),
      unit: 'C',
      forecasts: {},
      loading: {},
      alertsSent: {},
      activeIndex: 0,

      async load(city, force) {
        const cached = get().forecasts[city.id];
        if (!force && cached && !cached.data.synthetic && Date.now() - cached.fetchedAt < FRESH_MS) return;
        if (get().loading[city.id]) return;
        set((s) => ({ loading: { ...s.loading, [city.id]: true } }));
        let data: Forecast;
        try {
          data = await fetchForecast(city);
        } catch {
          data = cached?.data && !cached.data.synthetic ? cached.data : synthForecast(city);
        }
        set((s) => ({
          forecasts: { ...s.forecasts, [city.id]: { data, fetchedAt: Date.now() } },
          loading: { ...s.loading, [city.id]: false },
        }));
      },
      loadAll: () => get().cities.forEach((c) => void get().load(c)),
      addCity: (c) => {
        if (get().cities.some((x) => x.id === c.id)) return;
        set((s) => ({ cities: [...s.cities, c] }));
        void get().load(c);
      },
      removeCity: (id) => set((s) => ({ cities: s.cities.filter((c) => c.id !== id), activeIndex: 0 })),
      setUnit: (unit) => set({ unit }),
      setActive: (activeIndex) => set({ activeIndex }),
      markAlert: (key) => {
        if (get().alertsSent[key]) return false;
        set((s) => ({ alertsSent: { ...s.alertsSent, [key]: true } }));
        return true;
      },
    }),
    {
      name: 'trinary:weather',
      version: 1,
      storage: createJSONStorage(() => safeStorage),
      partialize: (s) => ({ cities: s.cities, unit: s.unit, forecasts: s.forecasts, alertsSent: s.alertsSent }),
    },
  ),
);
