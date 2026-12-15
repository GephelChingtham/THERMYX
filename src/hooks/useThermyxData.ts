/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import mockWatchFixture from '@/data/mockWatch.json';
import {
  GLOBAL_COASTAL_STATIONS,
  OceanBasin,
  resolveStationIanaZone,
} from '@/data/globalCoastalStations';
import {
  GeoPoint,
  LockedArrivalRecord,
  WavePredictionItem,
  TsunamiAlert,
  SubductionZoneWatch,
  deriveWatchLevel,
  inferBasinForCoords,
  evaluateTsunamiTrigger,
  getConnectedBasins,
  computeMaritimeBathymetry,
  computeAllWatchZones,
  formatIstUtcClockSeconds,
  formatIstUtcExactMs,
} from '@/lib/tsunamiEngine';

export interface LockedLedgerEvent {
  id: string;
  title: string;
  magnitude: number;
  depth_km: number;
  epicenter_ocean_depth_m: number;
  coords: GeoPoint;
  origin_time_ms: number;
  detected_at_ms: number;
  arrivals: Record<string, LockedArrivalRecord>;
}

export interface TsunamiLedgerStore {
  order: string[];
  events: Record<string, LockedLedgerEvent>;
}

export interface ParsedTriggeredQuake {
  id: string;
  title: string;
  magnitude: number;
  depth_km: number;
  epicenter_ocean_depth_m: number;
  source_basin: OceanBasin;
  coords: GeoPoint;
  origin_time_ms: number;
}

export interface CumulativeQualifiedQuake {
  id: string;
  originTimeMs: number;
  dateTimeDisplay: string;
  magnitude: number;
  depthKm: number;
  title: string;
  nearestCity: string;
  nearestIanaZone?: string;
  nearestArrivalMs: number | null;
  confirmed: boolean;
}

export interface PastWatchlistEntry {
  id: string;
  title: string;
  magnitude: number;
  depthKm: number;
  sourceBasin: string;
  originTimeMs: number;
  originDisplay: string;
  nearestCity: string;
  nearestIanaZone: string;
  firstArrivalMs: number | null;
  finalArrivalMs: number | null;
  completedAtMs: number;
  stopsCount: number;
  statusLabel: string;
}

export interface QualifyingQuakeRow {
  id: string;
  originTimeMs: number;
  timeDisplay: string;
  magnitude: number;
  depthKm: number;
  title: string;
  nearestCity: string;
  nearestIanaZone: string;
  nearestArrivalMs: number | null;
}

export interface ThermyxDataState {
  useMock: boolean;
  setUseMock: (value: boolean | ((prev: boolean) => boolean)) => void;
  toggleUseMock: () => void;
  simulateStale: boolean;
  toggleSimulateStale: () => void;
  dataSourceLabel: string;
  qualifiedAlerts: TsunamiAlert[];
  qualifyingEvents: QualifyingQuakeRow[];
  cumulativeQuakes: CumulativeQualifiedQuake[];
  pastWatchlist: PastWatchlistEntry[];
  watchZones: SubductionZoneWatch[];
  generatedAt: string | null;
  generatedAtMs: number | null;
  updatedMinutesAgo: number | null;
  isStale: boolean;
  modelValidation: Record<string, unknown> | null;
}

const THREE_HOURS_MS = 3 * 60 * 60 * 1000;

const LOCAL_WATCH_JSON_URL = '/data/watch.json';
const LOCAL_JSON_URL = '/data/tsunami.json';
const LOCAL_SEISMIC_ALL_URL = '/data/seismic_all.json';
const LOCAL_VALIDATION_JSON_URL = '/data/model_validation.json';
const USGS_DAY_45_URL =
  'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson';
const USGS_WEEK_25_URL =
  'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_week.geojson';

const LEDGER_STORAGE_KEY = 'thermyx_tsunami_ledger_v4';
const CUMULATIVE_STORAGE_KEY = 'thermyx_qualified_quakes_v1';
const PAST_WATCHLIST_STORAGE_KEY = 'thermyx_past_watchlist_v1';
const POLL_INTERVAL_MS = 30000;

function formatCompactTravel(etaMinutes: number): string {
  const totalMins = Math.max(0, Math.round(etaMinutes));
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hours === 0) return `${String(mins).padStart(2, '0')}m`;
  return `${hours}h ${String(mins).padStart(2, '0')}m`;
}

function readCumulativeQuakes(): CumulativeQualifiedQuake[] {
  try {
    const raw = localStorage.getItem(CUMULATIVE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return (parsed as CumulativeQualifiedQuake[]).filter(
      (q) =>
        q &&
        typeof q === 'object' &&
        Number(q.magnitude) >= 6.8 &&
        Number(q.depthKm) <= 40.0
    );
  } catch {
    return [];
  }
}

function writeCumulativeQuakes(rows: CumulativeQualifiedQuake[]): void {
  try {
    localStorage.setItem(CUMULATIVE_STORAGE_KEY, JSON.stringify(rows));
  } catch {
    // Ignore storage errors
  }
}

function mergeCumulativeQuakesAppendOnly(
  existing: CumulativeQualifiedQuake[],
  incoming: CumulativeQualifiedQuake[]
): CumulativeQualifiedQuake[] {
  if (incoming.length === 0) return existing;
  const seen = new Set(existing.map((item) => item.id));
  const additions: CumulativeQualifiedQuake[] = [];
  for (const item of incoming) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      additions.push(item);
    }
  }
  if (additions.length === 0) return existing;

  const merged = [...additions, ...existing].sort((a, b) => b.originTimeMs - a.originTimeMs);
  writeCumulativeQuakes(merged);
  return merged;
}

