/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { Globe3D, GlobeMarker } from '@/components/ui/3d-globe';
import { JargonTooltip, PlainWordsLine } from './JargonTooltip';
import regionsData from '../data/regions.json';
import trendData from '../data/trend.json';
import type { RegionId } from '../App';

interface EmberlineHeroProps {
  selectedRegion: RegionId;
  onSelectRegion: (r: RegionId) => void;
  activeRegionName: string;
  activeDomain: 'wildfires' | 'tsunamis';
  onSelectDomain: (d: 'wildfires' | 'tsunamis') => void;
  simpleView: boolean;
  onToggleSimpleView: () => void;
  useMock?: boolean;
  onToggleMock?: () => void;
  updatedMinutesAgo?: number | null;
  isStale?: boolean;
  simulateStale?: boolean;
  onToggleSimulateStale?: () => void;
  onExploreClick: () => void;
  onMethodClick: () => void;
  onCaliforniaClick: () => void;
  onProofClick: () => void;
}

const halftoneSatelliteMarkers: (GlobeMarker & { regionId?: RegionId })[] = [
  {
    lat: 4.15,
    lng: 109.5,
    label: 'Malaysia: MODIS 1km & VIIRS 375m',
    sensorType: 'VIIRS',
    color: '#FF4D1C',
    isGlowing: true,
    regionId: 'malaysia',
  },
  {
    lat: 21.75,
    lng: 83.0,
    label: 'India: MODIS 1km & VIIRS 375m',
    sensorType: 'VIIRS',
    color: '#FF4D1C',
    isGlowing: true,
    regionId: 'india',
  },
  {
    lat: 39.865,
    lng: -121.235,
    label: 'California: VIIRS 375m Detection',
    sensorType: 'VIIRS',
    color: '#E5A93C',
    regionId: 'california_west_us',
  },
  {
    lat: 37.865,
    lng: -119.538,
    label: 'California (Sierra Nevada): Active Glow',
    sensorType: 'VIIRS',
    color: '#FF4D1C',
    isGlowing: true,
    regionId: 'california_west_us',
  },
  {
    lat: 36.7783,
    lng: -119.4179,
    label: 'California (Central Valley): MODIS 1km Grid',
    sensorType: 'MODIS',
    color: '#FF4D1C',
    regionId: 'california_west_us',
  },
  {
    lat: -5.421,
    lng: -56.882,
    label: 'Amazon Basin: MODIS 1km Grid',
    sensorType: 'MODIS',
    color: '#FF4D1C',
    regionId: 'amazon',
  },
  {
    lat: -12.21,
    lng: -55.45,
    label: 'Amazon: VIIRS 375m Pixel',
    sensorType: 'VIIRS',
    color: '#E5A93C',
    regionId: 'amazon',
  },
  {
    lat: -33.712,
    lng: 150.311,
    label: 'Australia: MODIS 1km Grid',
    sensorType: 'MODIS',
    color: '#FF4D1C',
    regionId: 'australia',
  },
  {
    lat: -28.5,
    lng: 152.1,
    label: 'Australia: VIIRS 375m Detection',
    sensorType: 'VIIRS',
    color: '#E5A93C',
    regionId: 'australia',
  },
  {
    lat: 53.5461,
    lng: -113.4938,
    label: 'Canada Boreal: VIIRS 375m Detection',
    sensorType: 'VIIRS',
    color: '#E5A93C',
    regionId: 'canada_boreal',
  },
  {
    lat: 58.2,
    lng: -115.0,
    label: 'Canada Boreal: MODIS 1km Grid',
    sensorType: 'MODIS',
    color: '#FF4D1C',
    regionId: 'canada_boreal',
  },
];

