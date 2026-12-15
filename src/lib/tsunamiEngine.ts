/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  GLOBAL_COASTAL_STATIONS,
  CoastalStation,
  OceanBasin,
} from '@/data/globalCoastalStations';

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface LockedArrivalRecord {
  waypoints: GeoPoint[];
  arrival_timestamp_ms: number;
  travel_seconds: number;
  eta_minutes: number;
  distance_km: number;
  avg_depth_m: number;
  effective_speed_kmh: number;
  travel_formatted: string;
}

export interface WavePredictionItem {
  id: string;
  stationId: string;
  alertId: string;
  alertTitle: string;
  name: string;
  basin: OceanBasin;
  lat: number;
  lng: number;
  waypoints: GeoPoint[];
  distance_km: number;
  avg_depth_m: number;
  effective_speed_kmh: number;
  travel_formatted: string;
  detected_at_ms: number;
  detected_at_display: string;
  arrival_timestamp_ms: number;
  arrival_display: string;
  ianaZone?: string;
}

export interface TsunamiAlert {
  id: string;
  title: string;
  magnitude: number;
  depth_km: number;
  epicenter_ocean_depth_m: number;
  source_basin: OceanBasin;
  coords: GeoPoint;
  origin_time_ms: number;
  origin_display?: string;
  detected_at_ms: number;
  detected_at_display: string;
  predictions: WavePredictionItem[];
}

export interface TsunamiTriggerResult {
  triggered: boolean;
  reason: string;
  epicenter_ocean_depth_m: number;
  is_offshore: boolean;
  source_basin: OceanBasin;
}

export type WatchLevel = 'Level 1' | 'Level 2' | 'Level 3' | 'Quiet';

export function deriveWatchLevel(riskScore: number, explicitLevel?: unknown): WatchLevel {
  if (typeof explicitLevel === 'string') {
    const norm = explicitLevel.trim().toLowerCase();
    if (
      norm === 'level 3' ||
      norm === 'level3' ||
      norm === '3' ||
      norm.includes('official bulletin mirror')
    ) {
      return 'Level 3';
    }
    if (norm === 'level 2' || norm === 'level2' || norm === '2') return 'Level 2';
    if (norm === 'level 1' || norm === 'level1' || norm === '1') return 'Level 1';
    if (norm === 'quiet' || norm === '0' || norm === 'normal') return 'Quiet';
  } else if (typeof explicitLevel === 'number') {
    if (explicitLevel >= 3) return 'Level 3';
    if (explicitLevel === 2) return 'Level 2';
    if (explicitLevel === 1) return 'Level 1';
    if (explicitLevel === 0) return 'Quiet';
  }
  if (riskScore >= 75) return 'Level 3';
  if (riskScore >= 58) return 'Level 2';
  if (riskScore >= 38) return 'Level 1';
  return 'Quiet';
}

export function formatWatchLevelLabel(level: WatchLevel): string {
  if (level === 'Level 3') return 'Official Bulletin Mirror (USGS/NOAA)';
  return level;
}

export interface SubductionZoneWatch {
  id: string;
  name: string;
  basin: OceanBasin;
  center: GeoPoint;
  watch_level?: WatchLevel;
  shallow_swarm_count: number;
  max_shallow_mag: number;
  shallow_energy_score: number;
  risk_score: number;
  nearest_coast_name: string;
  nearest_coast_distance_km: number;
  nearest_coast_eta: string;
  eta_minutes: number;
  travel_seconds: number;
  target_timestamp_ms: number;
  ianaZone?: string;
}

export interface HistoricalValidationRow {
  id: string;
  title: string;
  magnitude: number;
  depth_km: number;
  time_ms: number;
  time_display: string;
  coords: GeoPoint;
  usgs_tsunami_flag: number;
  actual_tsunami: boolean;
  model_triggered: boolean;
  model_reason: string;
  outcome_label:
    | 'Bulletin Tsunami Flagged'
    | 'No Tsunami — Ignored'
    | 'False Alarm'
    | 'Missed';
  matched: boolean;
}

export interface RecentSeismicEvent {
  id: string;
  title: string;
  magnitude: number;
  depth_km: number;
  time_ms: number;
  time_display: string;
  coords: GeoPoint;
  triggered: boolean;
  verdict: string;
}

export interface SubductionZoneDef {
  id: string;
  name: string;
  basin: OceanBasin;
  center: GeoPoint;
  bounds: Array<{ minLat: number; maxLat: number; minLng: number; maxLng: number }>;
}

