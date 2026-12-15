/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { EmberlineHero } from './components/EmberlineHero';
import { PlainWordsStrip } from './components/PlainWordsStrip';
import { TheProblemSection } from './components/TheProblemSection';
import { TheFixSection } from './components/TheFixSection';
import { CaliforniaSection } from './components/CaliforniaSection';
import { ProofSection } from './components/ProofSection';
import { TsunamiMonitor } from './components/TsunamiMonitor';
import { Footer } from './components/Footer';
import { useThermyxData } from './hooks/useThermyxData';
import regionsData from './data/regions.json';

export type RegionId =
  | 'california_west_us'
  | 'amazon'
  | 'australia'
  | 'canada_boreal'
  | 'india'
  | 'malaysia'
  | 'central_southern_africa';

export type DashboardDomain = 'wildfires' | 'tsunamis';

export default function App() {
  const [selectedRegion, setSelectedRegion] = useState<RegionId>('california_west_us');
  const [activeDomain, setActiveDomain] = useState<DashboardDomain>('wildfires');
  const [simpleView, setSimpleView] = useState<boolean>(false);
  const thermyx = useThermyxData();

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const activeRegionObj =
    regionsData.regions.find((r) => r.id === selectedRegion) ||
    regionsData.regions[0];

  return (
    <div
      className={`min-h-screen bg-[#0D0E10] text-[#F2F2F0] flex flex-col font-sans antialiased selection:bg-[#FF4D1C] selection:text-white ${
        thermyx.isStale ? 'pt-9' : ''
      }`}
    >
      {thermyx.isStale && (
        <div
          role="alert"
          className="fixed top-0 left-0 right-0 z-50 bg-[#FF4D1C] text-white border-b border-[#0D0E10] px-4 py-2 text-center font-mono-numbers text-[12px] font-bold uppercase tracking-wider"
        >
          Data stale (&gt;3h old) — GitHub Actions scheduler delayed.
        </div>
      )}

      <main
        className={`flex-1 w-full transition-all ${
          thermyx.isStale ? 'grayscale opacity-60' : ''
        }`}
      >
        {activeDomain === 'wildfires' ? (
          <>
            {/* Section 1: Hero */}
            <EmberlineHero
              selectedRegion={selectedRegion}
              onSelectRegion={setSelectedRegion}
              activeRegionName={activeRegionObj.name}
              activeDomain={activeDomain}
              onSelectDomain={setActiveDomain}
              simpleView={simpleView}
              onToggleSimpleView={() => setSimpleView((prev) => !prev)}
              useMock={thermyx.useMock}
              onToggleMock={thermyx.toggleUseMock}
              updatedMinutesAgo={thermyx.updatedMinutesAgo}
              isStale={thermyx.isStale}
              simulateStale={thermyx.simulateStale}
              onToggleSimulateStale={thermyx.toggleSimulateStale}
              onExploreClick={() => scrollTo('the-fix')}
              onMethodClick={() => scrollTo('the-problem')}
              onCaliforniaClick={() => scrollTo('california')}
              onProofClick={() => scrollTo('proof')}
            />

            {/* Slim Strip: In plain words */}
            <PlainWordsStrip simpleView={simpleView} />

            {/* Section 2: The Problem */}
            <TheProblemSection
              selectedRegion={selectedRegion}
              onSelectRegion={setSelectedRegion}
              simpleView={simpleView}
            />

            {/* Section 3: The Fix */}
            <TheFixSection
              selectedRegion={selectedRegion}
              onSelectRegion={setSelectedRegion}
              simpleView={simpleView}
            />

            {/* Section 4: Daily Fire Archive */}
            <CaliforniaSection
              selectedRegion={selectedRegion}
              onSelectRegion={setSelectedRegion}
              simpleView={simpleView}
            />

            {/* Section 5: Proof */}
            <ProofSection
              selectedRegion={selectedRegion}
              onSelectRegion={setSelectedRegion}
              simpleView={simpleView}
            />
          </>
        ) : (
          <>
            {/* Tsunami View Top Header */}
            <div className="w-full pt-4 px-4 sm:px-6 max-w-[1400px] mx-auto">
              <header className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#2A2D34]">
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
                      aria-selected={false}
                      onClick={() => setActiveDomain('wildfires')}
                      className="min-h-[32px] px-3 py-1 text-[11px] font-mono-numbers uppercase tracking-wider text-[#9A9CA2] hover:text-[#F2F2F0] transition-colors cursor-pointer"
                    >
                      WILDFIRES
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={true}
                      onClick={() => setActiveDomain('tsunamis')}
                      className="min-h-[32px] px-3 py-1 text-[11px] font-mono-numbers uppercase tracking-wider bg-[#FF4D1C] text-white font-bold transition-colors cursor-pointer"
                    >
                      TSUNAMIS
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={`font-mono-numbers text-[11px] tabular-nums ${
                      thermyx.isStale ? 'text-[#E5A93C] font-bold' : 'text-[#9A9CA2]'
                    }`}
                  >
                    {thermyx.updatedMinutesAgo !== null
                      ? `Updated ${thermyx.updatedMinutesAgo} min ago`
                      : 'Syncing feed...'}
                  </span>

                  <button
                    type="button"
                    onClick={thermyx.toggleUseMock}
                    aria-pressed={thermyx.useMock}
                    title={
                      thermyx.useMock
                        ? 'Using mockWatch.json fixture — click for live feed'
                        : 'Using live feed — click to switch to mockWatch.json'
                    }
                    className="inline-flex items-center bg-[#181A1E] border border-[#2A2D34] p-0.5 font-mono-numbers text-[10px] uppercase tracking-wider cursor-pointer"
                  >
                    <span
                      className={`px-2 py-1 transition-colors flex items-center gap-1.5 ${
                        !thermyx.useMock
                          ? 'bg-emerald-500/20 text-emerald-400 font-bold'
                          : 'text-[#9A9CA2] hover:text-[#F2F2F0]'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 ${
                          !thermyx.useMock ? 'bg-emerald-400' : 'bg-[#9A9CA2]/50'
                        }`}
                      />
                      LIVE
                    </span>
                    <span
                      className={`px-2 py-1 transition-colors ${
                        thermyx.useMock
                          ? 'bg-[#E5A93C] text-[#0D0E10] font-bold'
                          : 'text-[#9A9CA2] hover:text-[#F2F2F0]'
                      }`}
                    >
                      MOCK
                    </span>
                  </button>

                  {import.meta.env.DEV && (
                    <button
                      type="button"
                      onClick={thermyx.toggleSimulateStale}
                      aria-pressed={thermyx.simulateStale}
                      className={`min-h-[30px] px-2.5 py-1 border font-mono-numbers text-[10px] uppercase tracking-wider transition-colors cursor-pointer ${
                        thermyx.simulateStale
                          ? 'bg-[#FF4D1C] text-white border-[#FF4D1C] font-bold'
                          : 'bg-[#181A1E] text-[#9A9CA2] border-[#2A2D34] hover:text-[#F2F2F0]'
                      }`}
                    >
                      Simulate &gt;3h Stale
                    </button>
                  )}

                  <span className="hidden md:inline text-[11px] font-mono-numbers uppercase text-[#9A9CA2] tracking-wider">
                    LIVE OCEAN &amp; EARTHQUAKE TRACKER
                  </span>
                </div>
              </header>
            </div>

            <TsunamiMonitor thermyx={thermyx} />
          </>
        )}
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