export function EmberlineHero({
  selectedRegion,
  onSelectRegion,
  activeRegionName,
  activeDomain,
  onSelectDomain,
  simpleView,
  onToggleSimpleView,
  useMock = false,
  onToggleMock,
  updatedMinutesAgo = null,
  isStale = false,
  simulateStale = false,
  onToggleSimulateStale,
  onExploreClick,
  onMethodClick,
  onCaliforniaClick,
  onProofClick,
}: EmberlineHeroProps) {
  const [hoveredMarker, setHoveredMarker] = useState<GlobeMarker | null>(null);

  const handleMarkerClick = (marker: GlobeMarker) => {
    const match = halftoneSatelliteMarkers.find(
      (m) => m.lat === marker.lat && m.lng === marker.lng
    );
    if (match?.regionId) {
      onSelectRegion(match.regionId);
      onCaliforniaClick();
    } else {
      onExploreClick();
    }
  };

  return (
    <section className="w-full pt-4 pb-14 sm:pb-24 px-4 sm:px-6 max-w-[1400px] mx-auto">
      {/* Top Minimal Header */}
      <header className="flex flex-col gap-3 pb-4 mb-10 sm:mb-16 border-b border-[#2A2D34]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Brand + Domain Switcher */}
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="flex items-center gap-2.5">
              <div className="w-2.5 h-2.5 bg-[#FF4D1C]" aria-hidden="true" />
              <span className="font-headline text-[24px] sm:text-[26px] tracking-[0.04em] text-[#F2F2F0] leading-none uppercase">
                THERMYX
              </span>
            </div>

            <div
              role="tablist"
              aria-label="Hazard Telemetry Mode"
              className="flex items-center bg-[#181A1E] p-1 border border-[#2A2D34]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeDomain === 'wildfires'}
                onClick={() => onSelectDomain('wildfires')}
                className={`min-h-[32px] px-3 py-1 text-[11px] font-mono-numbers uppercase tracking-wider transition-colors cursor-pointer ${
                  activeDomain === 'wildfires'
                    ? 'bg-[#FF4D1C] text-white font-bold'
                    : 'text-[#9A9CA2] hover:text-[#F2F2F0]'
                }`}
              >
                WILDFIRES
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeDomain === 'tsunamis'}
                onClick={() => onSelectDomain('tsunamis')}
                className={`min-h-[32px] px-3 py-1 text-[11px] font-mono-numbers uppercase tracking-wider transition-colors cursor-pointer ${
                  activeDomain === 'tsunamis'
                    ? 'bg-[#FF4D1C] text-white font-bold'
                    : 'text-[#9A9CA2] hover:text-[#F2F2F0]'
                }`}
              >
                TSUNAMIS
              </button>
            </div>
          </div>

          {/* Center Nav Links (Desktop) */}
          <nav className="hidden lg:flex items-center gap-1 bg-[#181A1E] px-2 py-1 border border-[#2A2D34] text-[12px] font-mono-numbers uppercase text-[#9A9CA2]">
            <button
              onClick={onMethodClick}
              className="px-3 py-1 text-[#F2F2F0] hover:bg-[#0D0E10] transition-colors cursor-pointer"
            >
              The Problem
            </button>
            <button
              onClick={onExploreClick}
              className="px-3 py-1 text-[#F2F2F0] hover:bg-[#0D0E10] transition-colors cursor-pointer"
            >
              The Fix
            </button>
            <button
              onClick={onCaliforniaClick}
              className="px-3 py-1 text-[#F2F2F0] hover:bg-[#0D0E10] transition-colors cursor-pointer"
            >
              {activeRegionName}
            </button>
            <button
              onClick={onProofClick}
              className="px-3 py-1 text-[#F2F2F0] hover:bg-[#0D0E10] transition-colors cursor-pointer"
            >
              Proof
            </button>
          </nav>

          {/* Header Controls: Updated Indicator + LIVE/MOCK Toggle + Dev Stale Toggle + Simple View */}
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`font-mono-numbers text-[11px] tabular-nums mr-1 ${
                isStale ? 'text-[#E5A93C] font-bold' : 'text-[#9A9CA2]'
              }`}
            >
              {updatedMinutesAgo !== null
                ? `Updated ${updatedMinutesAgo} min ago`
                : 'Syncing feed...'}
            </span>

            {onToggleMock && (
              <button
                type="button"
                onClick={onToggleMock}
                aria-pressed={useMock}
                title={
                  useMock
                    ? 'Using mockWatch.json fixture — click for live feed'
                    : 'Using live feed — click to switch to mockWatch.json'
                }
                className="min-h-[38px] inline-flex items-center bg-[#181A1E] border border-[#2A2D34] p-0.5 font-mono-numbers text-[10px] uppercase tracking-wider cursor-pointer"
              >
                <span
                  className={`px-2 py-1.5 transition-colors flex items-center gap-1.5 ${
                    !useMock
                      ? 'bg-emerald-500/20 text-emerald-400 font-bold'
                      : 'text-[#9A9CA2] hover:text-[#F2F2F0]'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 ${
                      !useMock ? 'bg-emerald-400' : 'bg-[#9A9CA2]/50'
                    }`}
                  />
                  LIVE
                </span>
                <span
                  className={`px-2 py-1.5 transition-colors ${
                    useMock
                      ? 'bg-[#E5A93C] text-[#0D0E10] font-bold'
                      : 'text-[#9A9CA2] hover:text-[#F2F2F0]'
                  }`}
                >
                  MOCK
                </span>
              </button>
            )}

            {import.meta.env.DEV && onToggleSimulateStale && (
              <button
                type="button"
                onClick={onToggleSimulateStale}
                aria-pressed={simulateStale}
                className={`min-h-[38px] px-2.5 py-1.5 border font-mono-numbers text-[10px] uppercase tracking-wider transition-colors cursor-pointer ${
                  simulateStale
                    ? 'bg-[#FF4D1C] text-white border-[#FF4D1C] font-bold'
                    : 'bg-[#181A1E] text-[#9A9CA2] border-[#2A2D34] hover:text-[#F2F2F0]'
                }`}
              >
                Simulate &gt;3h Stale
              </button>
            )}

            <button
              type="button"
              onClick={onToggleSimpleView}
              aria-pressed={simpleView}
              className={`min-h-[38px] px-3.5 py-1.5 text-[11px] font-mono-numbers uppercase tracking-wider border transition-colors cursor-pointer flex items-center gap-2 ${
                simpleView
                  ? 'bg-[#FF4D1C] text-white border-[#FF4D1C] font-bold'
                  : 'bg-[#181A1E] text-[#9A9CA2] border-[#2A2D34] hover:text-[#F2F2F0]'
              }`}
            >
              <span
                className={`w-2 h-2 ${
                  simpleView ? 'bg-white' : 'bg-[#9A9CA2]'
                }`}
              />
              <span>Simple view {simpleView ? 'On' : 'Off'}</span>
            </button>
          </div>
        </div>

        {/* Region Bar */}
        <div className="flex items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full py-0.5">
            <span className="text-[11px] font-mono-numbers uppercase text-[#9A9CA2] mr-1 flex-shrink-0">
              REGION //
            </span>
            {regionsData.regions.map((r: any) => {
              const active = r.id === selectedRegion;
              const isReady = r.isReady;
              return (
                <button
                  key={r.id}
                  onClick={() => isReady && onSelectRegion(r.id as RegionId)}
                  disabled={!isReady}
                  title={!isReady ? 'Coming soon.' : r.fullName}
                  className={`min-h-[34px] px-3 py-1 text-[11px] font-mono-numbers uppercase tracking-wider border transition-colors flex-shrink-0 ${
                    active
                      ? 'bg-[#FF4D1C] text-white border-[#FF4D1C] font-bold cursor-pointer'
                      : isReady
                      ? 'bg-[#181A1E] text-[#9A9CA2] hover:text-[#F2F2F0] border-[#2A2D34] cursor-pointer'
                      : 'bg-[#181A1E]/40 text-[#9A9CA2]/40 border-[#2A2D34]/40 cursor-not-allowed'
                  }`}
                >
                  {r.name}
                  {!isReady && <span className="ml-1 text-[9px]">(Coming soon.)</span>}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div className="lg:col-span-6 flex flex-col justify-center">
          <div className="mb-2 font-mono-numbers text-[11px] uppercase tracking-wider text-[#FF4D1C]">
            01 // IGNITION &amp; SENSOR CALIBRATION
          </div>
          <div className="mb-4">
            <h1
              className={`font-headline leading-[0.94] tracking-[0.02em] text-[#F2F2F0] uppercase transition-all ${
                simpleView
                  ? 'text-[clamp(34px,6vw,64px)]'
                  : 'text-[clamp(44px,8vw,88px)]'
              }`}
            >
              20 YEARS OF WILDFIRES.
            </h1>
            <h1
              className={`font-headline leading-[0.94] tracking-[0.02em] text-[#FF4D1C] uppercase transition-all ${
                simpleView
                  ? 'text-[clamp(34px,6vw,64px)]'
                  : 'text-[clamp(44px,8vw,88px)]'
              }`}
            >
              ONE TIMELINE.
            </h1>

            <PlainWordsLine
              text="Satellites made it look like fires jumped in 2012. They didn’t. The camera got better."
              simpleView={simpleView}
              className="mt-3"
            />
          </div>

          <p className="text-[14px] sm:text-[16px] font-sans text-[#9A9CA2] mb-7 leading-relaxed max-w-xl">
            Merging NASA’s{' '}
            <JargonTooltip term="MODIS">
              <span className="text-[#F2F2F0]">MODIS</span>
            </JargonTooltip>{' '}
            and{' '}
            <JargonTooltip term="VIIRS">
              <span className="text-[#F2F2F0]">VIIRS</span>
            </JargonTooltip>{' '}
            <JargonTooltip term="Detection">
              <span className="text-[#F2F2F0]">detections</span>
            </JargonTooltip>{' '}
            into one continuous record across {regionsData.regions.filter((r: any) => r.isReady).length} global fire regions (including India).
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={onExploreClick}
              className="min-h-[44px] bg-[#FF4D1C] text-white hover:bg-[#e04317] text-[12px] sm:text-[13px] font-mono-numbers font-bold uppercase tracking-[0.06em] py-3 px-7 border border-[#FF4D1C] transition-colors cursor-pointer"
            >
              Explore the Fix
            </button>
            <button
              onClick={onMethodClick}
              className="min-h-[44px] bg-[#181A1E] text-[#F2F2F0] hover:bg-[#22252A] border border-[#2A2D34] text-[12px] sm:text-[13px] font-mono-numbers uppercase tracking-[0.04em] py-3 px-6 transition-colors cursor-pointer"
            >
              See the 2012 Jump
            </button>
          </div>
        </div>

        {/* Right Column: Interactive Globe */}
        <div className="lg:col-span-6">
          <div className="bg-[#181A1E] p-5 sm:p-6 border border-[#2A2D34] relative flex flex-col items-center">
            <div className="w-full h-[280px] sm:h-[380px] relative flex items-center justify-center bg-[#0D0E10] border border-[#2A2D34]">
              <Globe3D
                markers={halftoneSatelliteMarkers}
                showZoomControls={true}
                config={{
                  radius: 2.15,
                  bumpScale: 0.05,
                  autoRotateSpeed: 0.35,
                  enableZoom: true,
                  minDistance: 3.2,
                  maxDistance: 12.0,
                  enablePan: false,
                  showAtmosphere: false,
                  showWireframe: false,
                  backgroundColor: null,
                }}
                className="w-full h-full cursor-grab active:cursor-grabbing"
                onMarkerClick={handleMarkerClick}
                onMarkerHover={setHoveredMarker}
              />

              {hoveredMarker && (
                <div className="absolute bottom-2 left-2 right-2 sm:right-auto bg-[#0D0E10] border border-[#2A2D34] px-3 py-1.5 pointer-events-none z-20 flex items-center gap-2 truncate">
                  <span className="font-mono-numbers text-[10px] uppercase font-bold text-[#FF4D1C] flex-shrink-0">
                    {hoveredMarker.sensorType === 'MODIS' ? 'MODIS 1km' : 'VIIRS 375m'}
                  </span>
                  <span className="text-[11px] font-sans font-medium text-[#F2F2F0] truncate">
                    {hoveredMarker.label}
                  </span>
                </div>
              )}
            </div>

            <div className="w-full pt-4 mt-4 border-t border-[#2A2D34] flex flex-wrap items-center justify-between gap-3 text-[11px] sm:text-[12px] font-mono-numbers text-[#9A9CA2] z-10">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 bg-[#FF4D1C] inline-block" />
                  <span className="text-[#F2F2F0] flex items-center gap-1">
                    Older:
                    <JargonTooltip term="MODIS">
                      <span className="font-semibold text-white">MODIS (1 km)</span>
                    </JargonTooltip>
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 bg-[#E5A93C] inline-block" />
                  <span className="text-[#F2F2F0] flex items-center gap-1">
                    Newer:
                    <JargonTooltip term="VIIRS">
                      <span className="font-semibold text-white">VIIRS (375 m)</span>
                    </JargonTooltip>
                  </span>
                </div>
              </div>
              <div className="text-[11px] text-[#9A9CA2]">
                {trendData.sensorPixelAreaRatio}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