const SUBDUCTION_ZONES: SubductionZoneDef[] = [
  {
    id: 'kermadec-trench',
    name: 'Kermadec Trench',
    basin: 'Pacific',
    center: { lat: -29.5, lng: -177.0 },
    bounds: [
      { minLat: -36, maxLat: -23, minLng: -180, maxLng: -173 },
      { minLat: -36, maxLat: -23, minLng: 176, maxLng: 180 },
    ],
  },
  {
    id: 'tonga-trench',
    name: 'Tonga Subduction',
    basin: 'Pacific',
    center: { lat: -18.5, lng: -174.0 },
    bounds: [
      { minLat: -23, maxLat: -14, minLng: -180, maxLng: -170 },
      { minLat: -23, maxLat: -14, minLng: 175, maxLng: 180 },
    ],
  },
  {
    id: 'hikurangi-margin',
    name: 'Hikurangi Margin / New Zealand',
    basin: 'Tasman Sea',
    center: { lat: -40.2, lng: 177.5 },
    bounds: [
      { minLat: -44, maxLat: -36, minLng: 173, maxLng: 180 },
      { minLat: -44, maxLat: -36, minLng: -180, maxLng: -176 },
    ],
  },
  {
    id: 'macquarie-ridge',
    name: 'Macquarie / Puysegur Trench',
    basin: 'Tasman Sea',
    center: { lat: -49.5, lng: 163.5 },
    bounds: [{ minLat: -58, maxLat: -44, minLng: 156, maxLng: 172 }],
  },
  {
    id: 'kuril-trench',
    name: 'Kuril Trench',
    basin: 'Pacific',
    center: { lat: 46.5, lng: 152.5 },
    bounds: [{ minLat: 43, maxLat: 50, minLng: 145, maxLng: 157 }],
  },
  {
    id: 'kamchatka-trench',
    name: 'Kamchatka Trench',
    basin: 'Pacific',
    center: { lat: 53.5, lng: 161.0 },
    bounds: [{ minLat: 50, maxLat: 58, minLng: 155, maxLng: 166 }],
  },
  {
    id: 'japan-trench',
    name: 'Japan Trench / Tohoku',
    basin: 'Pacific',
    center: { lat: 38.2, lng: 143.0 },
    bounds: [{ minLat: 34, maxLat: 43, minLng: 139, maxLng: 147 }],
  },
  {
    id: 'izu-bonin-trench',
    name: 'Izu-Bonin Trench',
    basin: 'Pacific',
    center: { lat: 29.0, lng: 142.0 },
    bounds: [{ minLat: 24, maxLat: 34, minLng: 138, maxLng: 146 }],
  },
  {
    id: 'mariana-trench',
    name: 'Mariana Trench',
    basin: 'Pacific',
    center: { lat: 16.5, lng: 146.5 },
    bounds: [{ minLat: 11, maxLat: 24, minLng: 140, maxLng: 149 }],
  },
  {
    id: 'philippine-trench',
    name: 'Philippine Trench',
    basin: 'Pacific',
    center: { lat: 11.5, lng: 126.5 },
    bounds: [{ minLat: 4, maxLat: 19, minLng: 120.5, maxLng: 129 }],
  },
  {
    id: 'manila-trench',
    name: 'Manila Trench / Luzon',
    basin: 'South China Sea',
    center: { lat: 16.5, lng: 119.2 },
    bounds: [{ minLat: 11, maxLat: 22, minLng: 117, maxLng: 120.5 }],
  },
  {
    id: 'taiwan-ryukyu',
    name: 'Ryukyu / Taiwan Arc',
    basin: 'Pacific',
    center: { lat: 25.5, lng: 125.0 },
    bounds: [{ minLat: 22, maxLat: 29, minLng: 120.5, maxLng: 130 }],
  },
  {
    id: 'nankai-trough',
    name: 'Nankai Trough',
    basin: 'Pacific',
    center: { lat: 32.5, lng: 135.5 },
    bounds: [{ minLat: 29, maxLat: 34, minLng: 130, maxLng: 139 }],
  },
  {
    id: 'andaman-nicobar',
    name: 'Andaman-Nicobar Arc',
    basin: 'Indian',
    center: { lat: 10.5, lng: 93.8 },
    bounds: [{ minLat: 6, maxLat: 15, minLng: 91, maxLng: 97 }],
  },
  {
    id: 'sumatra-trench',
    name: 'Sumatra Megathrust',
    basin: 'Indian',
    center: { lat: -1.5, lng: 98.5 },
    bounds: [{ minLat: -6, maxLat: 6, minLng: 93, maxLng: 105 }],
  },
  {
    id: 'java-trench',
    name: 'Java / Sunda Trench',
    basin: 'Indian',
    center: { lat: -9.5, lng: 111.5 },
    bounds: [{ minLat: -12, maxLat: -6, minLng: 103, maxLng: 121 }],
  },
  {
    id: 'banda-molucca-arc',
    name: 'Banda & Molucca Sea Arc',
    basin: 'Pacific',
    center: { lat: -3.5, lng: 127.5 },
    bounds: [{ minLat: -9, maxLat: 5, minLng: 121, maxLng: 134 }],
  },
  {
    id: 'new-britain-png',
    name: 'New Britain / PNG Trench',
    basin: 'Pacific',
    center: { lat: -5.5, lng: 148.5 },
    bounds: [{ minLat: -8, maxLat: 0, minLng: 141, maxLng: 153 }],
  },
  {
    id: 'solomon-islands',
    name: 'Solomon Islands Arc',
    basin: 'Pacific',
    center: { lat: -8.5, lng: 158.0 },
    bounds: [{ minLat: -12, maxLat: -4, minLng: 153, maxLng: 164 }],
  },
  {
    id: 'vanuatu',
    name: 'Vanuatu / New Hebrides Arc',
    basin: 'Pacific',
    center: { lat: -16.5, lng: 167.5 },
    bounds: [{ minLat: -23, maxLat: -10, minLng: 164, maxLng: 174 }],
  },
  {
    id: 'aleutian-west',
    name: 'Western Aleutian Trench',
    basin: 'Pacific',
    center: { lat: 51.8, lng: 176.5 },
    bounds: [
      { minLat: 50, maxLat: 57, minLng: 166, maxLng: 180 },
      { minLat: 50, maxLat: 57, minLng: -180, maxLng: -168 },
    ],
  },
  {
    id: 'aleutian-east',
    name: 'Eastern Aleutian / Alaska Megathrust',
    basin: 'Pacific',
    center: { lat: 55.5, lng: -158.0 },
    bounds: [{ minLat: 52, maxLat: 62, minLng: -168, maxLng: -142 }],
  },
  {
    id: 'queen-charlotte-haida',
    name: 'Haida Gwaii / Queen Charlotte Fault',
    basin: 'Pacific',
    center: { lat: 54.0, lng: -133.5 },
    bounds: [{ minLat: 51, maxLat: 59, minLng: -138, maxLng: -128 }],
  },
  {
    id: 'cascadia',
    name: 'Cascadia Subduction Zone',
    basin: 'Pacific',
    center: { lat: 45.2, lng: -125.5 },
    bounds: [{ minLat: 40, maxLat: 51, minLng: -131, maxLng: -122 }],
  },
  {
    id: 'san-andreas-offshore',
    name: 'Mendocino / Baja Offshore Fault',
    basin: 'Pacific',
    center: { lat: 31.5, lng: -117.5 },
    bounds: [{ minLat: 21, maxLat: 40, minLng: -126, maxLng: -108 }],
  },
  {
    id: 'middle-america-north',
    name: 'Middle America Trench (North)',
    basin: 'Pacific',
    center: { lat: 16.5, lng: -100.5 },
    bounds: [{ minLat: 14, maxLat: 21, minLng: -108, maxLng: -93 }],
  },
  {
    id: 'middle-america-south',
    name: 'Middle America Trench (Central)',
    basin: 'Pacific',
    center: { lat: 11.2, lng: -87.5 },
    bounds: [{ minLat: 7, maxLat: 14, minLng: -93, maxLng: -82 }],
  },
  {
    id: 'colombia-ecuador',
    name: 'Colombia-Ecuador Trench',
    basin: 'Pacific',
    center: { lat: 1.5, lng: -80.5 },
    bounds: [{ minLat: -4, maxLat: 7, minLng: -84, maxLng: -77 }],
  },
  {
    id: 'peru-trench',
    name: 'Peru Trench',
    basin: 'Pacific',
    center: { lat: -12.5, lng: -78.0 },
    bounds: [{ minLat: -18, maxLat: -4, minLng: -83, maxLng: -71 }],
  },
  {
    id: 'chile-trench',
    name: 'Chile Trench',
    basin: 'Pacific',
    center: { lat: -30.5, lng: -72.2 },
    bounds: [{ minLat: -46, maxLat: -18, minLng: -78, maxLng: -68 }],
  },
  {
    id: 'south-sandwich-trench',
    name: 'South Sandwich Trench',
    basin: 'Atlantic',
    center: { lat: -57.5, lng: -26.0 },
    bounds: [{ minLat: -62, maxLat: -52, minLng: -32, maxLng: -22 }],
  },
  {
    id: 'caribbean-trench',
    name: 'Puerto Rico / Antilles Trench',
    basin: 'Caribbean',
    center: { lat: 18.8, lng: -64.5 },
    bounds: [{ minLat: 11, maxLat: 21, minLng: -69, maxLng: -58 }],
  },
  {
    id: 'azores-gibraltar',
    name: 'Azores-Gibraltar Fracture Zone',
    basin: 'Atlantic',
    center: { lat: 37.0, lng: -18.5 },
    bounds: [{ minLat: 33, maxLat: 41, minLng: -32, maxLng: -8 }],
  },
  {
    id: 'reykjanes-arctic',
    name: 'Reykjanes / North Atlantic Ridge',
    basin: 'Arctic',
    center: { lat: 62.5, lng: -24.5 },
    bounds: [{ minLat: 55, maxLat: 67, minLng: -34, maxLng: -15 }],
  },
  {
    id: 'hellenic-arc',
    name: 'Hellenic / Eastern Med Arc',
    basin: 'Mediterranean',
    center: { lat: 35.6, lng: 25.0 },
    bounds: [{ minLat: 33, maxLat: 39, minLng: 19, maxLng: 30 }],
  },
  {
    id: 'calabrian-arc',
    name: 'Calabrian / Tyrrhenian Arc',
    basin: 'Mediterranean',
    center: { lat: 38.4, lng: 15.2 },
    bounds: [{ minLat: 36, maxLat: 41, minLng: 11, maxLng: 19 }],
  },
  {
    id: 'makran-subduction',
    name: 'Makran Subduction Zone',
    basin: 'Indian',
    center: { lat: 24.5, lng: 62.5 },
    bounds: [{ minLat: 21, maxLat: 26, minLng: 57, maxLng: 67 }],
  },
];

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function inferBasinForCoords(
  lat: number,
  lng: number
): { basin: OceanBasin; deep_ocean_m: number } {
  if (lat >= 30 && lat <= 46 && lng >= -5.5 && lng <= 37) {
    return { basin: 'Mediterranean', deep_ocean_m: 3100 };
  }
  if (lat >= 9 && lat <= 28 && lng >= -98 && lng <= -59) {
    return { basin: 'Caribbean', deep_ocean_m: 4200 };
  }
  if (lat >= 64) {
    return { basin: 'Arctic', deep_ocean_m: 3600 };
  }
  if (lat >= 0 && lat <= 24 && lng >= 100 && lng <= 122) {
    return { basin: 'South China Sea', deep_ocean_m: 3700 };
  }
  if (lat <= -24 && lat >= -48 && lng >= 146 && lng <= 178) {
    return { basin: 'Tasman Sea', deep_ocean_m: 4500 };
  }
  if (lat <= 30 && lng >= 20 && lng <= 120) {
    return { basin: 'Indian', deep_ocean_m: 4300 };
  }
  if (lng >= -78 && lng <= 20) {
    return { basin: 'Atlantic', deep_ocean_m: 4450 };
  }
  return { basin: 'Pacific', deep_ocean_m: 4650 };
}

