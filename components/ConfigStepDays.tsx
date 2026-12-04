'use client';

import { DAY_LABELS_FULL, DAY_LABELS_SHORT } from '@/lib/schedule-engine';

interface ConfigStepDaysProps {
  openDays: boolean[];
  onToggleDay: (dayIndex: number) => void;
  onApplyPreset: (days: boolean[]) => void;
}

const PRESETS: { label: string; days: boolean[] }[] = [
  { label: 'Seg a Sex', days: [true, true, true, true, true, false, false] },
  { label: 'Seg a Sáb', days: [true, true, true, true, true, true, false] },
  { label: 'Todos os dias', days: [true, true, true, true, true, true, true] },
];

function arraysEqual(a: boolean[], b: boolean[]): boolean {
  return a.length === b.length && a.every((val, i) => val === b[i]);
}

export default function ConfigStepDays({
  openDays,
  onToggleDay,
  onApplyPreset,
}: ConfigStepDaysProps) {
  const openCount = openDays.filter(Boolean).length;

  return (
    <section
      id="dias"
      aria-labelledby="heading-dias"
      className="scroll-mt-20 py-8 border-t border-[#E5E2DA]"
    >
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
        <div>
          <h2
            id="heading-dias"
            className="font-display text-2xl font-semibold tracking-tight text-[#121820]"
          >
            1. Dias de funcionamento
          </h2>
          <p className="mt-0.5 text-sm text-[#57534E]">
            Marque os dias abertos{' '}
            <span className="font-mono tabular-nums text-[#18181B] font-medium">
              ({openCount}/7)
            </span>
          </p>
        </div>

        {/* Interactive preset segmented buttons */}
        <div
          role="group"
          aria-label="Atalhos de funcionamento"
          className="inline-flex items-center gap-1 p-1 bg-[#EFECE5] rounded-lg self-start sm:self-auto"
        >
          {PRESETS.map((preset) => {
            const isActive = arraysEqual(openDays, preset.days);
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => onApplyPreset(preset.days)}
                aria-pressed={isActive}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A7029] ${
                  isActive
                    ? 'bg-white text-[#121820] shadow-xs'
                    : 'text-[#57534E] hover:text-[#121820]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
        {DAY_LABELS_SHORT.map((shortLabel, idx) => {
          const isOpen = openDays[idx];
          return (
            <button
              key={shortLabel}
              type="button"
              onClick={() => onToggleDay(idx)}
              aria-pressed={isOpen}
              aria-label={`${DAY_LABELS_FULL[idx]}: ${isOpen ? 'Aberto' : 'Fechado'}`}
              className={`min-h-[68px] px-3 py-3 rounded-lg border text-left transition-all cursor-pointer flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A7029] ${
                isOpen
                  ? 'bg-[#121820] border-[#121820] text-[#F8F6F0] hover:bg-[#1C2532]'
                  : 'bg-white border-[#DDD8CE] text-[#78716C] hover:border-[#A8A29E] hover:text-[#18181B]'
              }`}
            >
              <span className="text-base font-semibold tracking-tight">{shortLabel}</span>
              <span
                className={`text-xs font-medium ${
                  isOpen ? 'text-[#D4AF5A]' : 'text-[#78716C]'
                }`}
              >
                {isOpen ? 'Aberto' : 'Fechado'}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