function readPastWatchlist(): PastWatchlistEntry[] {
  try {
    const raw = localStorage.getItem(PAST_WATCHLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return (parsed as PastWatchlistEntry[])
      .filter(
        (item) =>
          item &&
          typeof item === 'object' &&
          Number(item.magnitude) >= 6.8 &&
          Number(item.depthKm) <= 40.0
      )
      .sort((a, b) => b.originTimeMs - a.originTimeMs);
  } catch {
    return [];
  }
}

function writePastWatchlist(rows: PastWatchlistEntry[]): void {
  try {
    localStorage.setItem(PAST_WATCHLIST_STORAGE_KEY, JSON.stringify(rows));
  } catch {
    // Ignore storage errors
  }
}

function mergePastWatchlistAppendOnly(
  existing: PastWatchlistEntry[],
  incoming: PastWatchlistEntry[]
): PastWatchlistEntry[] {
  if (incoming.length === 0) return existing;
  const seen = new Set(existing.map((item) => item.id));
  const additions: PastWatchlistEntry[] = [];
  for (const item of incoming) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      additions.push(item);
    }
  }
  if (additions.length === 0) return existing;

  const merged = [...additions, ...existing].sort((a, b) => b.originTimeMs - a.originTimeMs);
  writePastWatchlist(merged);
  return merged;
}

function computeNearestCoastalEta(
  lat: number,
  lng: number,
  originTimeMs: number
): { nearestCity: string; nearestIanaZone: string; nearestArrivalMs: number | null } {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return { nearestCity: 'Coastal Zone', nearestIanaZone: 'UTC', nearestArrivalMs: null };
  }
  const srcBasin = inferBasinForCoords(lat, lng).basin;
  const connected = getConnectedBasins(srcBasin);
  const stations = GLOBAL_COASTAL_STATIONS.filter((s) => connected.has(s.basin));
  let nearestCity = 'Coastal Zone';
  let nearestIanaZone = 'UTC';
  let nearestArrivalMs: number | null = null;

  for (const st of stations) {
    const eta = computeMaritimeBathymetry(
      lat,
      lng,
      srcBasin,
      st.lat,
      st.lng,
      st.basin,
      st.deep_ocean_m,
      originTimeMs
    );
    if (nearestArrivalMs === null || eta.arrival_timestamp_ms < nearestArrivalMs) {
      nearestArrivalMs = eta.arrival_timestamp_ms;
      nearestCity = st.name;
      nearestIanaZone = st.ianaZone;
    }
  }
  return { nearestCity, nearestIanaZone, nearestArrivalMs };
}

function extractQualifyingFromRawItems(items: any[]): CumulativeQualifiedQuake[] {
  const out: CumulativeQualifiedQuake[] = [];
  for (const raw of items) {
    if (!raw || typeof raw !== 'object') continue;

    const isGeoJsonFeature = raw.type === 'Feature' && raw.geometry && raw.properties;
    const props = isGeoJsonFeature ? raw.properties : raw;
    const coords = isGeoJsonFeature ? raw.geometry?.coordinates : null;

    const mag = Number(props.magnitude ?? props.mag);
    const rawDepth = isGeoJsonFeature ? Number(coords?.[2]) : Number(props.depth_km);
    const depthKm = Number.isFinite(rawDepth) ? Math.max(0, rawDepth) : NaN;
    const lat = Number(isGeoJsonFeature ? coords?.[1] : props.coords?.lat ?? props.lat);
    const lng = Number(isGeoJsonFeature ? coords?.[0] : props.coords?.lng ?? props.lon ?? props.lng);

    if (!Number.isFinite(mag) || !Number.isFinite(depthKm) || mag < 6.8 || depthKm > 40.0) {
      continue;
    }

    const oceanDepthM = props.ocean_depth_m ?? props.epicenter_ocean_depth_m;
    let offshoreOk =
      props.is_offshore !== false && (oceanDepthM === undefined || Number(oceanDepthM) >= 100);
    if (offshoreOk && Number.isFinite(lat) && Number.isFinite(lng)) {
      const verdict = evaluateTsunamiTrigger(mag, depthKm, lat, lng);
      offshoreOk = verdict.triggered && verdict.epicenter_ocean_depth_m >= 100;
    }
    if (!offshoreOk) continue;

    const originTimeMs = Number(props.origin_time_ms ?? props.time_ms ?? props.time);
    if (!Number.isFinite(originTimeMs) || originTimeMs <= 0) continue;

    const id = String(raw.id ?? props.id ?? `${lat}-${lng}-${originTimeMs}`);
    const title = String(props.title ?? props.place ?? 'Offshore Ocean Earthquake');

    let nearestCity = String(props.nearest_city ?? props.nearest_coast_name ?? 'Coastal Zone');
    let nearestIanaZone = String(
      props.nearest_iana_zone ?? props.ianaZone ?? resolveStationIanaZone(nearestCity, lat, lng)
    );
    let nearestArrivalMs: number | null = props.arrival_timestamp_ms
      ? Number(props.arrival_timestamp_ms)
      : null;

    if (Array.isArray(props.predictions) && props.predictions.length > 0) {
      const sorted = [...props.predictions].sort(
        (a: any, b: any) => Number(a.arrival_timestamp_ms || 0) - Number(b.arrival_timestamp_ms || 0)
      );
      const first = sorted[0];
      if (first) {
        nearestCity = String(first.name || first.city || nearestCity);
        nearestIanaZone = String(
          first.ianaZone ||
            first.iana_zone ||
            resolveStationIanaZone(nearestCity, Number(first.lat), Number(first.lng))
        );
        if (first.arrival_timestamp_ms) {
          nearestArrivalMs = Number(first.arrival_timestamp_ms);
        }
      }
    } else if (nearestArrivalMs === null && Number.isFinite(lat) && Number.isFinite(lng)) {
      const eta = computeNearestCoastalEta(lat, lng, originTimeMs);
      nearestCity = eta.nearestCity;
      nearestIanaZone = eta.nearestIanaZone;
      nearestArrivalMs = eta.nearestArrivalMs;
    }

    const confirmed = Boolean(
      props.confirmed === true || props.usgs_tsunami_flag === 1 || props.tsunami === 1
    );

    out.push({
      id,
      originTimeMs,
      dateTimeDisplay: formatIstUtcClockSeconds(originTimeMs),
      magnitude: mag,
      depthKm,
      title,
      nearestCity,
      nearestIanaZone,
      nearestArrivalMs,
      confirmed,
    });
  }
  return out;
}