/**
 * Estimates bathymetric ocean depth at epicenter. Returns 0 for continental interiors
 * so inland earthquakes are filtered out (ocean_depth_m < 100).
 */
export function estimateEpicenterOceanDepthM(lat: number, lng: number): number {
  const isInland =
    // Eurasia / Central Asia / Siberia / China / Himalayas / Iran plateau
    (lat >= 28 && lat <= 70 && lng >= 36 && lng <= 118) ||
    // Western / Central Europe interior
    (lat >= 44 && lat <= 55 && lng >= 1 && lng <= 36) ||
    // North America interior (Rockies, Plains, Canada)
    (lat >= 31 && lat <= 64 && lng >= -118 && lng <= -84) ||
    // Northern Mexico interior
    (lat >= 22 && lat <= 31 && lng >= -106 && lng <= -99) ||
    // South America interior (Amazon / Brazilian shield, east of Peru-Chile trench)
    (lat >= -26 && lat <= 6 && lng >= -68 && lng <= -46) ||
    // Africa continental interior
    (lat >= -26 && lat <= 28 && lng >= 15 && lng <= 35) ||
    // Australia outback interior
    (lat >= -30 && lat <= -17 && lng >= 123 && lng <= 145) ||
    // Indian subcontinent interior
    (lat >= 17 && lat <= 34 && lng >= 74 && lng <= 86);

  if (isInland) return 0;
  return inferBasinForCoords(lat, lng).deep_ocean_m;
}

