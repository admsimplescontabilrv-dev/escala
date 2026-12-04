'use client';

import { AlertTriangle, Plus, Trash2, X } from 'lucide-react';
import {
  DAY_LABELS_SHORT,
  ShiftConfig,
  ShiftExitValidation,
  calculateShiftMetrics,
  computePreviewIntervalWindow,
  formatDuration,
  getShiftIntervalMinutes,
} from '@/lib/schedule-engine';

interface ConfigStepShiftsProps {
  openDays: boolean[];
  shifts: ShiftConfig[];
  lunchDurationMinutes: number;
  lunchAfterMinutes: number;
  weeklyLimitHours: number;
  blockedExits: Record<string, ShiftExitValidation>;
  onUpdateShift: (shiftId: string, updater: (shift: ShiftConfig) => ShiftConfig) => void;
  onChangeShiftStartTime: (shiftId: string, startTime: string) => void;
  onChangeShiftEndTime: (shiftId: string, endTime: string) => void;
  onApplyBlockedSuggestion: (shiftId: string, action: 'start' | 'end' | 'interval') => void;
  onDismissBlockedExit: (shiftId: string) => void;
  onAddShift: () => void;
  onRemoveShift: (shiftId: string) => void;
  onChangeLunchDuration: (minutes: number) => void;
  onChangeLunchAfter: (minutes: number) => void;
  onChangeWeeklyLimit: (hours: number) => void;
  onToggleDay: (dayIndex: number) => void;
  onAutoFitShiftsToLimit: () => void;
}

const INTERVAL_DURATION_OPTIONS = [
  { value: 0, label: 'Sem intervalo' },
  { value: 15, label: '15 min' },
  { value: 30, label: '30 min' },
  { value: 60, label: '1h00' },
  { value: 90, label: '1h30' },
  { value: 120, label: '2h00' },
];

const INTERVAL_AFTER_OPTIONS = [
  { value: 120, label: '2h00 de trabalho' },
  { value: 150, label: '2h30 de trabalho' },
  { value: 180, label: '3h00 de trabalho' },
  { value: 210, label: '3h30 de trabalho' },
  { value: 240, label: '4h00 de trabalho' },
  { value: 270, label: '4h30 de trabalho' },
  { value: 300, label: '5h00 de trabalho' },
];

const WEEKLY_LIMIT_OPTIONS = [
  { value: 42, label: '42h', sub: 'Dez/2026' },
  { value: 40, label: '40h', sub: 'Dez/2027' },
  { value: 44, label: '44h', sub: 'Atual' },
];