function readLedgerStore(): TsunamiLedgerStore {
  try {
    const raw = localStorage.getItem(LEDGER_STORAGE_KEY);
    if (!raw) return { order: [], events: {} };
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === 'object' &&
      Array.isArray(parsed.order) &&
      parsed.events &&
      typeof parsed.events === 'object'
    ) {
      return parsed as TsunamiLedgerStore;
    }
    return { order: [], events: {} };
  } catch {
    return { order: [], events: {} };
  }
}

function writeLedgerStore(store: TsunamiLedgerStore): void {
  try {
    localStorage.setItem(LEDGER_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage errors
  }
}

function parseQualifiedQuakes(dayGeojson: any, weekGeojson: any): ParsedTriggeredQuake[] {
  const dayFeatures = Array.isArray(dayGeojson?.features) ? dayGeojson.features : [];
  const weekFeatures = Array.isArray(weekGeojson?.features) ? weekGeojson.features : [];
  const combined = [...dayFeatures, ...weekFeatures];
  const seen = new Set<string>();
  const qualified: ParsedTriggeredQuake[] = [];

  for (const f of combined) {
    const coords = f?.geometry?.coordinates;
    const props = f?.properties;
    if (!Array.isArray(coords) || coords.length < 2 || !props) continue;

    const id = String(f.id || `${coords[1]}-${coords[0]}-${props.time}`);
    if (seen.has(id)) continue;
    seen.add(id);

    const mag = Number(props.mag);
    const lng = Number(coords[0]);
    const lat = Number(coords[1]);
    if (!Number.isFinite(mag) || !Number.isFinite(lat) || !Number.isFinite(lng)) continue;

    const rawDepth = Number(coords[2]);
    const depth_km = Number.isFinite(rawDepth) ? Math.max(0, rawDepth) : 10;

    if (mag < 6.8 || depth_km > 40.0) continue;
    const verdict = evaluateTsunamiTrigger(mag, depth_km, lat, lng);
    if (!verdict.triggered || verdict.epicenter_ocean_depth_m < 100) continue;

    qualified.push({
      id,
      title: String(props.place || 'Offshore Ocean Earthquake'),
      magnitude: mag,
      depth_km,
      epicenter_ocean_depth_m: verdict.epicenter_ocean_depth_m,
      source_basin: verdict.source_basin,
      coords: { lat, lng },
      origin_time_ms: Number(props.time),
    });
  }

  return qualified.sort((a, b) => b.origin_time_ms - a.origin_time_ms);
}

function syncQualifiedLedger(
  current: TsunamiLedgerStore,
  quakes: ParsedTriggeredQuake[]
): TsunamiLedgerStore {
  const activeIdSet = new Set(quakes.map((q) => q.id));
  const nextEvents: Record<string, LockedLedgerEvent> = {};
  const nextOrder: string[] = [];

  for (const q of quakes) {
    const existing = current.events[q.id];
    if (existing) {
      nextEvents[q.id] = existing;
      nextOrder.push(q.id);
      continue;
    }

    const connected = getConnectedBasins(q.source_basin);
    const arrivals: Record<string, LockedArrivalRecord> = {};
    for (const cp of GLOBAL_COASTAL_STATIONS) {
      if (!connected.has(cp.basin)) continue;
      arrivals[cp.id] = computeMaritimeBathymetry(
        q.coords.lat,
        q.coords.lng,
        q.source_basin,
        cp.lat,
        cp.lng,
        cp.basin,
        cp.deep_ocean_m,
        q.origin_time_ms
      );
    }

    nextEvents[q.id] = {
      id: q.id,
      title: q.title,
      magnitude: q.magnitude,
      depth_km: q.depth_km,
      epicenter_ocean_depth_m: q.epicenter_ocean_depth_m,
      coords: q.coords,
      origin_time_ms: q.origin_time_ms,
      detected_at_ms: Date.now(),
      arrivals,
    };
    nextOrder.push(q.id);
  }

  const unchanged =
    nextOrder.length === current.order.length &&
    nextOrder.every((id, idx) => current.order[idx] === id && activeIdSet.has(id));

  if (unchanged) return current;

  const nextStore: TsunamiLedgerStore = { order: nextOrder, events: nextEvents };
  writeLedgerStore(nextStore);
  return nextStore;
}

function hydrateQualifiedAlerts(store: TsunamiLedgerStore): TsunamiAlert[] {
  return store.order
    .map((id) => store.events[id])
    .filter((ev): ev is LockedLedgerEvent => Boolean(ev))
    .filter((ev) => {
      if (ev.magnitude < 6.8 || ev.depth_km > 40.0) return false;
      const verdict = evaluateTsunamiTrigger(
        ev.magnitude,
        ev.depth_km,
        ev.coords.lat,
        ev.coords.lng
      );
      return verdict.triggered && verdict.epicenter_ocean_depth_m >= 100;
    })
    .map((ev) => {
      const source_basin = inferBasinForCoords(ev.coords.lat, ev.coords.lng).basin;
      const connected = getConnectedBasins(source_basin);
      const detected_at_display = formatIstUtcExactMs(ev.detected_at_ms);
      const origin_display = formatIstUtcClockSeconds(ev.origin_time_ms);

      const predictions: WavePredictionItem[] = GLOBAL_COASTAL_STATIONS.filter((cp) =>
        connected.has(cp.basin)
      )
        .map((cp) => {
          const record =
            ev.arrivals[cp.id] ||
            computeMaritimeBathymetry(
              ev.coords.lat,
              ev.coords.lng,
              source_basin,
              cp.lat,
              cp.lng,
              cp.basin,
              cp.deep_ocean_m,
              ev.origin_time_ms
            );
          return {
            id: `${ev.id}-${cp.id}`,
            stationId: cp.id,
            alertId: ev.id,
            alertTitle: ev.title,
            name: cp.name,
            basin: cp.basin,
            lat: cp.lat,
            lng: cp.lng,
            waypoints: record.waypoints,
            distance_km: record.distance_km,
            avg_depth_m: record.avg_depth_m,
            effective_speed_kmh: record.effective_speed_kmh,
            travel_formatted: record.travel_formatted,
            detected_at_ms: ev.detected_at_ms,
            detected_at_display,
            arrival_timestamp_ms: record.arrival_timestamp_ms,
            arrival_display: formatIstUtcClockSeconds(record.arrival_timestamp_ms),
            ianaZone: cp.ianaZone,
          };
        })
        .sort((a, b) => a.arrival_timestamp_ms - b.arrival_timestamp_ms);

      return {
        id: ev.id,
        title: ev.title,
        magnitude: ev.magnitude,
        depth_km: ev.depth_km,
        epicenter_ocean_depth_m: ev.epicenter_ocean_depth_m,
        source_basin,
        coords: ev.coords,
        origin_time_ms: ev.origin_time_ms,
        origin_display,
        detected_at_ms: ev.detected_at_ms,
        detected_at_display,
        predictions,
      };
    });
}

function normalizeJsonAlerts(rawAlerts: any[]): TsunamiAlert[] {
  return rawAlerts
    .filter((a) => {
      const mag = Number(a?.magnitude);
      const depthKm = Number(a?.depth_km);
      if (!Number.isFinite(mag) || !Number.isFinite(depthKm) || mag < 6.8 || depthKm > 40.0) {
        return false;
      }
      const oceanDepthM = a?.epicenter_ocean_depth_m ?? a?.ocean_depth_m;
      let offshoreOk =
        a?.is_offshore !== false && (oceanDepthM === undefined || Number(oceanDepthM) >= 100);
      const lat = Number(a?.coords?.lat ?? a?.lat);
      const lng = Number(a?.coords?.lng ?? a?.lon ?? a?.lng);
      if (offshoreOk && Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0)) {
        const verdict = evaluateTsunamiTrigger(mag, depthKm, lat, lng);
        offshoreOk = verdict.triggered && verdict.epicenter_ocean_depth_m >= 100;
      }
      return offshoreOk;
    })
    .map((a) => {
      const originTimeMs = Number(a.origin_time_ms || Date.now());
      const predictions: WavePredictionItem[] = (Array.isArray(a.predictions) ? a.predictions : [])
        .map((p: any, idx: number) => {
          const arrivalMs = Number(p.arrival_timestamp_ms || originTimeMs);
          const cityName = String(p.name || p.city || 'Coastal Station');
          const pLat = Number(p.lat || 0);
          const pLng = Number(p.lng || 0);
          return {
            id: String(p.id || `${a.id}-${idx}`),
            stationId: String(p.stationId || p.id || idx),
            alertId: String(a.id),
            alertTitle: String(a.title || 'Ocean Earthquake'),
            name: cityName,
            basin: (p.basin || 'Pacific') as OceanBasin,
            lat: pLat,
            lng: pLng,
            waypoints: Array.isArray(p.waypoints) ? p.waypoints : [],
            distance_km: Number(p.distance_km || 0),
            avg_depth_m: Number(p.avg_depth_m || 4000),
            effective_speed_kmh: Number(p.effective_speed_kmh || 700),
            travel_formatted: String(p.travel_formatted || p.eta_formatted || ''),
            detected_at_ms: Number(a.detected_at_ms || originTimeMs),
            detected_at_display: String(a.detected_at_display || ''),
            arrival_timestamp_ms: arrivalMs,
            arrival_display: String(p.arrival_display || formatIstUtcClockSeconds(arrivalMs)),
            ianaZone: String(
              p.ianaZone || p.iana_zone || resolveStationIanaZone(cityName, pLat, pLng)
            ),
          };
        })
        .sort(
          (x: WavePredictionItem, y: WavePredictionItem) =>
            x.arrival_timestamp_ms - y.arrival_timestamp_ms
        );

      return {
        id: String(a.id),
        title: String(a.title || 'Offshore Ocean Earthquake'),
        magnitude: Number(a.magnitude),
        depth_km: Number(a.depth_km),
        epicenter_ocean_depth_m: Number(a.epicenter_ocean_depth_m || 4000),
        source_basin: (a.source_basin || 'Pacific') as OceanBasin,
        coords: a.coords || { lat: 0, lng: 0 },
        origin_time_ms: originTimeMs,
        origin_display: String(a.origin_display || formatIstUtcClockSeconds(originTimeMs)),
        detected_at_ms: Number(a.detected_at_ms || originTimeMs),
        detected_at_display: String(a.detected_at_display || ''),
        predictions,
      };
    });
}