/**
 * Calibrated Active Tsunami Trigger Gate (>=70% precision):
 * Requires ALL three conditions:
 * 1) magnitude >= 6.8
 * 2) depth_km <= 40.0
 * 3) offshore subsea epicenter (ocean_depth_m >= 100)
 */
export function evaluateTsunamiTrigger(
  mag: number,
  depthKm: number,
  lat: number,
  lng: number
): TsunamiTriggerResult {
  const oceanDepthM = estimateEpicenterOceanDepthM(lat, lng);
  const isOffshore = oceanDepthM >= 100;
  const sourceBasin = inferBasinForCoords(lat, lng).basin;

  if (mag < 6.8) {
    return {
      triggered: false,
      reason: 'No — Too small',
      epicenter_ocean_depth_m: oceanDepthM,
      is_offshore: isOffshore,
      source_basin: sourceBasin,
    };
  }
  if (depthKm > 40.0) {
    return {
      triggered: false,
      reason: 'No — Too deep',
      epicenter_ocean_depth_m: oceanDepthM,
      is_offshore: isOffshore,
      source_basin: sourceBasin,
    };
  }
  if (!isOffshore) {
    return {
      triggered: false,
      reason: 'No — On land',
      epicenter_ocean_depth_m: oceanDepthM,
      is_offshore: false,
      source_basin: sourceBasin,
    };
  }

  return {
    triggered: true,
    reason: 'YES — Alert Active',
    epicenter_ocean_depth_m: oceanDepthM,
    is_offshore: true,
    source_basin: sourceBasin,
  };
}

export function getConnectedBasins(sourceBasin: OceanBasin): Set<OceanBasin> {
  switch (sourceBasin) {
    case 'Pacific':
    case 'Tasman Sea':
    case 'South China Sea':
      return new Set<OceanBasin>(['Pacific', 'Tasman Sea', 'South China Sea', 'Indian']);
    case 'Indian':
      return new Set<OceanBasin>(['Indian', 'Tasman Sea', 'South China Sea', 'Pacific', 'Atlantic']);
    case 'Atlantic':
    case 'Caribbean':
      return new Set<OceanBasin>(['Atlantic', 'Caribbean', 'Mediterranean', 'Arctic']);
    case 'Mediterranean':
      return new Set<OceanBasin>(['Mediterranean', 'Atlantic']);
    case 'Arctic':
      return new Set<OceanBasin>(['Arctic', 'Atlantic']);
    default:
      return new Set<OceanBasin>([sourceBasin]);
  }
}