export default function ConfigStepShifts({
  openDays,
  shifts,
  lunchDurationMinutes,
  lunchAfterMinutes,
  weeklyLimitHours,
  blockedExits,
  onUpdateShift,
  onChangeShiftStartTime,
  onChangeShiftEndTime,
  onApplyBlockedSuggestion,
  onDismissBlockedExit,
  onAddShift,
  onRemoveShift,
  onChangeLunchDuration,
  onChangeLunchAfter,
  onChangeWeeklyLimit,
  onToggleDay,
  onAutoFitShiftsToLimit,
}: ConfigStepShiftsProps) {
  const intervalOptions = INTERVAL_DURATION_OPTIONS.some(
    (opt) => opt.value === lunchDurationMinutes
  )
    ? INTERVAL_DURATION_OPTIONS
    : [
        ...INTERVAL_DURATION_OPTIONS,
        { value: lunchDurationMinutes, label: formatDuration(lunchDurationMinutes) },
      ].sort((a, b) => a.value - b.value);

  const anyShiftExceedsLimit = shifts.some((sh) => {
    const m = calculateShiftMetrics(sh, getShiftIntervalMinutes(sh, lunchDurationMinutes));
    return m.fiveDayWorkedMinutes > weeklyLimitHours * 60;
  });

  return (
    <section
      id="turnos"
      aria-labelledby="heading-turnos"
      className="scroll-mt-20 py-8 border-t border-[#E5E2DA]"
    >
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-5">
        <div>
          <h2
            id="heading-turnos"
            className="font-display text-2xl font-semibold tracking-tight text-[#121820]"
          >
            2. Turnos
          </h2>
          <p className="mt-0.5 text-sm text-[#57534E]">
            Defina o intervalo e a entrada; a saída é calculada automaticamente dentro do limite semanal.
          </p>
        </div>

        <button
          type="button"
          onClick={onAddShift}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#121820] bg-white border border-[#D4CFC4] hover:border-[#121820] rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A7029]"
        >
          <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Adicionar turno</span>
        </button>
      </div>

      {/* Global shift rules */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 sm:p-5 bg-white border border-[#E5E2DA] rounded-xl mb-5">
        <div>
          <label
            htmlFor="select-interval-duration"
            className="block text-xs font-semibold text-[#57534E] mb-1.5"
          >
            Tempo de intervalo
          </label>
          <select
            id="select-interval-duration"
            value={lunchDurationMinutes}
            onChange={(e) => onChangeLunchDuration(Number(e.target.value))}
            className="w-full h-10 px-3 text-sm font-medium text-[#18181B] bg-[#FAF9F6] border border-[#DDD8CE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9A7029]"
          >
            {intervalOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="select-interval-after"
            className="block text-xs font-semibold text-[#57534E] mb-1.5"
          >
            Intervalo após
          </label>
          <select
            id="select-interval-after"
            value={lunchAfterMinutes}
            onChange={(e) => onChangeLunchAfter(Number(e.target.value))}
            className="w-full h-10 px-3 text-sm font-medium text-[#18181B] bg-[#FAF9F6] border border-[#DDD8CE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9A7029]"
          >
            {INTERVAL_AFTER_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <span className="block text-xs font-semibold text-[#57534E] mb-1.5">
            Limite semanal
          </span>
          <div
            role="group"
            aria-label="Limite de horas por semana"
            className="grid grid-cols-3 gap-1 p-1 bg-[#EFECE5] rounded-lg h-10"
          >
            {WEEKLY_LIMIT_OPTIONS.map((opt) => {
              const isActive = weeklyLimitHours === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChangeWeeklyLimit(opt.value)}
                  aria-pressed={isActive}
                  className={`flex items-center justify-center gap-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A7029] ${
                    isActive
                      ? 'bg-[#121820] text-[#F8F6F0]'
                      : 'text-[#57534E] hover:text-[#121820]'
                  }`}
                >
                  <span className="font-mono tabular-nums">{opt.label}</span>
                  <span
                    className={`hidden xl:inline font-normal ${
                      isActive ? 'text-[#D4AF5A]' : 'text-[#78716C]'
                    }`}
                  >
                    {opt.sub}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {anyShiftExceedsLimit && (
        <div className="mb-5 px-4 py-3 bg-[#FFFBEB] border border-[#F59E0B]/40 rounded-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <p className="text-sm text-[#78350F]">
            Turno acima de{' '}
            <strong className="font-mono tabular-nums">{weeklyLimitHours}h</strong> em 5 dias.
          </p>
          <button
            type="button"
            onClick={onAutoFitShiftsToLimit}
            className="px-3.5 py-1.5 text-xs font-semibold text-[#121820] bg-[#D4AF5A] hover:bg-[#E0BE70] rounded-md transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A7029]"
          >
            Ajustar saída para {weeklyLimitHours}h
          </button>
        </div>
      )}

      {/* Individual shift cards or clean empty state */}
      {shifts.length === 0 ? (
        <div className="p-6 bg-white border border-dashed border-[#D4CFC4] rounded-xl text-center">
          <p className="text-sm text-[#57534E] mb-3">Nenhum turno cadastrado.</p>
          <button
            type="button"
            onClick={onAddShift}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#F8F6F0] bg-[#121820] hover:bg-[#1E2736] rounded-lg transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Adicionar primeiro turno</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {shifts.map((shift, shiftIdx) => {
            const shiftInterval = getShiftIntervalMinutes(shift, lunchDurationMinutes);
            const metrics = calculateShiftMetrics(shift, shiftInterval);
            const hasTimes = Boolean(shift.startTime.trim() && shift.endTime.trim());
            const exceedsLimit = hasTimes && metrics.fiveDayWorkedMinutes > weeklyLimitHours * 60;
            const intervalPreview = hasTimes
              ? computePreviewIntervalWindow(
                  shift.startTime,
                  shift.endTime,
                  shiftInterval,
                  lunchAfterMinutes
                )
              : null;
            const blockedExit = blockedExits[shift.id];
            const weeklyShiftSlots = shift.staffNeeded.reduce(
              (sum, val, d) => sum + (openDays[d] ? Math.max(0, val) : 0),
              0
            );

            return (
              <div
                key={shift.id}
                className="p-4 sm:p-5 bg-white border border-[#E5E2DA] rounded-xl"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#EFECE5]">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1 max-w-2xl">
                    <div>
                      <label
                        htmlFor={`shift-name-${shift.id}`}
                        className="block text-xs font-medium text-[#57534E] mb-1"
                      >
                        Turno {shiftIdx + 1}
                      </label>
                      <input
                        id={`shift-name-${shift.id}`}
                        type="text"
                        value={shift.name}
                        placeholder="Ex.: Manhã, Tarde"
                        onChange={(e) =>
                          onUpdateShift(shift.id, (s) => ({ ...s, name: e.target.value }))
                        }
                        className="w-full h-10 px-3 text-sm font-semibold text-[#18181B] bg-[#FAF9F6] border border-[#DDD8CE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9A7029]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`shift-start-${shift.id}`}
                        className="block text-xs font-medium text-[#57534E] mb-1"
                      >
                        Entrada
                      </label>
                      <input
                        id={`shift-start-${shift.id}`}
                        type="time"
                        value={shift.startTime}
                        onChange={(e) => onChangeShiftStartTime(shift.id, e.target.value)}
                        className="w-full h-10 px-3 text-sm font-mono tabular-nums text-[#18181B] bg-[#FAF9F6] border border-[#DDD8CE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9A7029]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`shift-end-${shift.id}`}
                        className="block text-xs font-medium text-[#57534E] mb-1"
                      >
                        Saída{' '}
                        <span className="font-normal text-[#78716C]">(automática)</span>
                      </label>
                      <input
                        id={`shift-end-${shift.id}`}
                        type="time"
                        value={shift.endTime}
                        onChange={(e) => onChangeShiftEndTime(shift.id, e.target.value)}
                        className={`w-full h-10 px-3 text-sm font-mono tabular-nums text-[#18181B] bg-[#FAF9F6] border rounded-lg focus:outline-none focus:ring-2 ${
                          blockedExit
                            ? 'border-[#DC2626] focus:ring-[#DC2626]'
                            : 'border-[#DDD8CE] focus:ring-[#9A7029]'
                        }`}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between lg:justify-end gap-4">
                    {hasTimes ? (
                      <div className="text-xs text-[#57534E] flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="font-mono tabular-nums font-semibold text-[#18181B]">
                          {formatDuration(metrics.workedMinutes)}/dia
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`font-mono tabular-nums font-semibold ${
                            exceedsLimit ? 'text-[#B45309]' : 'text-[#15803D]'
                          }`}
                        >
                          {formatDuration(metrics.fiveDayWorkedMinutes)}/5d
                        </span>
                        {intervalPreview && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              Int. {intervalPreview.start}–{intervalPreview.end} (
                              {formatDuration(shiftInterval)})
                            </span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {weeklyShiftSlots} vagas/sem
                        </span>
                      </div>
                    ) : (
                      <p className="text-xs text-[#78716C]">
                        Informe a entrada para calcular a saída automaticamente.
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={() => onRemoveShift(shift.id)}
                      aria-label={`Remover turno ${shift.name || shiftIdx + 1}`}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#78716C] hover:text-[#B91C1C] hover:bg-[#FEF2F2] rounded-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C]"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Remover</span>
                    </button>
                  </div>
                </div>

                {/* Blocked exit-time alert with 1-click suggestions */}
                {blockedExit && (
                  <div
                    role="alert"
                    className="mt-4 p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#7F1D1D]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5">
                        <AlertTriangle
                          className="w-4 h-4 mt-0.5 text-[#B91C1C] shrink-0"
                          aria-hidden="true"
                        />
                        <div className="text-sm">
                          <p className="font-semibold">
                            Horário bloqueado: saída às{' '}
                            <span className="font-mono tabular-nums">
                              {blockedExit.attemptedEndTime}
                            </span>{' '}
                            ultrapassa o limite de{' '}
                            <span className="font-mono tabular-nums">{weeklyLimitHours}h</span>{' '}
                            semanais.
                          </p>
                          <p className="text-xs mt-1 text-[#991B1B]">
                            De{' '}
                            <span className="font-mono tabular-nums">{shift.startTime}</span> às{' '}
                            <span className="font-mono tabular-nums">
                              {blockedExit.attemptedEndTime}
                            </span>{' '}
                            com intervalo de{' '}
                            <span className="font-mono tabular-nums">
                              {formatDuration(shiftInterval)}
                            </span>{' '}
                            dá{' '}
                            <strong className="font-mono tabular-nums">
                              {formatDuration(blockedExit.workedMinutes)}/dia
                            </strong>{' '}
                            (
                            <strong className="font-mono tabular-nums">
                              {formatDuration(blockedExit.fiveDayWorkedMinutes)}
                            </strong>{' '}
                            em 5 dias). O horário anterior (
                            <span className="font-mono tabular-nums">{shift.endTime}</span>) foi
                            mantido.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDismissBlockedExit(shift.id)}
                        aria-label="Fechar aviso de horário bloqueado"
                        className="p-1 text-[#991B1B] hover:bg-[#FEE2E2] rounded-md transition-colors cursor-pointer shrink-0"
                      >
                        <X className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="mt-3 pt-3 border-t border-[#FECACA]/80">
                      <p className="text-xs font-semibold text-[#7F1D1D] mb-2">
                        Sugestões para ficar dentro de {weeklyLimitHours}h semanais:
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onApplyBlockedSuggestion(shift.id, 'start')}
                          className="px-3 py-1.5 text-xs font-semibold text-[#F8F6F0] bg-[#121820] hover:bg-[#1E2736] rounded-md transition-colors cursor-pointer"
                        >
                          Alterar entrada para {blockedExit.suggestedStartTime}
                        </button>
                        <button
                          type="button"
                          onClick={() => onApplyBlockedSuggestion(shift.id, 'end')}
                          className="px-3 py-1.5 text-xs font-semibold text-[#121820] bg-white border border-[#D4CFC4] hover:border-[#121820] rounded-md transition-colors cursor-pointer"
                        >
                          Manter saída às {blockedExit.suggestedEndTime}
                        </button>
                        {blockedExit.suggestedIntervalMinutes !== null && (
                          <button
                            type="button"
                            onClick={() => onApplyBlockedSuggestion(shift.id, 'interval')}
                            className="px-3 py-1.5 text-xs font-semibold text-[#121820] bg-[#D4AF5A] hover:bg-[#E0BE70] rounded-md transition-colors cursor-pointer"
                          >
                            Alterar intervalo para{' '}
                            {formatDuration(blockedExit.suggestedIntervalMinutes)}
                          </button>
                        )}
                      </div>
                      {blockedExit.intervalNotPermittedReason && (
                        <p className="mt-2 text-[11px] text-[#991B1B]">
                          {blockedExit.intervalNotPermittedReason}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                <div className="pt-4">
                  <p className="text-xs font-medium text-[#57534E] mb-2.5">
                    Pessoas por dia no turno{' '}
                    <strong className="text-[#18181B]">
                      {shift.name.trim() || `Turno ${shiftIdx + 1}`}
                    </strong>
                    :
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
                    {DAY_LABELS_SHORT.map((dayLabel, dayIdx) => {
                      const isOpen = openDays[dayIdx];
                      const needed = shift.staffNeeded[dayIdx] ?? 0;

                      if (!isOpen) {
                        return (
                          <div
                            key={dayLabel}
                            className="px-3 py-2 rounded-lg bg-[#F5F3EE] border border-dashed border-[#DDD8CE] flex flex-col justify-between min-h-[64px]"
                          >
                            <span className="text-xs font-medium text-[#78716C]">{dayLabel}</span>
                            <button
                              type="button"
                              onClick={() => onToggleDay(dayIdx)}
                              className="text-left text-xs text-[#78716C] hover:text-[#121820] underline underline-offset-2 cursor-pointer"
                              aria-label={`Reabrir ${dayLabel}`}
                            >
                              Fechado
                            </button>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={dayLabel}
                          className="px-2.5 py-2 rounded-lg bg-[#FAF9F6] border border-[#E5E2DA] flex flex-col gap-1.5"
                        >
                          <label
                            htmlFor={`shift-${shift.id}-day-${dayIdx}`}
                            className="text-xs font-semibold text-[#57534E]"
                          >
                            {dayLabel}
                          </label>
                          <input
                            id={`shift-${shift.id}-day-${dayIdx}`}
                            type="number"
                            min={0}
                            max={60}
                            value={needed}
                            onChange={(e) => {
                              const nextVal = Math.max(0, Math.min(60, Number(e.target.value) || 0));
                              onUpdateShift(shift.id, (s) => {
                                const copy = [...s.staffNeeded];
                                copy[dayIdx] = nextVal;
                                return { ...s, staffNeeded: copy };
                              });
                            }}
                            className="w-full h-9 px-2 text-sm font-mono tabular-nums font-semibold text-[#18181B] bg-white border border-[#DDD8CE] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9A7029]"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