export function normalizeJsonWatchZones(
  rawZones: any[],
  generatedAtMs: number
): SubductionZoneWatch[] {
  return rawZones.map((z, idx) => {
    const etaMinutes = Number(z.eta_minutes ?? 0);
    const travelSeconds = Number(z.travel_seconds ?? Math.round(etaMinutes * 60));
    const targetMs = Number(z.target_timestamp_ms) || generatedAtMs + etaMinutes * 60000;
    const coastName = String(z.nearest_coast_name || z.nearest_city || 'Nearest Coast');
    const cLat = Number(z.center?.lat);
    const cLng = Number(z.center?.lng);
    const riskScore = Number(z.risk_score ?? z.pressure_score ?? 0);
    const watchLevel = deriveWatchLevel(riskScore, z.watch_level ?? z.level ?? z.status);
    return {
      id: String(z.id || `zone-${idx}`),
      name: String(z.name || 'Ocean Fault Zone'),
      basin: (z.basin || 'Pacific') as OceanBasin,
      center: z.center || { lat: 0, lng: 0 },
      watch_level: watchLevel,
      shallow_swarm_count: Number(z.shallow_swarm_count ?? z.quake_count ?? 0),
      max_shallow_mag: Number(z.max_shallow_mag ?? z.max_mag ?? 0),
      shallow_energy_score: Number(z.shallow_energy_score ?? 0),
      risk_score: riskScore,
      nearest_coast_name: coastName,
      nearest_coast_distance_km: Number(z.nearest_coast_distance_km ?? z.distance_km ?? 0),
      nearest_coast_eta: String(
        z.nearest_coast_eta || z.eta_formatted || formatCompactTravel(etaMinutes)
      ),
      eta_minutes: etaMinutes,
      travel_seconds: travelSeconds,
      target_timestamp_ms: targetMs,
      ianaZone: String(
        z.ianaZone || z.iana_zone || resolveStationIanaZone(coastName, cLat, cLng)
      ),
    };
  });
}