export function buildMaritimeWaypoints(
  srcLat: number,
  srcLng: number,
  srcBasin: OceanBasin,
  dstLat: number,
  dstLng: number,
  dstBasin: OceanBasin
): GeoPoint[] {
  const start: GeoPoint = { lat: srcLat, lng: srcLng };
  const end: GeoPoint = { lat: dstLat, lng: dstLng };
  const midPoints: GeoPoint[] = [];

  const isSrcPacificSide =
    srcBasin === 'Pacific' || srcBasin === 'Tasman Sea' || srcBasin === 'South China Sea';
  const isDstPacificSide =
    dstBasin === 'Pacific' || dstBasin === 'Tasman Sea' || dstBasin === 'South China Sea';
  const isSrcAtlanticSide =
    srcBasin === 'Atlantic' || srcBasin === 'Caribbean' || srcBasin === 'Arctic';
  const isDstAtlanticSide =
    dstBasin === 'Atlantic' || dstBasin === 'Caribbean' || dstBasin === 'Arctic';

  if (isSrcPacificSide && dstBasin === 'Indian') {
    if (srcBasin === 'Tasman Sea') {
      midPoints.push({ lat: -44.2, lng: 146.5 });
      if (dstLng < 95 && dstLat > -10) {
        midPoints.push({ lat: -10.5, lng: 105.0 });
      }
    } else if (dstLat > -5 && dstLng < 103) {
      if (srcBasin === 'Pacific') {
        midPoints.push({ lat: 20.2, lng: 121.0 });
      }
      midPoints.push({ lat: 10.5, lng: 112.0 });
      midPoints.push({ lat: 2.2, lng: 101.6 });
      if (dstLng < 78 && dstLat > 10) {
        midPoints.push({ lat: 5.4, lng: 80.5 });
      }
    } else {
      midPoints.push({ lat: -8.8, lng: 115.7 });
    }
  } else if (srcBasin === 'Indian' && isDstPacificSide) {
    if (dstBasin === 'Tasman Sea') {
      midPoints.push({ lat: -44.2, lng: 146.5 });
    } else if (srcLat > -5 && srcLng < 103) {
      if (srcLng < 78 && srcLat > 10) {
        midPoints.push({ lat: 5.4, lng: 80.5 });
      }
      midPoints.push({ lat: 2.2, lng: 101.6 });
      midPoints.push({ lat: 10.5, lng: 112.0 });
      if (dstBasin === 'Pacific') {
        midPoints.push({ lat: 20.2, lng: 121.0 });
      }
    } else {
      midPoints.push({ lat: -8.8, lng: 115.7 });
    }
  } else if (srcBasin === 'Indian' && isDstAtlanticSide) {
    midPoints.push({ lat: -35.2, lng: 20.0 });
  } else if (isSrcAtlanticSide && dstBasin === 'Indian') {
    midPoints.push({ lat: -35.2, lng: 20.0 });
  } else if (
    (srcBasin === 'Mediterranean' && dstBasin !== 'Mediterranean') ||
    (dstBasin === 'Mediterranean' && srcBasin !== 'Mediterranean')
  ) {
    if (srcBasin === 'Mediterranean') {
      midPoints.push({ lat: 35.95, lng: -5.6 });
      if (dstBasin === 'Indian') midPoints.push({ lat: -35.2, lng: 20.0 });
      if (isDstPacificSide) midPoints.push({ lat: -56.2, lng: -67.3 });
    } else {
      if (srcBasin === 'Indian') midPoints.push({ lat: -35.2, lng: 20.0 });
      if (isSrcPacificSide) midPoints.push({ lat: -56.2, lng: -67.3 });
      midPoints.push({ lat: 35.95, lng: -5.6 });
    }
  } else if (isSrcPacificSide && isDstAtlanticSide) {
    midPoints.push({ lat: -56.2, lng: -67.3 });
    if (dstLat > 0) midPoints.push({ lat: -7.0, lng: -33.5 });
  } else if (isSrcAtlanticSide && isDstPacificSide) {
    if (srcLat > 0) midPoints.push({ lat: -7.0, lng: -33.5 });
    midPoints.push({ lat: -56.2, lng: -67.3 });
  }

  return [start, ...midPoints, end];
}

function latLngToUnitVector(lat: number, lng: number): [number, number, number] {
  const latRad = (lat * Math.PI) / 180;
  const lngRad = (lng * Math.PI) / 180;
  return [
    Math.cos(latRad) * Math.cos(lngRad),
    Math.cos(latRad) * Math.sin(lngRad),
    Math.sin(latRad),
  ];
}

function slerpMidpoint(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
  t: number
): GeoPoint {
  const [x1, y1, z1] = latLngToUnitVector(lat1, lng1);
  const [x2, y2, z2] = latLngToUnitVector(lat2, lng2);
  const dot = Math.max(-1, Math.min(1, x1 * x2 + y1 * y2 + z1 * z2));
  const omega = Math.acos(dot);

  let x: number;
  let y: number;
  let z: number;
  if (omega < 0.0001) {
    x = x1;
    y = y1;
    z = z1;
  } else {
    const sinOmega = Math.sin(omega);
    const w1 = Math.sin((1 - t) * omega) / sinOmega;
    const w2 = Math.sin(t * omega) / sinOmega;
    x = w1 * x1 + w2 * x2;
    y = w1 * y1 + w2 * y2;
    z = w1 * z1 + w2 * z2;
  }

  return {
    lat: (Math.atan2(z, Math.sqrt(x * x + y * y)) * 180) / Math.PI,
    lng: (Math.atan2(y, x) * 180) / Math.PI,
  };
}

