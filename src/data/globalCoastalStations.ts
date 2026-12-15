/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type OceanBasin =
  | 'Pacific'
  | 'Indian'
  | 'Atlantic'
  | 'South China Sea'
  | 'Tasman Sea'
  | 'Caribbean'
  | 'Mediterranean'
  | 'Arctic';

export interface CoastalStation {
  id: string;
  name: string;
  basin: OceanBasin;
  lat: number;
  lng: number;
  deep_ocean_m: number;
  ianaZone: string;
}

export const GLOBAL_COASTAL_STATIONS: CoastalStation[] = [
  // North & Western Pacific
  { id: 'tokyo', name: 'Tokyo, Japan', basin: 'Pacific', lat: 35.65, lng: 139.77, deep_ocean_m: 4500, ianaZone: 'Asia/Tokyo' },
  { id: 'sendai', name: 'Sendai / Tohoku, Japan', basin: 'Pacific', lat: 38.26, lng: 141.02, deep_ocean_m: 4400, ianaZone: 'Asia/Tokyo' },
  { id: 'noto', name: 'Noto / Kanazawa, Japan', basin: 'Pacific', lat: 37.39, lng: 136.9, deep_ocean_m: 3200, ianaZone: 'Asia/Tokyo' },
  { id: 'osaka', name: 'Osaka, Japan', basin: 'Pacific', lat: 34.64, lng: 135.43, deep_ocean_m: 4300, ianaZone: 'Asia/Tokyo' },
  { id: 'kushiro', name: 'Kushiro, Hokkaido', basin: 'Pacific', lat: 42.98, lng: 144.38, deep_ocean_m: 4600, ianaZone: 'Asia/Tokyo' },
  { id: 'busan', name: 'Busan, South Korea', basin: 'Pacific', lat: 35.1, lng: 129.04, deep_ocean_m: 3400, ianaZone: 'Asia/Seoul' },
  { id: 'hualien', name: 'Hualien, Taiwan', basin: 'Pacific', lat: 23.99, lng: 121.62, deep_ocean_m: 4600, ianaZone: 'Asia/Taipei' },
  { id: 'petropavlovsk', name: 'Petropavlovsk, Russia', basin: 'Pacific', lat: 53.02, lng: 158.65, deep_ocean_m: 4700, ianaZone: 'Asia/Kamchatka' },
  { id: 'guam', name: 'Hagåtña, Guam', basin: 'Pacific', lat: 13.48, lng: 144.75, deep_ocean_m: 4800, ianaZone: 'Pacific/Guam' },

  // North & Eastern Pacific
  { id: 'kodiak', name: 'Kodiak, Alaska', basin: 'Pacific', lat: 57.79, lng: -152.4, deep_ocean_m: 4600, ianaZone: 'America/Anchorage' },
  { id: 'anchorage', name: 'Anchorage, Alaska', basin: 'Pacific', lat: 61.22, lng: -149.9, deep_ocean_m: 4400, ianaZone: 'America/Anchorage' },
  { id: 'vancouver', name: 'Vancouver, Canada', basin: 'Pacific', lat: 49.15, lng: -125.9, deep_ocean_m: 4400, ianaZone: 'America/Vancouver' },
  { id: 'seattle', name: 'Seattle / Neah Bay, WA', basin: 'Pacific', lat: 48.37, lng: -124.62, deep_ocean_m: 4400, ianaZone: 'America/Los_Angeles' },
  { id: 'crescent-city', name: 'Crescent City, CA', basin: 'Pacific', lat: 41.75, lng: -124.2, deep_ocean_m: 4500, ianaZone: 'America/Los_Angeles' },
  { id: 'san-francisco', name: 'San Francisco, CA', basin: 'Pacific', lat: 37.77, lng: -122.42, deep_ocean_m: 4500, ianaZone: 'America/Los_Angeles' },
  { id: 'los-angeles', name: 'Los Angeles, CA', basin: 'Pacific', lat: 33.74, lng: -118.27, deep_ocean_m: 4400, ianaZone: 'America/Los_Angeles' },
  { id: 'acapulco', name: 'Acapulco, Mexico', basin: 'Pacific', lat: 16.85, lng: -99.89, deep_ocean_m: 4500, ianaZone: 'America/Mexico_City' },
  { id: 'honolulu', name: 'Honolulu, Hawaii', basin: 'Pacific', lat: 21.31, lng: -157.86, deep_ocean_m: 4800, ianaZone: 'Pacific/Honolulu' },
  { id: 'hilo', name: 'Hilo, Hawaii', basin: 'Pacific', lat: 19.72, lng: -155.08, deep_ocean_m: 4800, ianaZone: 'Pacific/Honolulu' },

  // South Pacific
  { id: 'suva', name: 'Suva, Fiji', basin: 'Pacific', lat: -18.14, lng: 178.44, deep_ocean_m: 4600, ianaZone: 'Pacific/Fiji' },
  { id: 'pago-pago', name: 'Pago Pago, Samoa', basin: 'Pacific', lat: -14.28, lng: -170.7, deep_ocean_m: 4700, ianaZone: 'Pacific/Pago_Pago' },
  { id: 'papeete', name: 'Papeete, Tahiti', basin: 'Pacific', lat: -17.53, lng: -149.57, deep_ocean_m: 4600, ianaZone: 'Pacific/Tahiti' },
  { id: 'lima', name: 'Lima / Callao, Peru', basin: 'Pacific', lat: -12.05, lng: -77.15, deep_ocean_m: 4600, ianaZone: 'America/Lima' },
  { id: 'arica', name: 'Arica, Chile', basin: 'Pacific', lat: -18.48, lng: -70.32, deep_ocean_m: 4600, ianaZone: 'America/Santiago' },
  { id: 'valparaiso', name: 'Valparaíso, Chile', basin: 'Pacific', lat: -33.04, lng: -71.62, deep_ocean_m: 4500, ianaZone: 'America/Santiago' },
  { id: 'concepcion', name: 'Concepción, Chile', basin: 'Pacific', lat: -36.72, lng: -73.11, deep_ocean_m: 4500, ianaZone: 'America/Santiago' },

  // South China Sea
  { id: 'manila', name: 'Manila, Philippines', basin: 'South China Sea', lat: 14.59, lng: 120.97, deep_ocean_m: 4300, ianaZone: 'Asia/Manila' },
  { id: 'hong-kong', name: 'Hong Kong', basin: 'South China Sea', lat: 22.29, lng: 114.17, deep_ocean_m: 3600, ianaZone: 'Asia/Hong_Kong' },
  { id: 'da-nang', name: 'Da Nang, Vietnam', basin: 'South China Sea', lat: 16.07, lng: 108.22, deep_ocean_m: 3500, ianaZone: 'Asia/Ho_Chi_Minh' },
  { id: 'kota-kinabalu', name: 'Kota Kinabalu, Malaysia', basin: 'South China Sea', lat: 5.98, lng: 116.07, deep_ocean_m: 3400, ianaZone: 'Asia/Kuching' },

  // Tasman Sea
  { id: 'sydney', name: 'Sydney, Australia', basin: 'Tasman Sea', lat: -33.86, lng: 151.21, deep_ocean_m: 4500, ianaZone: 'Australia/Sydney' },
  { id: 'brisbane', name: 'Brisbane, Australia', basin: 'Tasman Sea', lat: -27.47, lng: 153.03, deep_ocean_m: 4400, ianaZone: 'Australia/Brisbane' },
  { id: 'auckland', name: 'Auckland, New Zealand', basin: 'Tasman Sea', lat: -36.84, lng: 174.76, deep_ocean_m: 4500, ianaZone: 'Pacific/Auckland' },
  { id: 'wellington', name: 'Wellington, New Zealand', basin: 'Tasman Sea', lat: -41.29, lng: 174.78, deep_ocean_m: 4400, ianaZone: 'Pacific/Auckland' },

  // Indian Ocean
  { id: 'jakarta', name: 'Jakarta, Indonesia', basin: 'Indian', lat: -6.12, lng: 106.82, deep_ocean_m: 4200, ianaZone: 'Asia/Jakarta' },
  { id: 'banda-aceh', name: 'Banda Aceh, Sumatra', basin: 'Indian', lat: 5.55, lng: 95.32, deep_ocean_m: 3900, ianaZone: 'Asia/Jakarta' },
  { id: 'padang', name: 'Padang, Sumatra', basin: 'Indian', lat: -0.95, lng: 100.35, deep_ocean_m: 4200, ianaZone: 'Asia/Jakarta' },
  { id: 'port-blair', name: 'Port Blair, India', basin: 'Indian', lat: 11.62, lng: 92.72, deep_ocean_m: 3900, ianaZone: 'Asia/Kolkata' },
  { id: 'chennai', name: 'Chennai, India', basin: 'Indian', lat: 13.08, lng: 80.28, deep_ocean_m: 4100, ianaZone: 'Asia/Kolkata' },
  { id: 'colombo', name: 'Colombo, Sri Lanka', basin: 'Indian', lat: 6.93, lng: 79.84, deep_ocean_m: 4200, ianaZone: 'Asia/Colombo' },
  { id: 'mumbai', name: 'Mumbai, India', basin: 'Indian', lat: 18.96, lng: 72.83, deep_ocean_m: 3900, ianaZone: 'Asia/Kolkata' },
  { id: 'male', name: 'Malé, Maldives', basin: 'Indian', lat: 4.17, lng: 73.51, deep_ocean_m: 4300, ianaZone: 'Indian/Maldives' },
  { id: 'muscat', name: 'Muscat, Oman', basin: 'Indian', lat: 23.61, lng: 58.54, deep_ocean_m: 3800, ianaZone: 'Asia/Muscat' },
  { id: 'mombasa', name: 'Mombasa, Kenya', basin: 'Indian', lat: -4.04, lng: 39.67, deep_ocean_m: 4200, ianaZone: 'Africa/Nairobi' },
  { id: 'port-louis', name: 'Port Louis, Mauritius', basin: 'Indian', lat: -20.16, lng: 57.5, deep_ocean_m: 4400, ianaZone: 'Indian/Mauritius' },
  { id: 'perth', name: 'Perth, Australia', basin: 'Indian', lat: -32.05, lng: 115.74, deep_ocean_m: 4500, ianaZone: 'Australia/Perth' },

  // North & South Atlantic
  { id: 'new-york', name: 'New York, NY', basin: 'Atlantic', lat: 40.7, lng: -74.01, deep_ocean_m: 4400, ianaZone: 'America/New_York' },
  { id: 'boston', name: 'Boston, MA', basin: 'Atlantic', lat: 42.36, lng: -71.05, deep_ocean_m: 4300, ianaZone: 'America/New_York' },
  { id: 'miami', name: 'Miami, FL', basin: 'Atlantic', lat: 25.77, lng: -80.19, deep_ocean_m: 4400, ianaZone: 'America/New_York' },
  { id: 'st-johns', name: "St. John's, Canada", basin: 'Atlantic', lat: 47.56, lng: -52.71, deep_ocean_m: 4300, ianaZone: 'America/St_Johns' },
  { id: 'lisbon', name: 'Lisbon, Portugal', basin: 'Atlantic', lat: 38.71, lng: -9.14, deep_ocean_m: 4500, ianaZone: 'Europe/Lisbon' },
  { id: 'cadiz', name: 'Cádiz, Spain', basin: 'Atlantic', lat: 36.53, lng: -6.29, deep_ocean_m: 4300, ianaZone: 'Europe/Madrid' },
  { id: 'casablanca', name: 'Casablanca, Morocco', basin: 'Atlantic', lat: 33.59, lng: -7.62, deep_ocean_m: 4400, ianaZone: 'Africa/Casablanca' },
  { id: 'dakar', name: 'Dakar, Senegal', basin: 'Atlantic', lat: 14.69, lng: -17.44, deep_ocean_m: 4500, ianaZone: 'Africa/Dakar' },
  { id: 'lagos', name: 'Lagos, Nigeria', basin: 'Atlantic', lat: 6.44, lng: 3.39, deep_ocean_m: 4300, ianaZone: 'Africa/Lagos' },
  { id: 'rio', name: 'Rio de Janeiro, Brazil', basin: 'Atlantic', lat: -22.91, lng: -43.17, deep_ocean_m: 4500, ianaZone: 'America/Sao_Paulo' },
  { id: 'cape-town', name: 'Cape Town, South Africa', basin: 'Atlantic', lat: -33.92, lng: 18.42, deep_ocean_m: 4600, ianaZone: 'Africa/Johannesburg' },

  // Caribbean
  { id: 'san-juan', name: 'San Juan, Puerto Rico', basin: 'Caribbean', lat: 18.47, lng: -66.11, deep_ocean_m: 4500, ianaZone: 'America/Puerto_Rico' },
  { id: 'kingston', name: 'Kingston, Jamaica', basin: 'Caribbean', lat: 17.97, lng: -76.79, deep_ocean_m: 4100, ianaZone: 'America/Jamaica' },
  { id: 'havana', name: 'Havana, Cuba', basin: 'Caribbean', lat: 23.14, lng: -82.36, deep_ocean_m: 4000, ianaZone: 'America/Havana' },

  // Mediterranean
  { id: 'athens', name: 'Athens / Piraeus, Greece', basin: 'Mediterranean', lat: 37.94, lng: 23.64, deep_ocean_m: 3100, ianaZone: 'Europe/Athens' },
  { id: 'naples', name: 'Naples, Italy', basin: 'Mediterranean', lat: 40.84, lng: 14.26, deep_ocean_m: 2900, ianaZone: 'Europe/Rome' },
  { id: 'algiers', name: 'Algiers, Algeria', basin: 'Mediterranean', lat: 36.75, lng: 3.06, deep_ocean_m: 2800, ianaZone: 'Africa/Algiers' },

  // Arctic
  { id: 'reykjavik', name: 'Reykjavik, Iceland', basin: 'Arctic', lat: 64.15, lng: -21.94, deep_ocean_m: 4100, ianaZone: 'Atlantic/Reykjavik' },
  { id: 'tromso', name: 'Tromsø, Norway', basin: 'Arctic', lat: 69.65, lng: 18.96, deep_ocean_m: 3200, ianaZone: 'Europe/Oslo' },
];

export function resolveStationIanaZone(nameOrId?: string, lat?: number, lng?: number): string {
  if (nameOrId) {
    const normalized = nameOrId.trim().toLowerCase();
    const direct = GLOBAL_COASTAL_STATIONS.find(
      (s) => s.id === normalized || s.name.toLowerCase() === normalized
    );
    if (direct) return direct.ianaZone;
    const partial = GLOBAL_COASTAL_STATIONS.find((s) => {
      const city = s.name.split(',')[0].trim().toLowerCase();
      return normalized.includes(city) || city.includes(normalized);
    });
    if (partial) return partial.ianaZone;
  }

  if (typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng)) {
    let best = GLOBAL_COASTAL_STATIONS[0];
    let bestDist = Infinity;
    for (const s of GLOBAL_COASTAL_STATIONS) {
      const d = (s.lat - lat) ** 2 + (s.lng - lng) ** 2;
      if (d < bestDist) {
        bestDist = d;
        best = s;
      }
    }
    return best.ianaZone;
  }

  return 'UTC';
}
