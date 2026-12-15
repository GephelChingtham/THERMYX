/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import validationData from '../data/validation.json';
import regionsData from '../data/regions.json';
import { JargonTooltip, PlainWordsLine } from './JargonTooltip';
import type { RegionId } from '../App';

interface Props {
  selectedRegion: RegionId;
  onSelectRegion: (r: RegionId) => void;
  simpleView?: boolean;
}

export function ProofSection({
  selectedRegion,
  onSelectRegion,
  simpleView = false,
}: Props) {
  const regionVal =
    (validationData as any).byRegion?.[selectedRegion] || validationData;
  const activeRegionObj =
    regionsData.regions.find((r) => r.id === selectedRegion) ||
    regionsData.regions[0];

  const jumpBefore = regionVal.jumpBeforeFix;
  const jumpAfter = regionVal.jumpAfterFix;
  const burnedAreaShare =
    regionVal.burnedAreaMatchScore !== null &&
    regionVal.burnedAreaMatchScore !== undefined
      ? `${regionVal.burnedAreaMatchScore}%`
      : regionVal.burnedAreaStatus || 'Validation pending';

  return (
    <section
      id="proof"
      className="w-full py-14 sm:py-24 px-4 sm:px-6 max-w-[1400px] mx-auto border-t border-[#2A2D34]"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <span className="font-mono-numbers text-[11px] uppercase tracking-wider text-[#FF4D1C] block mb-1.5">
            06 // VALIDATION METRICS
          </span>
          <h2
            className={`font-headline leading-[0.94] text-[#F2F2F0] uppercase transition-all ${
              simpleView
                ? 'text-[clamp(28px,4.5vw,48px)]'
                : 'text-[clamp(36px,6vw,68px)]'
            }`}
          >
            BEFORE AND AFTER THE FIX.
          </h2>
          <PlainWordsLine
            text="We’re checking our fix against real burned-area maps. Not finished yet."
            simpleView={simpleView}
          />
        </div>

        {/* Region Switcher */}
        <div className="flex items-center gap-1 bg-[#181A1E] p-1 border border-[#2A2D34] overflow-x-auto no-scrollbar max-w-full">
          {regionsData.regions
            .filter((r: any) => r.isReady)
            .map((r: any) => (
              <button
                key={r.id}
                onClick={() => onSelectRegion(r.id as RegionId)}
                className={`min-h-[34px] px-3 py-1 text-[11px] font-mono-numbers uppercase transition-colors cursor-pointer flex-shrink-0 ${
                  r.id === selectedRegion
                    ? 'bg-[#FF4D1C] text-white font-bold'
                    : 'text-[#9A9CA2] hover:text-[#F2F2F0]'
                }`}
              >
                {r.name}
              </button>
            ))}
        </div>
      </div>

      <p className="text-[14px] sm:text-[15px] font-sans text-[#9A9CA2] mb-8">
        Measuring the 2012 camera shift in{' '}
        <strong className="text-[#F2F2F0]">
          {activeRegionObj.fullName || activeRegionObj.name}
        </strong>
        .
      </p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 mb-6">
        <div className="bg-[#181A1E] p-6 sm:p-7 border border-[#2A2D34] flex flex-col justify-between">
          <div className="font-mono-numbers text-[clamp(36px,5.5vw,60px)] font-bold text-[#9A9CA2] leading-none tracking-tight mb-5">
            {jumpBefore}
          </div>
          <div className="pt-4 border-t border-[#2A2D34]">
            <div className="text-[14px] font-sans font-semibold text-[#F2F2F0] flex items-center gap-1.5">
              <JargonTooltip term="Raw">
                <span>Jump before fix</span>
              </JargonTooltip>
            </div>
            <p className="text-[12px] font-sans text-[#9A9CA2] mt-1">
              How much raw fire counts jumped after the sharper 2012 satellite joined.
            </p>
          </div>
        </div>

        <div className="bg-[#181A1E] p-6 sm:p-7 border border-[#2A2D34] flex flex-col justify-between">
          <div className="font-mono-numbers text-[clamp(36px,5.5vw,60px)] font-bold text-[#FF4D1C] leading-none tracking-tight mb-5">
            {jumpAfter}
          </div>
          <div className="pt-4 border-t border-[#2A2D34]">
            <div className="text-[14px] font-sans font-semibold text-[#F2F2F0] flex items-center gap-1.5">
              <JargonTooltip term="Fixed">
                <span>Jump after fix</span>
              </JargonTooltip>
            </div>
            <p className="text-[12px] font-sans text-[#9A9CA2] mt-1">
              The remaining change after adjusting both satellites to the same standard.
            </p>
          </div>
        </div>

        <div className="bg-[#181A1E] p-6 sm:p-7 border border-[#2A2D34] flex flex-col justify-between">
          <div className="font-mono-numbers text-[clamp(24px,3.5vw,38px)] font-bold text-[#E5A93C] leading-tight tracking-tight mb-5">
            {burnedAreaShare}
          </div>
          <div className="pt-4 border-t border-[#2A2D34]">
            <div className="text-[14px] font-sans font-semibold text-[#F2F2F0]">
              Ground-truth burned area check
            </div>
            <p className="text-[12px] font-sans text-[#9A9CA2] mt-1">
              Comparing our adjusted counts against real mapped burn perimeters.
            </p>
          </div>
        </div>
      </div>

      <div className="text-[11px] font-mono-numbers text-[#9A9CA2]">
        Harmonized NASA FIRMS multi-sensor telemetry · Ground-truth perimeter audit in progress.
      </div>
    </section>
  );
}