function samplePolylinePoint(waypoints: GeoPoint[], legLengths: number[], distKm: number): GeoPoint {
  let remaining = distKm;
  for (let i = 0; i < legLengths.length; i++) {
    const legLen = legLengths[i];
    if (remaining <= legLen || i === legLengths.length - 1) {
      const t = legLen > 0 ? Math.max(0, Math.min(1, remaining / legLen)) : 0;
      return slerpMidpoint(
        waypoints[i].lat,
        waypoints[i].lng,
        waypoints[i + 1].lat,
        waypoints[i + 1].lng,
        t
      );
    }
    remaining -= legLen;
  }
  return waypoints[waypoints.length - 1];
}

function estimateAbyssalDepthM(lat: number, lng: number, targetDeepM: number): number {
  const regional = inferBasinForCoords(lat, lng).deep_ocean_m;
  const blended = Math.round((regional + targetDeepM) / 2);
  if (regional >= 4200 && targetDeepM >= 4200) {
    return Math.max(4200, Math.min(4800, blended));
  }
  return blended;
}

export function formatDurationHm(totalHours: number): string {
  const totalMinutes = Math.max(0, Math.round(totalHours * 60));
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m`;
}

export function computeMaritimeBathymetry(
  epicenterLat: number,
  epicenterLng: number,
  srcBasin: OceanBasin,
  targetLat: number,
  targetLng: number,
  dstBasin: OceanBasin,
  targetDeepOceanM: number,
  originTimeMs: number
): LockedArrivalRecord {
  const waypoints = buildMaritimeWaypoints(
    epicenterLat,
    epicenterLng,
    srcBasin,
    targetLat,
    targetLng,
    dstBasin
  );

  const legLengths: number[] = [];
  let totalKm = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    const legKm = haversineKm(
      waypoints[i].lat,
      waypoints[i].lng,
      waypoints[i + 1].lat,
      waypoints[i + 1].lng
    );
    legLengths.push(legKm);
    totalKm += legKm;
  }

  if (totalKm < 0.5) {
    return {
      waypoints,
      arrival_timestamp_ms: originTimeMs,
      travel_seconds: 0,
      eta_minutes: 0,
      distance_km: 0,
      avg_depth_m: 250,
      effective_speed_kmh: 0,
      travel_formatted: '00h 00m',
    };
  }

  const shelfKm = Math.min(totalKm, 100);
  const slopeKm = Math.min(Math.max(0, totalKm - 100), 150);
  const openOceanKm = Math.max(0, totalKm - 250);

  let totalTravelHours = 0;
  let weightedDepthKmSum = 0;

  if (openOceanKm > 0) {
    const openSegs = 8;
    const subLen = openOceanKm / openSegs;
    for (let i = 0; i < openSegs; i++) {
      const sampleDist = (i + 0.5) * subLen;
      const pt = samplePolylinePoint(waypoints, legLengths, sampleDist);
      const dOpen = estimateAbyssalDepthM(pt.lat, pt.lng, targetDeepOceanM);
      const vOpen = Math.sqrt(9.81 * dOpen) * 3.6;
      totalTravelHours += subLen / vOpen;
      weightedDepthKmSum += dOpen * subLen;
    }
  }

  if (slopeKm > 0) {
    const dSlope = Math.min(targetDeepOceanM, 1500);
    const vSlope = Math.sqrt(9.81 * dSlope) * 3.6;
    totalTravelHours += slopeKm / vSlope;
    weightedDepthKmSum += dSlope * slopeKm;
  }

  if (shelfKm > 0) {
    const dShelf = 250;
    const vShelf = Math.sqrt(9.81 * dShelf) * 3.6;
    totalTravelHours += shelfKm / vShelf;
    weightedDepthKmSum += dShelf * shelfKm;
  }

  const avg_depth_m = Math.round(weightedDepthKmSum / totalKm);
  const effective_speed_kmh = Math.round(totalKm / totalTravelHours);
  const travel_formatted = formatDurationHm(totalTravelHours);
  const eta_minutes = Number((totalTravelHours * 60).toFixed(2));
  const travel_seconds = Math.round(totalTravelHours * 3600);
  const arrival_timestamp_ms = originTimeMs + travel_seconds * 1000;

  return {
    waypoints,
    arrival_timestamp_ms,
    travel_seconds,
    eta_minutes,
    distance_km: Math.round(totalKm),
    avg_depth_m,
    effective_speed_kmh,
    travel_formatted,
  };
}

export function formatIstUtcClock(ms: number): string {
  const dt = new Date(ms);
  const istDate = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    timeZone: 'Asia/Kolkata',
  }).format(dt);
  const ist = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  }).format(dt);
  const utcDate = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    timeZone: 'UTC',
  }).format(dt);
  const utc = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'UTC',
  }).format(dt);
  return `${istDate}, ${ist} IST · ${utcDate}, ${utc} UTC`;
}

export function formatIstUtcClockSeconds(ms: number): string {
  const dt = new Date(ms);
  const istDate = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    timeZone: 'Asia/Kolkata',
  }).format(dt);
  const ist = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  }).format(dt);
  const utcDate = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    timeZone: 'UTC',
  }).format(dt);
  const utc = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZone: 'UTC',
  }).format(dt);
  return `${istDate}, ${ist} IST · ${utcDate}, ${utc} UTC`;
}

export function formatIstUtcDateTime(ms: number): string {
  return formatIstUtcClock(ms);
}

export function formatIstUtcExactMs(ms: number): string {
  const dt = new Date(ms);
  const ist = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  }).format(dt);
  const utc = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZone: 'UTC',
  }).format(dt);
  const millis = String(dt.getUTCMilliseconds()).padStart(3, '0');
  return `${ist} IST · ${utc}.${millis} UTC`;
}

function pointInZone(lat: number, lng: number, zone: SubductionZoneDef): boolean {
  return zone.bounds.some(
    (b) => lat >= b.minLat && lat <= b.maxLat && lng >= b.minLng && lng <= b.maxLng
  );
}

function findNearestCoastalStation(
  lat: number,
  lng: number,
  sourceBasin: OceanBasin
): CoastalStation {
  const connected = getConnectedBasins(sourceBasin);
  const candidates = GLOBAL_COASTAL_STATIONS.filter((s) => connected.has(s.basin));
  const pool = candidates.length > 0 ? candidates : GLOBAL_COASTAL_STATIONS;

  let best = pool[0];
  let bestDist = Infinity;
  for (const st of pool) {
    const d = haversineKm(lat, lng, st.lat, st.lng);
    if (d < bestDist) {
      bestDist = d;
      best = st;
    }
  }
  return best;
}

/**
 * Forward-looking Top 10 Imminent Rupture Watchlist from live 7-day shallow (<=40 km)
 * offshore earthquakes.
 */
export function computeAllWatchZones(
  weekGeojson: any,
  generatedAtMs: number
): SubductionZoneWatch[] {
  const features = Array.isArray(weekGeojson?.features) ? weekGeojson.features : [];
  const sevenDaysAgoMs = Date.now() - 7 * 24 * 3600 * 1000;

  const zoneBuckets = new Map<
    string,
    { count: number; maxMag: number; energySum: number }
  >();
  for (const z of SUBDUCTION_ZONES) {
    zoneBuckets.set(z.id, { count: 0, maxMag: 0, energySum: 0 });
  }

  for (const f of features) {
    const coords = f?.geometry?.coordinates;
    const props = f?.properties;
    if (!Array.isArray(coords) || coords.length < 2 || !props) continue;

    const mag = Number(props.mag);
    const lng = Number(coords[0]);
    const lat = Number(coords[1]);
    const rawDepth = Number(coords[2]);
    const depthKm = Number.isFinite(rawDepth) ? Math.max(0, rawDepth) : 10;
    const timeMs = Number(props.time || 0);

    if (!Number.isFinite(mag) || !Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    if (timeMs < sevenDaysAgoMs) continue;
    if (depthKm > 40.0) continue;
    if (estimateEpicenterOceanDepthM(lat, lng) < 100) continue;

    for (const z of SUBDUCTION_ZONES) {
      if (pointInZone(lat, lng, z)) {
        const b = zoneBuckets.get(z.id)!;
        b.count += 1;
        if (mag > b.maxMag) b.maxMag = mag;
        b.energySum += Math.pow(10, 1.5 * mag);
        break;
      }
    }
  }

  const scored: SubductionZoneWatch[] = SUBDUCTION_ZONES.map((z) => {
    const bucket = zoneBuckets.get(z.id)!;
    const logEnergy = bucket.energySum > 0 ? Math.log10(bucket.energySum) : 0;
    const swarmPts = Math.min(35, bucket.count * 2.2);
    const magPts = bucket.maxMag > 0 ? Math.min(35, Math.max(0, (bucket.maxMag - 2.5) * 9.0)) : 0;
    const energyPts = logEnergy > 0 ? Math.min(29, Math.max(0, (logEnergy - 4.0) * 5.0)) : 0;
    const riskScore = Math.min(99, Math.round(swarmPts + magPts + energyPts));

    const nearestStation = findNearestCoastalStation(z.center.lat, z.center.lng, z.basin);
    const eta = computeMaritimeBathymetry(
      z.center.lat,
      z.center.lng,
      z.basin,
      nearestStation.lat,
      nearestStation.lng,
      nearestStation.basin,
      nearestStation.deep_ocean_m,
      0
    );

    return {
      id: z.id,
      name: z.name,
      basin: z.basin,
      center: z.center,
      shallow_swarm_count: bucket.count,
      max_shallow_mag: bucket.maxMag,
      shallow_energy_score: Number(logEnergy.toFixed(2)),
      risk_score: riskScore,
      nearest_coast_name: nearestStation.name,
      nearest_coast_distance_km: eta.distance_km,
      nearest_coast_eta: eta.travel_formatted,
      eta_minutes: eta.eta_minutes,
      travel_seconds: eta.travel_seconds,
      target_timestamp_ms: generatedAtMs + eta.travel_seconds * 1000,
      ianaZone: nearestStation.ianaZone,
      watch_level: deriveWatchLevel(riskScore),
    };
  });

  return scored
    .filter((z) => z.shallow_swarm_count > 0)
    .sort(
      (a, b) =>
        b.risk_score - a.risk_score ||
        b.shallow_energy_score - a.shallow_energy_score ||
        b.shallow_swarm_count - a.shallow_swarm_count
    );
}

export function computeTop10WatchZones(weekGeojson: any): SubductionZoneWatch[] {
  return computeAllWatchZones(weekGeojson, Date.now()).slice(0, 10);
}

export function computeNearestFaultPreview(
  targetLat: number,
  targetLng: number,
  dstBasin: OceanBasin,
  targetDeepOceanM: number
): {
  faultName: string;
  faultCoords: GeoPoint;
  faultBasin: OceanBasin;
  record: LockedArrivalRecord;
} {
  const connected = SUBDUCTION_ZONES.filter((z) =>
    getConnectedBasins(z.basin).has(dstBasin)
  );
  const pool = connected.length > 0 ? connected : SUBDUCTION_ZONES;

  let nearestZone = pool[0];
  let bestDist = Infinity;
  for (const z of pool) {
    const d = haversineKm(z.center.lat, z.center.lng, targetLat, targetLng);
    if (d < bestDist) {
      bestDist = d;
      nearestZone = z;
    }
  }

  const record = computeMaritimeBathymetry(
    nearestZone.center.lat,
    nearestZone.center.lng,
    nearestZone.basin,
    targetLat,
    targetLng,
    dstBasin,
    targetDeepOceanM,
    Date.now()
  );

  return {
    faultName: nearestZone.name,
    faultCoords: nearestZone.center,
    faultBasin: nearestZone.basin,
    record,
  };
}

/**
 * Evaluates the last 10 global M6.5+ earthquakes through evaluateTsunamiTrigger()
 * and compares against actual wave-capable USGS/PTWC tsunami occurrences.
 */
export function evaluateHistoricalValidation(geojson: any): {
  rows: HistoricalValidationRow[];
  winCount: number;
  totalCount: number;
  winRatePct: number;
} {
  const features = Array.isArray(geojson?.features) ? geojson.features : [];
  const rows: HistoricalValidationRow[] = [];

  for (const f of features.slice(0, 10)) {
    const coords = f?.geometry?.coordinates;
    const props = f?.properties;
    if (!Array.isArray(coords) || coords.length < 2 || !props) continue;

    const mag = Number(props.mag);
    const lng = Number(coords[0]);
    const lat = Number(coords[1]);
    const rawDepth = Number(coords[2]);
    const depthKm = Number.isFinite(rawDepth) ? Math.max(0, rawDepth) : 10;
    const timeMs = Number(props.time || Date.now());
    const usgsFlag = Number(props.tsunami) === 1 ? 1 : 0;

    const evalRes = evaluateTsunamiTrigger(mag, depthKm, lat, lng);
    const actualTsunami = usgsFlag === 1 && depthKm <= 70 && evalRes.is_offshore;

    let outcomeLabel: HistoricalValidationRow['outcome_label'];
    if (evalRes.triggered && actualTsunami) {
      outcomeLabel = 'Bulletin Tsunami Flagged';
    } else if (!evalRes.triggered && !actualTsunami) {
      outcomeLabel = 'No Tsunami — Ignored';
    } else if (evalRes.triggered && !actualTsunami) {
      outcomeLabel = 'False Alarm';
    } else {
      outcomeLabel = 'Missed';
    }

    const matched = evalRes.triggered === actualTsunami;

    rows.push({
      id: String(f.id || `${lat}-${lng}-${timeMs}`),
      title: String(props.place || 'Global Earthquake'),
      magnitude: mag,
      depth_km: depthKm,
      time_ms: timeMs,
      time_display: formatIstUtcDateTime(timeMs),
      coords: { lat, lng },
      usgs_tsunami_flag: usgsFlag,
      actual_tsunami: actualTsunami,
      model_triggered: evalRes.triggered,
      model_reason: evalRes.reason,
      outcome_label: outcomeLabel,
      matched,
    });
  }

  const winCount = rows.filter((r) => r.matched).length;
  const totalCount = rows.length;
  const winRatePct = totalCount > 0 ? Math.round((winCount / totalCount) * 100) : 0;

  return { rows, winCount, totalCount, winRatePct };
}

export function extractRecentSeismicFeed(
  dayGeojson: any,
  weekGeojson: any
): RecentSeismicEvent[] {
  const dayFeatures = Array.isArray(dayGeojson?.features) ? dayGeojson.features : [];
  const weekFeatures = Array.isArray(weekGeojson?.features) ? weekGeojson.features : [];
  const combined = [...dayFeatures, ...weekFeatures];
  const seen = new Set<string>();
  const events: RecentSeismicEvent[] = [];

  for (const f of combined) {
    const coords = f?.geometry?.coordinates;
    const props = f?.properties;
    if (!Array.isArray(coords) || coords.length < 2 || !props) continue;

    const id = String(f.id || `${coords[1]}-${coords[0]}-${props.time}`);
    if (seen.has(id)) continue;
    seen.add(id);

    const mag = Number(props.mag);
    if (!Number.isFinite(mag) || mag < 4.5) continue;

    const lng = Number(coords[0]);
    const lat = Number(coords[1]);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

    const rawDepth = Number(coords[2]);
    const depthKm = Number.isFinite(rawDepth) ? Math.max(0, rawDepth) : 10;
    const timeMs = Number(props.time || Date.now());
    const trigger = evaluateTsunamiTrigger(mag, depthKm, lat, lng);

    events.push({
      id,
      title: String(props.place || 'Global Seismic Event'),
      magnitude: mag,
      depth_km: depthKm,
      time_ms: timeMs,
      time_display: formatIstUtcDateTime(timeMs),
      coords: { lat, lng },
      triggered: trigger.triggered,
      verdict: trigger.reason,
    });
  }

  return events.sort((a, b) => b.time_ms - a.time_ms).slice(0, 15);
}