export function useThermyxData(options?: {
  enabled?: boolean;
  initialUseMock?: boolean;
}): ThermyxDataState {
  const enabled = options?.enabled !== false;
  const [useMock, setUseMock] = useState<boolean>(Boolean(options?.initialUseMock));
  const [simulateStale, setSimulateStale] = useState<boolean>(false);
  const [dataSourceLabel, setDataSourceLabel] = useState<string>('USGS / Live JSON');
  const [ledger, setLedger] = useState<TsunamiLedgerStore>(() => readLedgerStore());
  const [cumulativeQuakes, setCumulativeQuakes] = useState<CumulativeQualifiedQuake[]>(() =>
    readCumulativeQuakes()
  );
  const [jsonAlerts, setJsonAlerts] = useState<TsunamiAlert[] | null>(null);
  const [jsonRecentLog, setJsonRecentLog] = useState<any[] | null>(null);
  const [seismicAllQualifying, setSeismicAllQualifying] = useState<CumulativeQualifiedQuake[]>([]);
  const [watchZones, setWatchZones] = useState<SubductionZoneWatch[]>([]);
  const [generatedAtRaw, setGeneratedAtRaw] = useState<string | null>(null);
  const [generatedAtMsRaw, setGeneratedAtMsRaw] = useState<number | null>(null);
  const [minuteTickNowMs, setMinuteTickNowMs] = useState<number>(() => Date.now());
  const [modelValidation, setModelValidation] = useState<Record<string, unknown> | null>(null);
  const [archiveTickMs, setArchiveTickMs] = useState<number>(() => Date.now());
  const [pastWatchlist, setPastWatchlist] = useState<PastWatchlistEntry[]>(() =>
    readPastWatchlist()
  );

  const isFetchingRef = useRef<boolean>(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const startOfTodayMsRef = useRef<number>(new Date().setHours(0, 0, 0, 0));
  const previousActiveDisastersRef = useRef<Map<string, PastWatchlistEntry>>(new Map());

  const toggleUseMock = useCallback(() => {
    setUseMock((prev) => !prev);
  }, []);

  const toggleSimulateStale = useCallback(() => {
    setSimulateStale((prev) => !prev);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    setMinuteTickNowMs(Date.now());
    const id = setInterval(() => {
      setMinuteTickNowMs(Date.now());
    }, 60000);
    return () => clearInterval(id);
  }, [enabled, generatedAtRaw, simulateStale]);

  useEffect(() => {
    if (!enabled) return;
    const id = setInterval(() => {
      setArchiveTickMs(Date.now());
    }, 15000);
    return () => clearInterval(id);
  }, [enabled]);

  useEffect(() => {
    try {
      localStorage.removeItem('thermyx_tsunami_ledger_v3');
    } catch {
      // Ignore storage errors
    }
  }, []);

  const fetchLiveFeeds = useCallback(async () => {
    if (!enabled || useMock || isFetchingRef.current) return;
    isFetchingRef.current = true;
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const bust = Date.now();
    try {
      const env = (
        import.meta as ImportMeta & { env?: Record<string, string | undefined> }
      ).env;

      // Optional model_validation.json sync (VITE_QUAKE_DATA_URL or /data/model_validation.json)
      const envQuakeDataUrl = env?.VITE_QUAKE_DATA_URL?.trim();
      const validationCandidates = envQuakeDataUrl
        ? [envQuakeDataUrl, LOCAL_VALIDATION_JSON_URL]
        : [LOCAL_VALIDATION_JSON_URL];

      let loadedValidation: Record<string, unknown> | null = null;
      for (const candidateUrl of validationCandidates) {
        try {
          const sep = candidateUrl.includes('?') ? '&' : '?';
          const vRes = await fetch(`${candidateUrl}${sep}t=${bust}`, {
            cache: 'no-store',
            signal: controller.signal,
          });
          if (!vRes.ok) continue;
          const rawText = await vRes.text();
          if (!rawText || rawText.trimStart().startsWith('<')) continue;
          const parsed = JSON.parse(rawText);
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            loadedValidation = parsed as Record<string, unknown>;
            break;
          }
        } catch {
          // Ignore unavailable model_validation.json silently
        }
      }
      if (loadedValidation) {
        setModelValidation(loadedValidation);
      }

      // Optional /data/seismic_all.json sync -> extract full uncapped feed for both live + cumulative tables
      let seismicAllWatchZones: SubductionZoneWatch[] = [];
      let seismicAllQualifyingItems: CumulativeQualifiedQuake[] = [];
      try {
        const seismicAllRes = await fetch(`${LOCAL_SEISMIC_ALL_URL}?t=${bust}`, {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (seismicAllRes.ok) {
          const rawText = await seismicAllRes.text();
          if (rawText && !rawText.trimStart().startsWith('<')) {
            const parsed = JSON.parse(rawText);
            const rawItems = Array.isArray(parsed)
              ? parsed
              : Array.isArray(parsed?.features)
              ? parsed.features
              : Array.isArray(parsed?.events)
              ? parsed.events
              : Array.isArray(parsed?.earthquakes)
              ? parsed.earthquakes
              : [];

            seismicAllQualifyingItems = extractQualifyingFromRawItems(rawItems);
            setSeismicAllQualifying(seismicAllQualifyingItems);
            if (seismicAllQualifyingItems.length > 0) {
              setCumulativeQuakes((prev) =>
                mergeCumulativeQuakesAppendOnly(prev, seismicAllQualifyingItems)
              );
            }

            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
              const allZones = parsed.watch_zones || parsed.top_10_watch_zones;
              if (Array.isArray(allZones) && allZones.length > 0) {
                seismicAllWatchZones = normalizeJsonWatchZones(allZones, bust);
              } else if (Array.isArray(parsed.features) && parsed.features.length > 0) {
                seismicAllWatchZones = computeAllWatchZones(parsed, bust);
              }
            } else if (Array.isArray(parsed) && parsed.length > 0) {
              const pseudoFeatures = parsed
                .filter((ev: any) => ev && typeof ev === 'object')
                .map((ev: any) =>
                  ev.type === 'Feature'
                    ? ev
                    : {
                        type: 'Feature',
                        id: ev.id,
                        properties: {
                          mag: ev.magnitude ?? ev.mag,
                          time: ev.origin_time_ms ?? ev.time_ms ?? ev.time,
                          place: ev.title ?? ev.place,
                        },
                        geometry: {
                          type: 'Point',
                          coordinates: [
                            Number(ev.coords?.lng ?? ev.lon ?? ev.lng),
                            Number(ev.coords?.lat ?? ev.lat),
                            Number(ev.depth_km ?? 10),
                          ],
                        },
                      }
                );
              seismicAllWatchZones = computeAllWatchZones({ features: pseudoFeatures }, bust);
            }
          }
        }
      } catch {
        // Ignore unavailable seismic_all.json silently
      }

      // 1. Check Nisha's live watch.json (VITE_WATCH_DATA_URL or /data/watch.json) or /data/tsunami.json
      const envWatchUrl = env?.VITE_WATCH_DATA_URL?.trim();
      const primaryJsonCandidates = envWatchUrl
        ? [envWatchUrl, LOCAL_WATCH_JSON_URL, LOCAL_JSON_URL]
        : [LOCAL_WATCH_JSON_URL, LOCAL_JSON_URL];

      for (const candidateUrl of primaryJsonCandidates) {
        try {
          const sep = candidateUrl.includes('?') ? '&' : '?';
          const localRes = await fetch(`${candidateUrl}${sep}t=${bust}`, {
            cache: 'no-store',
            signal: controller.signal,
          });
          if (!localRes.ok) continue;
          const rawText = await localRes.text();
          if (!rawText || rawText.trimStart().startsWith('<')) continue;
          const data = JSON.parse(rawText);
          if (data && typeof data === 'object') {
            const parsedGenMs =
              Number(data.generated_at_ms) ||
              (data.generated_at ? Date.parse(data.generated_at) : 0) ||
              Date.now();
            const rawZones = data.watch_zones || data.top_10_watch_zones || [];
            const rawAlerts = Array.isArray(data.alerts) ? data.alerts : [];
            const rawRecent = Array.isArray(data.recent_seismic_log)
              ? data.recent_seismic_log
              : [];

            const fromPrimaryJson = extractQualifyingFromRawItems([...rawAlerts, ...rawRecent]);
            if (fromPrimaryJson.length > 0) {
              setCumulativeQuakes((prev) =>
                mergeCumulativeQuakesAppendOnly(prev, fromPrimaryJson)
              );
            }

            const normalizedPrimaryZones = normalizeJsonWatchZones(
              Array.isArray(rawZones) ? rawZones : [],
              parsedGenMs
            );
            const mergedZonesById = new Map<string, SubductionZoneWatch>();
            for (const z of normalizedPrimaryZones) {
              mergedZonesById.set(z.id, z);
            }
            for (const z of seismicAllWatchZones) {
              if (!mergedZonesById.has(z.id)) {
                mergedZonesById.set(z.id, {
                  ...z,
                  target_timestamp_ms: parsedGenMs + z.travel_seconds * 1000,
                });
              }
            }
            const allMergedZones = Array.from(mergedZonesById.values()).sort(
              (a, b) =>
                b.risk_score - a.risk_score ||
                b.shallow_energy_score - a.shallow_energy_score ||
                b.shallow_swarm_count - a.shallow_swarm_count
            );

            setJsonAlerts(normalizeJsonAlerts(rawAlerts));
            setJsonRecentLog(rawRecent);
            setWatchZones(allMergedZones);
            const isoGeneratedAt =
              typeof data.generated_at === 'string' && data.generated_at.trim()
                ? data.generated_at.trim()
                : new Date(parsedGenMs).toISOString();
            setGeneratedAtRaw(isoGeneratedAt);
            setGeneratedAtMsRaw(parsedGenMs);
            setDataSourceLabel(
              candidateUrl.includes('watch.json') ? 'Live watch.json' : 'Live tsunami.json'
            );
            return;
          }
        } catch {
          // Try next live JSON candidate
        }
      }

      // 2. Fallback to live USGS GeoJSON feeds when live JSON files are not hosted
      const [dayRes, weekRes] = await Promise.allSettled([
        fetch(`${USGS_DAY_45_URL}?t=${bust}`, { cache: 'no-store', signal: controller.signal }),
        fetch(`${USGS_WEEK_25_URL}?t=${bust}`, { cache: 'no-store', signal: controller.signal }),
      ]);

      const dayJson =
        dayRes.status === 'fulfilled' && dayRes.value.ok ? await dayRes.value.json() : null;
      const weekJson =
        weekRes.status === 'fulfilled' && weekRes.value.ok ? await weekRes.value.json() : null;

      const feedGenMs =
        Math.max(
          Number(dayJson?.metadata?.generated || 0),
          Number(weekJson?.metadata?.generated || 0)
        ) || Date.now();

      if (dayJson || weekJson) {
        setJsonAlerts(null);
        setJsonRecentLog(null);
        const qualified = parseQualifiedQuakes(dayJson, weekJson);
        setLedger((prev) => syncQualifiedLedger(prev, qualified));
        setGeneratedAtRaw(new Date(feedGenMs).toISOString());
        setGeneratedAtMsRaw(feedGenMs);
        setDataSourceLabel('Live USGS Feed');

        const dayFeatures = Array.isArray(dayJson?.features) ? dayJson.features : [];
        const todayCandidates = extractQualifyingFromRawItems(dayFeatures).filter(
          (item) => item.originTimeMs >= startOfTodayMsRef.current
        );
        if (todayCandidates.length > 0) {
          setCumulativeQuakes((prev) => mergeCumulativeQuakesAppendOnly(prev, todayCandidates));
        }
      }

      if (weekJson) {
        setWatchZones(computeAllWatchZones(weekJson, feedGenMs));
      }
    } catch {
      // Ignore transient network errors; next 30s poll retries
    } finally {
      isFetchingRef.current = false;
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
    }
  }, [enabled, useMock]);

  useEffect(() => {
    if (!enabled) return;

    if (useMock) {
      abortControllerRef.current?.abort();
      isFetchingRef.current = false;

      const nowMs = Date.now();
      const rawZones = Array.isArray(mockWatchFixture.watch_zones)
        ? mockWatchFixture.watch_zones
        : [];
      const rawAlerts = Array.isArray(mockWatchFixture.alerts) ? mockWatchFixture.alerts : [];
      const rawRecent = Array.isArray(mockWatchFixture.recent_seismic_log)
        ? mockWatchFixture.recent_seismic_log
        : [];

      const mockGenAt =
        typeof mockWatchFixture.generated_at === 'string' && mockWatchFixture.generated_at.trim()
          ? mockWatchFixture.generated_at.trim()
          : new Date(nowMs).toISOString();
      const parsedMockGenMs =
        Number(mockWatchFixture.generated_at_ms) ||
        Date.parse(mockGenAt) ||
        nowMs;

      const normalizedMockZones = normalizeJsonWatchZones(rawZones, parsedMockGenMs).sort(
        (a, b) =>
          b.risk_score - a.risk_score ||
          b.shallow_energy_score - a.shallow_energy_score ||
          b.shallow_swarm_count - a.shallow_swarm_count
      );

      setJsonAlerts(normalizeJsonAlerts(rawAlerts));
      setJsonRecentLog(rawRecent);
      setSeismicAllQualifying([]);
      setWatchZones(normalizedMockZones);
      setGeneratedAtRaw(mockGenAt);
      setGeneratedAtMsRaw(parsedMockGenMs);
      setDataSourceLabel('mockWatch.json');
      return;
    }

    setWatchZones([]);
    setGeneratedAtRaw(null);
    setGeneratedAtMsRaw(null);
    fetchLiveFeeds();
    const pollInterval = setInterval(fetchLiveFeeds, POLL_INTERVAL_MS);
    return () => {
      clearInterval(pollInterval);
      abortControllerRef.current?.abort();
      isFetchingRef.current = false;
    };
  }, [enabled, useMock, fetchLiveFeeds]);

  const qualifiedAlerts = useMemo(() => {
    const source = jsonAlerts !== null ? jsonAlerts : hydrateQualifiedAlerts(ledger);
    return source.filter(
      (a) =>
        a.magnitude >= 6.8 &&
        a.depth_km <= 40.0 &&
        (a.epicenter_ocean_depth_m === undefined || a.epicenter_ocean_depth_m >= 100)
    );
  }, [jsonAlerts, ledger]);

  const qualifyingEvents = useMemo<QualifyingQuakeRow[]>(() => {
    const byId = new Map<string, QualifyingQuakeRow>();

    for (const alert of qualifiedAlerts) {
      const earliest = alert.predictions[0] || null;
      byId.set(alert.id, {
        id: alert.id,
        originTimeMs: alert.origin_time_ms,
        timeDisplay: alert.origin_display || formatIstUtcClockSeconds(alert.origin_time_ms),
        magnitude: alert.magnitude,
        depthKm: alert.depth_km,
        title: alert.title,
        nearestCity: earliest ? earliest.name : alert.source_basin,
        nearestIanaZone: earliest
          ? earliest.ianaZone || resolveStationIanaZone(earliest.name, earliest.lat, earliest.lng)
          : 'UTC',
        nearestArrivalMs: earliest ? earliest.arrival_timestamp_ms : null,
      });
    }

    if (Array.isArray(jsonRecentLog)) {
      for (const raw of jsonRecentLog) {
        if (!raw || typeof raw !== 'object') continue;
        const mag = Number(raw.magnitude ?? raw.mag);
        const depthKm = Number(raw.depth_km);
        const oceanDepthM = raw.ocean_depth_m ?? raw.epicenter_ocean_depth_m;
        const lat = Number(raw.coords?.lat ?? raw.lat);
        const lng = Number(raw.coords?.lng ?? raw.lon ?? raw.lng);
        let offshoreOk =
          raw.is_offshore !== false &&
          (oceanDepthM === undefined || Number(oceanDepthM) >= 100);
        if (offshoreOk && Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0)) {
          const verdict = evaluateTsunamiTrigger(mag, depthKm, lat, lng);
          offshoreOk = verdict.triggered && verdict.epicenter_ocean_depth_m >= 100;
        }

        if (
          !Number.isFinite(mag) ||
          !Number.isFinite(depthKm) ||
          mag < 6.8 ||
          depthKm > 40.0 ||
          !offshoreOk
        ) {
          continue;
        }

        const id = String(raw.id || `${raw.title}-${raw.time_ms || raw.origin_time_ms}`);
        if (byId.has(id)) continue;

        const originTimeMs = Number(raw.origin_time_ms || raw.time_ms || Date.now());
        let nearestCity = String(raw.nearest_city || raw.nearest_coast_name || 'Coastal Zone');
        let nearestIanaZone = String(
          raw.nearest_iana_zone || raw.ianaZone || resolveStationIanaZone(nearestCity, lat, lng)
        );
        let nearestArrivalMs: number | null = raw.arrival_timestamp_ms
          ? Number(raw.arrival_timestamp_ms)
          : null;

        if (nearestArrivalMs === null && Number.isFinite(lat) && Number.isFinite(lng)) {
          const eta = computeNearestCoastalEta(lat, lng, originTimeMs);
          nearestCity = eta.nearestCity;
          nearestIanaZone = eta.nearestIanaZone;
          nearestArrivalMs = eta.nearestArrivalMs;
        }

        byId.set(id, {
          id,
          originTimeMs,
          timeDisplay: String(
            raw.time_display || raw.origin_display || formatIstUtcClockSeconds(originTimeMs)
          ),
          magnitude: mag,
          depthKm,
          title: String(raw.title || raw.place || 'Offshore Ocean Earthquake'),
          nearestCity,
          nearestIanaZone,
          nearestArrivalMs,
        });
      }
    }

    for (const item of seismicAllQualifying) {
      if (byId.has(item.id)) continue;
      byId.set(item.id, {
        id: item.id,
        originTimeMs: item.originTimeMs,
        timeDisplay: formatIstUtcClockSeconds(item.originTimeMs),
        magnitude: item.magnitude,
        depthKm: item.depthKm,
        title: item.title,
        nearestCity: item.nearestCity,
        nearestIanaZone: item.nearestIanaZone || resolveStationIanaZone(item.nearestCity),
        nearestArrivalMs: item.nearestArrivalMs,
      });
    }

    return Array.from(byId.values()).sort((a, b) => b.originTimeMs - a.originTimeMs);
  }, [qualifiedAlerts, jsonRecentLog, seismicAllQualifying]);

  // Automatically transfer finished/cleared tsunamis and natural disasters into Past Watchlist (LIVE mode only)
  useEffect(() => {
    if (!enabled || useMock) return;

    const nowMs = archiveTickMs;
    const completedBatch: PastWatchlistEntry[] = [];
    const nextActiveMap = new Map<string, PastWatchlistEntry>();

    for (const alert of qualifiedAlerts) {
      const arrivalTimes = alert.predictions
        .map((p) => p.arrival_timestamp_ms)
        .filter((ms) => Number.isFinite(ms));
      const firstArrivalMs = arrivalTimes.length > 0 ? Math.min(...arrivalTimes) : null;
      const finalArrivalMs = arrivalTimes.length > 0 ? Math.max(...arrivalTimes) : null;
      const earliestStop = alert.predictions[0] || null;
      const nearestCity = earliestStop ? earliestStop.name : alert.source_basin;
      const nearestIanaZone = earliestStop
        ? earliestStop.ianaZone ||
          resolveStationIanaZone(earliestStop.name, earliestStop.lat, earliestStop.lng)
        : 'UTC';

      const entry: PastWatchlistEntry = {
        id: alert.id,
        title: alert.title,
        magnitude: alert.magnitude,
        depthKm: alert.depth_km,
        sourceBasin: alert.source_basin,
        originTimeMs: alert.origin_time_ms,
        originDisplay: alert.origin_display || formatIstUtcClockSeconds(alert.origin_time_ms),
        nearestCity,
        nearestIanaZone,
        firstArrivalMs,
        finalArrivalMs,
        completedAtMs: nowMs,
        stopsCount: alert.predictions.length,
        statusLabel: 'ALL WAVES ARRIVED',
      };

      if (finalArrivalMs !== null && nowMs >= finalArrivalMs) {
        completedBatch.push(entry);
      } else {
        nextActiveMap.set(alert.id, entry);
      }
    }

    for (const ev of qualifyingEvents) {
      if (nextActiveMap.has(ev.id)) continue;
      const entry: PastWatchlistEntry = {
        id: ev.id,
        title: ev.title,
        magnitude: ev.magnitude,
        depthKm: ev.depthKm,
        sourceBasin: 'Offshore Zone',
        originTimeMs: ev.originTimeMs,
        originDisplay: formatIstUtcClockSeconds(ev.originTimeMs),
        nearestCity: ev.nearestCity,
        nearestIanaZone: ev.nearestIanaZone || resolveStationIanaZone(ev.nearestCity),
        firstArrivalMs: ev.nearestArrivalMs,
        finalArrivalMs: ev.nearestArrivalMs,
        completedAtMs: nowMs,
        stopsCount: ev.nearestArrivalMs !== null ? 1 : 0,
        statusLabel: 'ALL WAVES ARRIVED',
      };

      if (ev.nearestArrivalMs !== null && nowMs >= ev.nearestArrivalMs) {
        completedBatch.push(entry);
      } else {
        nextActiveMap.set(ev.id, entry);
      }
    }

    for (const ev of cumulativeQuakes) {
      if (nextActiveMap.has(ev.id)) continue;
      if (ev.nearestArrivalMs !== null && nowMs >= ev.nearestArrivalMs) {
        completedBatch.push({
          id: ev.id,
          title: ev.title,
          magnitude: ev.magnitude,
          depthKm: ev.depthKm,
          sourceBasin: 'Offshore Zone',
          originTimeMs: ev.originTimeMs,
          originDisplay: ev.dateTimeDisplay,
          nearestCity: ev.nearestCity,
          nearestIanaZone: ev.nearestIanaZone || resolveStationIanaZone(ev.nearestCity),
          firstArrivalMs: ev.nearestArrivalMs,
          finalArrivalMs: ev.nearestArrivalMs,
          completedAtMs: nowMs,
          stopsCount: 1,
          statusLabel: 'ALL WAVES ARRIVED',
        });
      }
    }

    for (const [prevId, prevEntry] of previousActiveDisastersRef.current.entries()) {
      if (!nextActiveMap.has(prevId)) {
        completedBatch.push({
          ...prevEntry,
          completedAtMs: nowMs,
          statusLabel: 'CLEARED',
        });
      }
    }

    previousActiveDisastersRef.current = nextActiveMap;

    if (completedBatch.length > 0) {
      setPastWatchlist((prev) => mergePastWatchlistAppendOnly(prev, completedBatch));
    }
  }, [enabled, useMock, qualifiedAlerts, qualifyingEvents, cumulativeQuakes, archiveTickMs]);

  const effectiveGeneratedAt = simulateStale
    ? new Date(minuteTickNowMs - (THREE_HOURS_MS + 5 * 60 * 1000)).toISOString()
    : generatedAtRaw;

  const effectiveGeneratedAtMs = effectiveGeneratedAt
    ? new Date(effectiveGeneratedAt).getTime()
    : generatedAtMsRaw;

  const isStale =
    effectiveGeneratedAt !== null &&
    Number.isFinite(effectiveGeneratedAtMs ?? NaN) &&
    minuteTickNowMs - new Date(effectiveGeneratedAt).getTime() > THREE_HOURS_MS;

  const updatedMinutesAgo =
    effectiveGeneratedAt !== null && Number.isFinite(effectiveGeneratedAtMs ?? NaN)
      ? Math.max(
          0,
          Math.floor((minuteTickNowMs - new Date(effectiveGeneratedAt).getTime()) / 60000)
        )
      : null;

  return {
    useMock,
    setUseMock,
    toggleUseMock,
    simulateStale,
    toggleSimulateStale,
    dataSourceLabel,
    qualifiedAlerts,
    qualifyingEvents,
    cumulativeQuakes,
    pastWatchlist,
    watchZones,
    generatedAt: effectiveGeneratedAt,
    generatedAtMs:
      effectiveGeneratedAtMs !== null && Number.isFinite(effectiveGeneratedAtMs)
        ? effectiveGeneratedAtMs
        : null,
    updatedMinutesAgo,
    isStale,
    modelValidation,
  };
}
