/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { resolveStationIanaZone } from '@/data/globalCoastalStations';
import {
  WatchLevel,
  deriveWatchLevel,
  formatWatchLevelLabel,
  formatIstUtcClockSeconds,
} from '@/lib/tsunamiEngine';
import {
  useThermyxData,
  ThermyxDataState,
} from '@/hooks/useThermyxData';

function formatCalibrationNumber(n: number): string {
  if (!Number.isFinite(n)) return '—';
  if (Number.isInteger(n)) return n.toLocaleString();
  return Number(n.toFixed(4)).toString();
}

function formatCalibrationKey(raw: string): string {
  const acronyms = new Set(['ci', 'usgs', 'rmse', 'mae', 'auc', 'roc', 'f1', 'api', 'utc', 'ist']);
  return raw
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/[_\s]+/)
    .filter(Boolean)
    .map((part) => {
      const lower = part.toLowerCase();
      if (acronyms.has(lower)) return lower.toUpperCase();
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ');
}

function extractIntervalPair(val: unknown): [unknown, unknown] | null {
  if (Array.isArray(val) && val.length === 2 && typeof val[0] === 'number' && typeof val[1] === 'number') {
    return [val[0], val[1]];
  }
  if (val && typeof val === 'object' && !Array.isArray(val)) {
    const obj = val as Record<string, unknown>;
    const low = obj.lower ?? obj.low ?? obj.ci_low ?? obj.min;
    const high = obj.upper ?? obj.high ?? obj.ci_high ?? obj.max;
    if (typeof low === 'number' && typeof high === 'number') {
      return [low, high];
    }
  }
  return null;
}

function formatPrimitiveValue(val: unknown): string {
  if (val === null || val === undefined) return '—';
  if (typeof val === 'number') return formatCalibrationNumber(val);
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  return String(val);
}

function extractValidationUpdatedDisplay(data: Record<string, unknown>): string | null {
  const tsKeys = [
    'generated_at_display',
    'updated_at_display',
    'generated_at_ms',
    'updated_at_ms',
    'last_updated',
    'updated_at',
    'generated_at',
    'timestamp',
  ];
  for (const k of tsKeys) {
    const v = data[k];
    if (typeof v === 'string' && v.trim()) {
      const parsed = Date.parse(v);
      return Number.isFinite(parsed) && k !== 'generated_at_display' && k !== 'updated_at_display'
        ? formatIstUtcClockSeconds(parsed)
        : v;
    }
    if (typeof v === 'number' && Number.isFinite(v)) {
      return formatIstUtcClockSeconds(v > 1e12 ? v : v * 1000);
    }
  }
  return null;
}

function DynamicValidationEntries({
  data,
  depth = 0,
}: {
  data: Record<string, unknown>;
  depth?: number;
}) {
  const ignoredTimestampKeys = new Set([
    'generated_at_display',
    'updated_at_display',
    'generated_at_ms',
    'updated_at_ms',
    'last_updated',
    'updated_at',
    'generated_at',
    'timestamp',
  ]);

  const entries = Object.entries(data).filter(
    ([key]) => !(depth === 0 && ignoredTimestampKeys.has(key))
  );

  if (entries.length === 0) {
    return (
      <div className="font-mono-numbers text-[12px] text-[#9A9CA2]">
        Awaiting hourly quake-data sync
      </div>
    );
  }

  return (
    <div className={depth === 0 ? 'grid grid-cols-1 sm:grid-cols-2 gap-3' : 'flex flex-col gap-2'}>
      {entries.map(([key, value]) => {
        const interval = extractIntervalPair(value);
        if (interval) {
          return (
            <div
              key={key}
              className="bg-[#181A1E] border border-neutral-800 px-3 py-2 flex items-center justify-between gap-2 font-mono-numbers text-[12px]"
            >
              <span className="text-[#9A9CA2]">{formatCalibrationKey(key)}</span>
              <span className="text-[#E5A93C] font-bold tabular-nums">
                [{formatPrimitiveValue(interval[0])}, {formatPrimitiveValue(interval[1])}]
              </span>
            </div>
          );
        }

        if (value && typeof value === 'object' && !Array.isArray(value)) {
          return (
            <div
              key={key}
              className="sm:col-span-2 bg-[#181A1E] border border-neutral-800 p-3 flex flex-col gap-2"
            >
              <div className="font-mono-numbers text-[10px] uppercase tracking-wider text-[#FF4D1C] font-bold">
                {formatCalibrationKey(key)}
              </div>
              <DynamicValidationEntries data={value as Record<string, unknown>} depth={depth + 1} />
            </div>
          );
        }

        if (Array.isArray(value)) {
          return (
            <div
              key={key}
              className="sm:col-span-2 bg-[#181A1E] border border-neutral-800 p-3 flex flex-col gap-2"
            >
              <div className="font-mono-numbers text-[10px] uppercase tracking-wider text-[#FF4D1C] font-bold">
                {formatCalibrationKey(key)} ({value.length})
              </div>
              <div className="flex flex-col gap-1.5 font-mono-numbers text-[11px]">
                {value.map((item, idx) =>
                  item && typeof item === 'object' && !Array.isArray(item) ? (
                    <div key={idx} className="border-t border-neutral-800 pt-1.5 first:border-t-0 first:pt-0">
                      <DynamicValidationEntries
                        data={item as Record<string, unknown>}
                        depth={depth + 1}
                      />
                    </div>
                  ) : (
                    <div key={idx} className="text-[#F2F2F0] tabular-nums">
                      {formatPrimitiveValue(item)}
                    </div>
                  )
                )}
              </div>
            </div>
          );
        }

        return (
          <div
            key={key}
            className="bg-[#181A1E] border border-neutral-800 px-3 py-2 flex items-center justify-between gap-2 font-mono-numbers text-[12px]"
          >
            <span className="text-[#9A9CA2] truncate">{formatCalibrationKey(key)}</span>
            <span className="text-[#F2F2F0] font-bold tabular-nums shrink-0">
              {formatPrimitiveValue(value)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

type ArrivalTimezoneOption = 'LOCAL' | 'IST' | 'PST' | 'EST' | 'UTC' | 'ALL';
type SingleArrivalTimezone = Exclude<ArrivalTimezoneOption, 'ALL'> | 'JST';

const WATCHLIST_TIMEZONE_OPTIONS: Array<{ key: ArrivalTimezoneOption; label: string }> = [
  { key: 'LOCAL', label: 'TARGET LOCAL' },
  { key: 'IST', label: 'IST' },
  { key: 'PST', label: 'PST' },
  { key: 'EST', label: 'EST' },
  { key: 'UTC', label: 'UTC' },
  { key: 'ALL', label: 'ALL' },
];

const FIXED_IANA_ZONES: Record<Exclude<SingleArrivalTimezone, 'LOCAL'>, string> = {
  IST: 'Asia/Kolkata',
  PST: 'America/Los_Angeles',
  EST: 'America/New_York',
  UTC: 'UTC',
  JST: 'Asia/Tokyo',
};

function resolveShortZoneBadge(
  tzKey: SingleArrivalTimezone,
  ianaZone: string,
  timestampMs: number
): string {
  if (tzKey === 'IST') return 'IST';
  if (tzKey === 'UTC') return 'UTC';
  if (tzKey === 'JST') return 'JST';

  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: ianaZone,
      timeZoneName: 'short',
    }).formatToParts(new Date(timestampMs));
    const rawShort = parts.find((p) => p.type === 'timeZoneName')?.value?.trim() || '';

    if (ianaZone === 'Asia/Kolkata') return 'IST';
    if (ianaZone === 'Asia/Tokyo') return 'JST';
    if (ianaZone === 'UTC' || ianaZone === 'Etc/UTC') return 'UTC';
    if (ianaZone === 'America/Los_Angeles' && rawShort.startsWith('GMT')) {
      return rawShort.includes('-7') ? 'PDT' : 'PST';
    }
    if (ianaZone === 'America/New_York' && rawShort.startsWith('GMT')) {
      return rawShort.includes('-4') ? 'EDT' : 'EST';
    }
    return rawShort || tzKey;
  } catch {
    return tzKey === 'LOCAL' ? 'UTC' : tzKey;
  }
}

function getCalendarDayIndex(timestampMs: number, ianaZone: string): number {
  const ymd = new Intl.DateTimeFormat('en-CA', {
    timeZone: ianaZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(timestampMs));
  const [y, m, d] = ymd.split('-').map(Number);
  return Math.floor(Date.UTC(y, (m || 1) - 1, d || 1) / 86400000);
}

export function formatArrivalTime(
  targetMs: number,
  tzKey: SingleArrivalTimezone,
  targetIanaZone?: string,
  referenceMs: number = Date.now()
): string {
  const ianaZone =
    tzKey === 'LOCAL'
      ? targetIanaZone && targetIanaZone.trim()
        ? targetIanaZone
        : 'UTC'
      : FIXED_IANA_ZONES[tzKey];

  let dateStr = '';
  let clock = '';
  try {
    const dt = new Date(targetMs);
    dateStr = new Intl.DateTimeFormat('en-GB', {
      timeZone: ianaZone,
      day: '2-digit',
      month: 'short',
    }).format(dt);
    clock = new Intl.DateTimeFormat('en-GB', {
      timeZone: ianaZone,
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).format(dt);
  } catch {
    const dt = new Date(targetMs);
    dateStr = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'UTC',
      day: '2-digit',
      month: 'short',
    }).format(dt);
    clock = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'UTC',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).format(dt);
  }

  const label = resolveShortZoneBadge(tzKey, ianaZone, targetMs);
  let daySuffix = '';
  try {
    const dayDiff =
      getCalendarDayIndex(targetMs, ianaZone) - getCalendarDayIndex(referenceMs, ianaZone);
    if (dayDiff > 0) {
      daySuffix = ` (+${dayDiff}d)`;
    } else if (dayDiff < 0) {
      daySuffix = ` (${dayDiff}d)`;
    }
  } catch {
    daySuffix = '';
  }

  return `${dateStr}, ${clock} ${label}${daySuffix}`;
}

function getMultiTimezoneEntries(
  targetMs: number,
  targetIanaZone?: string,
  referenceMs: number = Date.now()
): Array<{ key: SingleArrivalTimezone; label: string; value: string }> {
  return [
    {
      key: 'LOCAL',
      label: 'TARGET LOCAL',
      value: formatArrivalTime(targetMs, 'LOCAL', targetIanaZone, referenceMs),
    },
    {
      key: 'IST',
      label: 'IST',
      value: formatArrivalTime(targetMs, 'IST', targetIanaZone, referenceMs),
    },
    {
      key: 'PST',
      label: 'PST/PDT',
      value: formatArrivalTime(targetMs, 'PST', targetIanaZone, referenceMs),
    },
    {
      key: 'EST',
      label: 'EST/EDT',
      value: formatArrivalTime(targetMs, 'EST', targetIanaZone, referenceMs),
    },
    {
      key: 'UTC',
      label: 'UTC',
      value: formatArrivalTime(targetMs, 'UTC', targetIanaZone, referenceMs),
    },
  ];
}

function TimezoneSwitcherBar({
  selected,
  onSelect,
}: {
  selected: ArrivalTimezoneOption;
  onSelect: (tz: ArrivalTimezoneOption) => void;
}) {
  return (
    <div
      className="inline-flex flex-wrap items-center border border-[#2A2D34] bg-[#0D0E10]"
      role="group"
      aria-label="Arrival Timezone Selector"
    >
      {WATCHLIST_TIMEZONE_OPTIONS.map((opt) => {
        const active = selected === opt.key;
        return (
          <button
            key={opt.key}
            type="button"
            onClick={() => onSelect(opt.key)}
            className={`px-2.5 py-1 font-mono-numbers text-[10px] tracking-wide uppercase transition-colors border-r last:border-r-0 border-[#2A2D34] cursor-pointer ${
              active
                ? 'bg-[#FF4D1C] text-[#0D0E10] font-bold'
                : 'bg-[#0D0E10] text-[#9A9CA2] hover:text-[#F2F2F0] hover:bg-[#181A1E]'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

function MultiTimezoneGrid({
  targetMs,
  targetIanaZone,
  referenceMs,
  compact = false,
}: {
  targetMs: number;
  targetIanaZone?: string;
  referenceMs: number;
  compact?: boolean;
}) {
  const entries = getMultiTimezoneEntries(targetMs, targetIanaZone, referenceMs);
  return (
    <div
      className={
        compact
          ? 'grid grid-cols-2 sm:grid-cols-3 gap-2'
          : 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2'
      }
    >
      {entries.map((item) => (
        <div
          key={item.key}
          className="bg-[#0D0E10] border border-[#2A2D34] px-2.5 py-1.5 flex flex-col gap-0.5"
        >
          <span className="font-mono-numbers text-[9px] uppercase tracking-wider text-[#9A9CA2]">
            {item.label}
          </span>
          <span className="font-mono-numbers text-[11px] font-bold text-[#F2F2F0] tabular-nums">
            {item.value}
          </span>
        </div>
      ))}
    </div>
  );
}

function formatCompactTravel(etaMinutes: number): string {
  const totalMins = Math.max(0, Math.round(etaMinutes));
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hours === 0) return `${String(mins).padStart(2, '0')}m`;
  return `${hours}h ${String(mins).padStart(2, '0')}m`;
}

function formatDownwardCountdown(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(remainingMs / 1000));
  const secs = totalSeconds % 60;
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const hours = Math.floor(totalSeconds / 3600);
  return `${String(hours).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m ${String(
    secs
  ).padStart(2, '0')}s`;
}

function DownwardCountdown({ targetMs }: { targetMs: number }) {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    setNowMs(Date.now());
    const id = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(id);
  }, [targetMs]);

  const remainingMs = targetMs - nowMs;
  if (remainingMs <= 0) {
    return (
      <span className="inline-block px-2 py-0.5 border border-emerald-500/40 bg-emerald-500/10 text-emerald-400 text-[11px] font-bold uppercase">
        ARRIVED
      </span>
    );
  }
  return (
    <span className="text-[#FF4D1C] font-bold tabular-nums">
      {formatDownwardCountdown(remainingMs)}
    </span>
  );
}

function LiveSyncReadout({
  generatedAtMs,
  useMock,
  dataSourceLabel,
}: {
  generatedAtMs: number | null;
  useMock: boolean;
  dataSourceLabel: string;
}) {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(id);
  }, []);

  if (!generatedAtMs) {
    return (
      <span className="font-mono-numbers text-[12px] text-[#9A9CA2] tabular-nums">
        Syncing live feeds...
      </span>
    );
  }

  const syncedSecsAgo = Math.max(0, Math.floor((nowMs - generatedAtMs) / 1000));
  return (
    <span className="font-mono-numbers text-[12px] text-[#9A9CA2] tabular-nums">
      {useMock ? (
        <span className="text-[#E5A93C] font-bold mr-2">[MOCK · {dataSourceLabel}]</span>
      ) : null}
      Updated {formatIstUtcClockSeconds(generatedAtMs)} ·{' '}
      <span className={useMock ? 'text-[#E5A93C]' : 'text-emerald-400'}>
        {useMock ? 'Mock Fixture Loaded' : `Synced ${syncedSecsAgo}s ago`}
      </span>
    </span>
  );
}

function getWatchLevelBadgeClasses(level: WatchLevel): string {
  switch (level) {
    case 'Level 3':
      return 'border-[#FF4D1C] bg-[#FF4D1C]/20 text-[#FF4D1C] font-bold';
    case 'Level 2':
      return 'border-[#E5A93C] bg-[#E5A93C]/15 text-[#E5A93C] font-bold';
    case 'Level 1':
      return 'border-amber-400/50 bg-amber-400/10 text-amber-300 font-bold';
    case 'Quiet':
    default:
      return 'border-[#2A2D34] bg-[#0D0E10] text-[#9A9CA2]';
  }
}

export function TsunamiMonitor({ thermyx: externalThermyx }: { thermyx?: ThermyxDataState } = {}) {
  const internalThermyx = useThermyxData({ enabled: !externalThermyx });
  const {
    useMock,
    dataSourceLabel,
    qualifiedAlerts,
    qualifyingEvents,
    cumulativeQuakes,
    pastWatchlist,
    watchZones,
    generatedAtMs,
    modelValidation,
  } = externalThermyx ?? internalThermyx;

  const [selectedTimezone, setSelectedTimezone] = useState<ArrivalTimezoneOption>('LOCAL');
  const [expandedZoneIds, setExpandedZoneIds] = useState<Record<string, boolean>>({});
  const [expandedPastIds, setExpandedPastIds] = useState<Record<string, boolean>>({});
  const [hoveredZoneId, setHoveredZoneId] = useState<string | null>(null);
  const [minuteNowMs, setMinuteNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => {
      setMinuteNowMs(Date.now());
    }, 60000);
    return () => clearInterval(id);
  }, []);

  const toggleZoneExpanded = useCallback((zoneId: string) => {
    setExpandedZoneIds((prev) => ({ ...prev, [zoneId]: !prev[zoneId] }));
  }, []);

  const togglePastExpanded = useCallback((entryId: string) => {
    setExpandedPastIds((prev) => ({ ...prev, [entryId]: !prev[entryId] }));
  }, []);

  return (
    <section className="w-full py-6 px-4 sm:px-6 max-w-[1400px] mx-auto flex flex-col gap-5 bg-[#0D0E10]">
      {/* 1. Synchronized Global Downward Countdown Panel (Zero User Controls) */}
      <div
        className={`bg-[#181A1E] border p-5 flex flex-col gap-5 ${
          qualifiedAlerts.length > 0 ? 'border-[#FF4D1C]' : 'border-[#2A2D34]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          {qualifiedAlerts.length > 0 ? (
            <span className="inline-block px-3 py-1.5 border border-[#FF4D1C] bg-[#FF4D1C]/15 text-[#FF4D1C] font-mono-numbers text-[12px] font-bold uppercase tracking-wide">
              LIVE TSUNAMI ALERT · {qualifiedAlerts.length} Qualified{' '}
              {qualifiedAlerts.length === 1 ? 'Event' : 'Events'}
            </span>
          ) : (
            <span className="inline-block px-3 py-1.5 border border-emerald-500/40 bg-emerald-500/10 text-emerald-400 font-mono-numbers text-[12px] font-bold uppercase tracking-wide">
              ALL CLEAR · 0 Active Tsunamis
            </span>
          )}

          <LiveSyncReadout
            generatedAtMs={generatedAtMs}
            useMock={useMock}
            dataSourceLabel={dataSourceLabel}
          />
        </div>

        {/* Mode A: ALL active qualified M6.8+ shallow ocean alerts */}
        {qualifiedAlerts.length > 0 && (
          <div className="flex flex-col gap-6 pt-4 border-t border-[#2A2D34]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-block px-2 py-0.5 border border-[#FF4D1C]/50 bg-[#FF4D1C]/10 text-[#FF4D1C] font-mono-numbers text-[10px] font-bold uppercase tracking-wide">
                CALCULATED ETA · ORIGIN + WAVE TRAVEL
              </span>
              <TimezoneSwitcherBar selected={selectedTimezone} onSelect={setSelectedTimezone} />
            </div>

            {qualifiedAlerts.map((alert) => (
              <div key={alert.id} className="flex flex-col gap-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-[#2A2D34]">
                  <div className="font-headline text-[22px] text-[#F2F2F0] uppercase leading-tight">
                    M{alert.magnitude.toFixed(1)} · {alert.title}
                  </div>
                  <div className="font-mono-numbers text-[12px] text-[#9A9CA2] tabular-nums">
                    Origin {alert.origin_display} · Depth {alert.depth_km.toFixed(1)} km ·{' '}
                    {alert.source_basin}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {alert.predictions.map((stop) => {
                    const stopIana =
                      stop.ianaZone ||
                      resolveStationIanaZone(stop.name, stop.lat, stop.lng);
                    const exactArrivalMs = stop.arrival_timestamp_ms;
                    return (
                      <div
                        key={stop.id}
                        className="bg-[#0D0E10] border border-[#2A2D34] p-3.5 flex flex-col gap-2.5"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="font-headline text-[18px] text-[#F2F2F0] leading-tight truncate">
                              {stop.name}
                            </div>
                            <div className="font-mono-numbers text-[11px] text-[#E5A93C] tabular-nums mt-0.5">
                              {selectedTimezone === 'ALL'
                                ? stop.arrival_display
                                : `CALCULATED ETA · ${formatArrivalTime(
                                    exactArrivalMs,
                                    selectedTimezone,
                                    stopIana,
                                    alert.origin_time_ms
                                  )}`}
                            </div>
                          </div>
                          <div className="font-mono-numbers text-[15px] shrink-0 text-right">
                            <DownwardCountdown targetMs={exactArrivalMs} />
                            <div className="text-[10px] text-[#9A9CA2] tabular-nums mt-0.5">
                              {stop.travel_formatted}
                            </div>
                          </div>
                        </div>

                        {selectedTimezone === 'ALL' && (
                          <MultiTimezoneGrid
                            targetMs={exactArrivalMs}
                            targetIanaZone={stopIana}
                            referenceMs={alert.origin_time_ms}
                            compact
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 2. QUALIFYING EARTHQUAKES (M6.8+ · <=40 km · Offshore) */}
      <div className="bg-[#0D0E10] border border-neutral-800 p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-neutral-800">
          <h2 className="font-headline text-[20px] text-[#F2F2F0] uppercase leading-none">
            QUALIFYING EARTHQUAKES (M6.8+ · ≤40 KM · OFFSHORE)
          </h2>
          <span
            className={`px-2.5 py-1 border font-mono-numbers text-[11px] font-bold uppercase tabular-nums ${
              qualifyingEvents.length > 0
                ? 'border-[#FF4D1C] bg-[#FF4D1C]/15 text-[#FF4D1C]'
                : 'border-neutral-800 bg-[#181A1E] text-[#9A9CA2]'
            }`}
          >
            {qualifyingEvents.length} Active
          </span>
        </div>

        {qualifyingEvents.length === 0 ? (
          <p className="font-mono-numbers text-[12px] text-[#9A9CA2]">
            No earthquakes currently meet the M6.8+ shallow offshore threshold.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse font-mono-numbers text-[12px]">
              <thead>
                <tr className="border-b border-neutral-800 text-[#9A9CA2] text-[10px] uppercase">
                  <th className="py-2 pr-3">Time (IST · UTC)</th>
                  <th className="py-2 pr-3 text-right">Magnitude</th>
                  <th className="py-2 pr-3 text-right">Depth</th>
                  <th className="py-2 pr-3">Location</th>
                  <th className="py-2 text-right">Nearest Arrival / Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800">
                {qualifyingEvents.map((ev) => (
                  <tr key={ev.id}>
                    <td className="py-2.5 pr-3 tabular-nums text-[#9A9CA2] whitespace-nowrap">
                      {ev.timeDisplay}
                    </td>
                    <td className="py-2.5 pr-3 text-right tabular-nums font-bold text-[#FF4D1C] whitespace-nowrap">
                      M{ev.magnitude.toFixed(1)}
                    </td>
                    <td className="py-2.5 pr-3 text-right tabular-nums text-[#9A9CA2] whitespace-nowrap">
                      {ev.depthKm.toFixed(1)} km
                    </td>
                    <td className="py-2.5 pr-3 text-[#F2F2F0]">{ev.title}</td>
                    <td className="py-2.5 text-right whitespace-nowrap">
                      {ev.nearestArrivalMs !== null ? (
                        <span className="inline-flex items-center gap-2">
                          <span className="text-[#9A9CA2]">{ev.nearestCity}</span>
                          <span className="text-[#E5A93C] tabular-nums">
                            {formatArrivalTime(
                              ev.nearestArrivalMs,
                              selectedTimezone === 'ALL' ? 'LOCAL' : selectedTimezone,
                              ev.nearestIanaZone,
                              ev.originTimeMs
                            )}
                          </span>
                          <DownwardCountdown targetMs={ev.nearestArrivalMs} />
                        </span>
                      ) : (
                        <span className="text-[#FF4D1C] font-bold uppercase">ALERT</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CUMULATIVE QUALIFYING EARTHQUAKES (LOGGED SINCE TODAY) */}
      <div className="bg-[#0D0E10] border border-neutral-800 p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-neutral-800">
          <h2 className="font-headline text-[20px] text-[#F2F2F0] uppercase leading-none">
            CUMULATIVE QUALIFYING EARTHQUAKES (LOGGED SINCE TODAY)
          </h2>
          <span
            className={`px-2.5 py-1 border font-mono-numbers text-[11px] font-bold uppercase tabular-nums ${
              cumulativeQuakes.length > 0
                ? 'border-[#FF4D1C] bg-[#FF4D1C]/15 text-[#FF4D1C]'
                : 'border-neutral-800 bg-[#181A1E] text-[#9A9CA2]'
            }`}
          >
            {cumulativeQuakes.length} Total Logged
          </span>
        </div>

        {cumulativeQuakes.length === 0 ? (
          <p className="font-mono-numbers text-[12px] text-[#9A9CA2]">
            0 qualifying M6.8+ shallow offshore earthquakes logged since tracking started today. New events append automatically.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse font-mono-numbers text-[12px]">
              <thead>
                <tr className="border-b border-neutral-800 text-[#9A9CA2] text-[10px] uppercase">
                  <th className="py-2 pr-3">Date &amp; Time IST/UTC</th>
                  <th className="py-2 pr-3 text-right">Magnitude</th>
                  <th className="py-2 pr-3 text-right">Depth</th>
                  <th className="py-2 pr-3">Region / Epicenter</th>
                  <th className="py-2 text-right">Wave Arrival ETA / Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800">
                {cumulativeQuakes.map((ev) => (
                  <tr key={ev.id}>
                    <td className="py-2.5 pr-3 tabular-nums text-[#9A9CA2] whitespace-nowrap">
                      {ev.dateTimeDisplay}
                    </td>
                    <td className="py-2.5 pr-3 text-right tabular-nums font-bold text-[#FF4D1C] whitespace-nowrap">
                      M{ev.magnitude.toFixed(1)}
                    </td>
                    <td className="py-2.5 pr-3 text-right tabular-nums text-[#9A9CA2] whitespace-nowrap">
                      {ev.depthKm.toFixed(1)} km
                    </td>
                    <td className="py-2.5 pr-3 text-[#F2F2F0]">{ev.title}</td>
                    <td className="py-2.5 text-right whitespace-nowrap">
                      {ev.nearestArrivalMs !== null ? (
                        <span className="inline-flex items-center gap-2">
                          <span className="text-[#9A9CA2]">{ev.nearestCity}</span>
                          <span className="text-[#E5A93C] tabular-nums">
                            {formatArrivalTime(
                              ev.nearestArrivalMs,
                              selectedTimezone === 'ALL' ? 'LOCAL' : selectedTimezone,
                              ev.nearestIanaZone || resolveStationIanaZone(ev.nearestCity),
                              ev.originTimeMs
                            )}
                          </span>
                          <DownwardCountdown targetMs={ev.nearestArrivalMs} />
                        </span>
                      ) : (
                        <span className="text-[#FF4D1C] font-bold uppercase">LOGGED</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 3. WATCHLIST (All Pressure Zones) + Multi-Timezone Arrival Switcher */}
      <div className="bg-[#181A1E] border border-[#2A2D34] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-3 border-b border-[#2A2D34]">
          <div className="flex flex-wrap items-baseline gap-3">
            <h2 className="font-headline text-[20px] text-[#F2F2F0] uppercase leading-none">
              WATCHLIST
            </h2>
            <span className="font-mono-numbers text-[11px] text-[#9A9CA2] tabular-nums">
              {watchZones.length} Active Zones
            </span>
            {useMock && (
              <span className="px-2 py-0.5 border border-[#E5A93C] bg-[#E5A93C]/15 text-[#E5A93C] font-mono-numbers text-[10px] font-bold uppercase tracking-wider">
                MOCK FIXTURE
              </span>
            )}
          </div>

          <TimezoneSwitcherBar selected={selectedTimezone} onSelect={setSelectedTimezone} />
        </div>

        {watchZones.length === 0 ? (
          <div className="font-mono-numbers text-[12px] text-[#9A9CA2]">
            Syncing active ocean fault zones...
          </div>
        ) : (
          <div className="w-full overflow-x-auto lg:overflow-visible">
            <table className="w-full text-left border-collapse font-mono-numbers text-[12px]">
              <thead>
                <tr className="border-b border-[#2A2D34] text-[#9A9CA2] text-[10px] uppercase">
                  <th className="py-2 pr-3">Rank &amp; Zone</th>
                  <th className="py-2 pr-3">Level</th>
                  <th className="py-2 pr-3">Shallow Tremors</th>
                  <th className="py-2 pr-3 text-right">Pressure</th>
                  <th className="py-2 pr-3 text-right">Est. Wave Travel Time</th>
                  <th className="py-2 text-right">Predicted Arrival Time (If Ruptured Now)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2A2D34]">
                {watchZones.map((zone, idx) => {
                  const watchLevel =
                    zone.watch_level || deriveWatchLevel(zone.risk_score);
                  const travelMs =
                    zone.travel_seconds > 0
                      ? zone.travel_seconds * 1000
                      : Math.max(0, Math.round(zone.eta_minutes * 60000));
                  const ifRupturedArrivalMs = minuteNowMs + travelMs;
                  const zoneIana =
                    zone.ianaZone ||
                    resolveStationIanaZone(
                      zone.nearest_coast_name,
                      zone.center?.lat,
                      zone.center?.lng
                    );
                  const isExpanded = Boolean(expandedZoneIds[zone.id]);
                  const isHovered = hoveredZoneId === zone.id;

                  return (
                    <React.Fragment key={zone.id}>
                      <tr>
                        <td className="py-2.5 pr-3 text-[#F2F2F0] font-medium">
                          <span className="text-[#9A9CA2] mr-2 tabular-nums">#{idx + 1}</span>
                          {zone.name}
                        </td>
                        <td className="py-2.5 pr-3 whitespace-nowrap">
                          <span
                            title={
                              watchLevel === 'Level 3'
                                ? 'Official Bulletin Mirror (USGS/NOAA) — mirrors active agency tsunami bulletin feeds'
                                : `Watch Tier: ${formatWatchLevelLabel(watchLevel)}`
                            }
                            className={`inline-block px-2 py-0.5 border text-[10px] uppercase tracking-wider tabular-nums ${getWatchLevelBadgeClasses(
                              watchLevel
                            )}`}
                          >
                            {formatWatchLevelLabel(watchLevel)}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3 text-[#9A9CA2] tabular-nums whitespace-nowrap">
                          {zone.shallow_swarm_count} quakes (
                          {zone.max_shallow_mag > 0
                            ? `Max M${zone.max_shallow_mag.toFixed(1)}`
                            : 'Max —'}
                          )
                        </td>
                        <td className="py-2.5 pr-3 text-right tabular-nums font-bold whitespace-nowrap">
                          <span
                            className={
                              zone.risk_score >= 65
                                ? 'text-[#FF4D1C]'
                                : zone.risk_score >= 40
                                ? 'text-[#E5A93C]'
                                : 'text-[#F2F2F0]'
                            }
                          >
                            {zone.risk_score} / 99
                          </span>
                        </td>
                        <td className="py-2.5 pr-3 text-right text-[#E5A93C] tabular-nums">
                          {formatCompactTravel(zone.eta_minutes)} to {zone.nearest_coast_name}
                        </td>
                        <td
                          className="py-2.5 text-right relative"
                          onMouseEnter={() => setHoveredZoneId(zone.id)}
                          onMouseLeave={() =>
                            setHoveredZoneId((curr) => (curr === zone.id ? null : curr))
                          }
                        >
                          <button
                            type="button"
                            onClick={() => toggleZoneExpanded(zone.id)}
                            className="inline-flex items-center justify-end gap-2 text-right cursor-pointer group"
                            title="Click to toggle all timezones"
                          >
                            <span className="px-1.5 py-0.5 border border-[#E5A93C]/40 bg-[#E5A93C]/10 text-[#E5A93C] text-[9px] font-bold uppercase tracking-wider">
                              IF RUPTURED NOW
                            </span>
                            <span className="text-[#F2F2F0] font-bold tabular-nums group-hover:text-[#FF4D1C] transition-colors whitespace-nowrap">
                              {formatArrivalTime(
                                ifRupturedArrivalMs,
                                selectedTimezone === 'ALL' ? 'LOCAL' : selectedTimezone,
                                zoneIana,
                                minuteNowMs
                              )}
                            </span>
                          </button>

                          {selectedTimezone !== 'ALL' && isHovered && !isExpanded && (
                            <div
                              className={`hidden lg:block absolute right-0 z-30 w-[560px] bg-[#0D0E10] border border-[#FF4D1C]/60 p-2.5 text-left pointer-events-none ${
                                idx < 2 ? 'top-full mt-1.5' : 'bottom-full mb-1.5'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 mb-1.5">
                                <span className="font-mono-numbers text-[9px] uppercase tracking-wider text-[#FF4D1C] font-bold">
                                  IF RUPTURED NOW · {zone.nearest_coast_name}
                                </span>
                                <span className="font-mono-numbers text-[9px] uppercase tracking-wider text-[#9A9CA2]">
                                  {formatWatchLevelLabel(watchLevel)}
                                </span>
                              </div>
                              <MultiTimezoneGrid
                                targetMs={ifRupturedArrivalMs}
                                targetIanaZone={zoneIana}
                                referenceMs={minuteNowMs}
                                compact
                              />
                            </div>
                          )}
                        </td>
                      </tr>

                      {(selectedTimezone === 'ALL' || isExpanded) && (
                        <tr className="bg-[#0D0E10]">
                          <td colSpan={6} className="px-3 py-2.5 border-t border-[#2A2D34]">
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono-numbers text-[10px] uppercase tracking-wider text-[#FF4D1C] font-bold">
                                  IF RUPTURED NOW · ALL TIMEZONES · {zone.nearest_coast_name}
                                </span>
                                <span
                                  className={`px-1.5 py-0.5 border text-[9px] uppercase tracking-wider ${getWatchLevelBadgeClasses(
                                    watchLevel
                                  )}`}
                                >
                                  {formatWatchLevelLabel(watchLevel)}
                                </span>
                              </div>
                              <span className="font-mono-numbers text-[10px] text-[#9A9CA2] tabular-nums">
                                Est. Travel {formatCompactTravel(zone.eta_minutes)} · Updates every 60s
                              </span>
                            </div>
                            <MultiTimezoneGrid
                              targetMs={ifRupturedArrivalMs}
                              targetIanaZone={zoneIana}
                              referenceMs={minuteNowMs}
                            />
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 4. PAST WATCHLIST (Completed / Ended Tsunamis & Natural Disasters) */}
      <div className="bg-[#0D0E10] border border-neutral-800 p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-neutral-800">
          <div className="flex flex-wrap items-baseline gap-3">
            <h2 className="font-headline text-[20px] text-[#F2F2F0] uppercase leading-none">
              PAST WATCHLIST
            </h2>
            <span className="font-mono-numbers text-[11px] text-[#9A9CA2]">
              Completed tsunamis &amp; cleared M6.8+ disasters
            </span>
          </div>

          <span
            className={`px-2.5 py-1 border font-mono-numbers text-[11px] font-bold uppercase tabular-nums ${
              pastWatchlist.length > 0
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
                : 'border-neutral-800 bg-[#181A1E] text-[#9A9CA2]'
            }`}
          >
            {pastWatchlist.length} Archived
          </span>
        </div>

        {pastWatchlist.length === 0 ? (
          <p className="font-mono-numbers text-[12px] text-[#9A9CA2]">
            No completed tsunamis archived yet. Once an active tsunami finishes all coastal arrivals or clears, it transfers here automatically.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse font-mono-numbers text-[12px]">
              <thead>
                <tr className="border-b border-neutral-800 text-[#9A9CA2] text-[10px] uppercase">
                  <th className="py-2 pr-3">Origin (IST · UTC)</th>
                  <th className="py-2 pr-3 text-right">Magnitude</th>
                  <th className="py-2 pr-3 text-right">Depth</th>
                  <th className="py-2 pr-3">Disaster / Region</th>
                  <th className="py-2 pr-3 text-right">Final Wave Arrival</th>
                  <th className="py-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800">
                {pastWatchlist.map((entry) => {
                  const arrivalClockMs = entry.finalArrivalMs ?? entry.firstArrivalMs;
                  const isExpanded = Boolean(expandedPastIds[entry.id]);
                  return (
                    <React.Fragment key={entry.id}>
                      <tr>
                        <td className="py-2.5 pr-3 tabular-nums text-[#9A9CA2] whitespace-nowrap">
                          {entry.originDisplay}
                        </td>
                        <td className="py-2.5 pr-3 text-right tabular-nums font-bold text-[#FF4D1C] whitespace-nowrap">
                          M{entry.magnitude.toFixed(1)}
                        </td>
                        <td className="py-2.5 pr-3 text-right tabular-nums text-[#9A9CA2] whitespace-nowrap">
                          {entry.depthKm.toFixed(1)} km
                        </td>
                        <td className="py-2.5 pr-3 text-[#F2F2F0]">
                          <span>{entry.title}</span>
                          {entry.sourceBasin && (
                            <span className="ml-2 text-[10px] text-[#9A9CA2] uppercase">
                              · {entry.sourceBasin}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 pr-3 text-right whitespace-nowrap">
                          {arrivalClockMs !== null ? (
                            <button
                              type="button"
                              onClick={() => togglePastExpanded(entry.id)}
                              className="inline-flex items-center justify-end gap-2 cursor-pointer group"
                              title="Click to inspect all arrival timezones"
                            >
                              <span className="text-[#9A9CA2]">{entry.nearestCity}</span>
                              <span className="text-[#E5A93C] font-bold tabular-nums group-hover:text-[#FF4D1C] transition-colors">
                                {formatArrivalTime(
                                  arrivalClockMs,
                                  selectedTimezone === 'ALL' ? 'LOCAL' : selectedTimezone,
                                  entry.nearestIanaZone,
                                  entry.originTimeMs
                                )}
                              </span>
                            </button>
                          ) : (
                            <span className="text-[#9A9CA2]">{entry.nearestCity}</span>
                          )}
                        </td>
                        <td className="py-2.5 text-right whitespace-nowrap">
                          <span className="inline-block px-2 py-0.5 border border-emerald-500/40 bg-emerald-500/10 text-emerald-400 text-[10px] font-bold uppercase">
                            {entry.statusLabel}
                          </span>
                        </td>
                      </tr>

                      {(selectedTimezone === 'ALL' || isExpanded) && arrivalClockMs !== null && (
                        <tr className="bg-[#181A1E]/50">
                          <td colSpan={6} className="px-3 py-2.5 border-t border-neutral-800">
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                              <span className="font-mono-numbers text-[10px] uppercase tracking-wider text-emerald-400 font-bold">
                                ARCHIVED ARRIVAL CLOCKS · {entry.nearestCity}
                              </span>
                              <span className="font-mono-numbers text-[10px] text-[#9A9CA2] tabular-nums">
                                {entry.stopsCount > 0 ? `${entry.stopsCount} coastal stations tracked` : 'Archived event'}
                              </span>
                            </div>
                            <MultiTimezoneGrid
                              targetMs={arrivalClockMs}
                              targetIanaZone={entry.nearestIanaZone}
                              referenceMs={entry.originTimeMs}
                            />
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 3. Live Track Record + Model Calibration (USGS Clarity Layer) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-4 bg-[#181A1E] border border-[#2A2D34] p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="font-headline text-[20px] text-[#F2F2F0] uppercase leading-none">
              TRACK RECORD
            </h2>
            <p className="font-mono-numbers text-[12px] text-[#9A9CA2]">
              {cumulativeQuakes.length > 0
                ? `${cumulativeQuakes.length} qualifying ${
                    cumulativeQuakes.length === 1 ? 'quake' : 'quakes'
                  } logged since today`
                : 'Starts counting from today on next M6.8+ shallow ocean quake'}
            </p>
          </div>
          <div className="font-mono-numbers text-[28px] font-bold text-[#F2F2F0] tabular-nums leading-none">
            {cumulativeQuakes.filter((q) => q.confirmed).length} / {cumulativeQuakes.length}
          </div>
        </div>

        <div className="lg:col-span-8 bg-[#0D0E10] border border-neutral-800 p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-neutral-800">
            <div>
              <h2 className="font-headline text-[20px] text-[#F2F2F0] uppercase leading-none">
                MODEL CALIBRATION (USGS CLARITY LAYER)
              </h2>
              <p className="font-mono-numbers text-[11px] text-[#9A9CA2] mt-1">
                Calibrated on USGS catalogs · Hourly refresh
              </p>
            </div>
            {modelValidation && extractValidationUpdatedDisplay(modelValidation) && (
              <span className="font-mono-numbers text-[11px] text-[#FF4D1C] tabular-nums">
                Updated {extractValidationUpdatedDisplay(modelValidation)}
              </span>
            )}
          </div>

          {!modelValidation ? (
            <p className="font-mono-numbers text-[12px] text-[#9A9CA2]">
              Awaiting hourly quake-data sync
            </p>
          ) : (
            <DynamicValidationEntries data={modelValidation} />
          )}
        </div>
      </div>
    </section>
  );
}
