'use client';

import { AlertTriangle, CheckCircle2, FileDown, Users } from 'lucide-react';
import {
  DAY_LABELS_FULL,
  DAY_LABELS_SHORT,
  ScheduleConfig,
  WeeklyScheduleResult,
} from '@/lib/schedule-engine';

interface ScheduleResultsProps {
  config: ScheduleConfig;
  result: WeeklyScheduleResult;
  weekNumber: number;
  viewMode: 'grid' | 'daily';
  isExporting: boolean;
  onSelectWeek: (week: number) => void;
  onChangeViewMode: (mode: 'grid' | 'daily') => void;
  onDownloadPdf: () => void;
  onApplyRecommendedHeadcount: (recommended: number) => void;
}

const SHIFT_ACCENTS = [
  { text: 'text-[#1E3A5F]', bg: 'bg-[#EFF6FF]/70' },
  { text: 'text-[#7C4A15]', bg: 'bg-[#FEF3C7]/55' },
  { text: 'text-[#14532D]', bg: 'bg-[#DCFCE7]/55' },
  { text: 'text-[#4C1D95]', bg: 'bg-[#F3E8FF]/60' },
];

export default function ScheduleResults({
  config,
  result,
  weekNumber,
  viewMode,
  isExporting,
  onSelectWeek,
  onChangeViewMode,
  onDownloadPdf,
  onApplyRecommendedHeadcount,
}: ScheduleResultsProps) {
  const shiftAccentMap = new Map<string, (typeof SHIFT_ACCENTS)[number]>();
  config.shifts.forEach((sh, idx) => {
    shiftAccentMap.set(sh.id, SHIFT_ACCENTS[idx % SHIFT_ACCENTS.length]);
  });

  const hasOpenDays = config.openDays.some(Boolean);
  const hasValidShift = config.shifts.some(
    (sh) => sh.startTime.trim().length > 0 && sh.endTime.trim().length > 0
  );
  const hasScheduleData = hasOpenDays && hasValidShift && config.employees.length > 0;

  const coveragePct =
    result.totalNeededSlots > 0
      ? Math.round((result.totalAssignedSlots / result.totalNeededSlots) * 100)
      : 100;

  return (
    <section
      id="escala"
      aria-labelledby="heading-escala"
      className="scroll-mt-20 py-10 border-t-2 border-[#121820]"
    >
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
        <div>
          {config.storeName.trim() && (
            <p className="text-xs font-semibold text-[#9A7029] mb-1">
              {config.storeName.trim()}
            </p>
          )}
          <h2
            id="heading-escala"
            className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#121820]"
          >
            Escala da semana
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* View mode switcher */}
          <div
            role="group"
            aria-label="Modo de visualização da escala"
            className="inline-flex items-center gap-1 p-1 bg-[#EFECE5] rounded-lg"
          >
            <button
              type="button"
              onClick={() => onChangeViewMode('grid')}
              aria-pressed={viewMode === 'grid'}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A7029] ${
                viewMode === 'grid'
                  ? 'bg-white text-[#121820] shadow-xs'
                  : 'text-[#57534E] hover:text-[#121820]'
              }`}
            >
              Por funcionário
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode('daily')}
              aria-pressed={viewMode === 'daily'}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A7029] ${
                viewMode === 'daily'
                  ? 'bg-white text-[#121820] shadow-xs'
                  : 'text-[#57534E] hover:text-[#121820]'
              }`}
            >
              Por dia e turno
            </button>
          </div>

          {/* Download A4 PDF matching active view */}
          <button
            type="button"
            onClick={onDownloadPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#F8F6F0] bg-[#121820] hover:bg-[#1E2736] rounded-lg transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A7029]"
          >
            <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isExporting ? 'Gerando PDF...' : 'Imprimir A4'}</span>
          </button>
        </div>
      </div>

      {!hasScheduleData ? (
        <div className="p-8 sm:p-10 bg-white border border-dashed border-[#D4CFC4] rounded-xl text-center">
          <p className="text-sm text-[#57534E]">
            Preencha os dias de funcionamento, turnos e equipe acima para gerar a escala.
          </p>
        </div>
      ) : (
        <>
          {/* Compact Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#E5E2DA] rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-[#EFECE5] mb-5">
            <div className="p-4">
              <p className="text-xs font-medium text-[#57534E]">Cobertura</p>
              <p className="mt-1 font-mono tabular-nums text-xl font-semibold text-[#121820]">
                {result.totalAssignedSlots}/{result.totalNeededSlots}{' '}
                <span
                  className={`text-sm font-medium ${
                    result.totalDeficitSlots > 0 ? 'text-[#B91C1C]' : 'text-[#15803D]'
                  }`}
                >
                  ({coveragePct}%)
                </span>
              </p>
            </div>

            <div className="p-4">
              <p className="text-xs font-medium text-[#57534E]">Limite semanal</p>
              <p className="mt-1 font-mono tabular-nums text-xl font-semibold text-[#121820]">
                {config.weeklyLimitHours}h00
              </p>
            </div>

            <div className="p-4">
              <p className="text-xs font-medium text-[#57534E]">Equipe</p>
              <p className="mt-1 font-mono tabular-nums text-xl font-semibold text-[#121820]">
                {config.employees.length}{' '}
                <span className="font-sans text-xs font-normal text-[#57534E]">
                  {config.employees.length === 1 ? 'funcionário' : 'funcionários'}
                </span>
              </p>
            </div>

            <div className="p-4">
              <p className="text-xs font-medium text-[#57534E]">Situação</p>
              <p
                className={`mt-1 text-base font-semibold flex items-center gap-1.5 ${
                  result.isFullyCompliant ? 'text-[#15803D]' : 'text-[#B91C1C]'
                }`}
              >
                {result.isFullyCompliant ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Regular</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Ajustar</span>
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Week Selector */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div
              className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 shrink-0"
              role="group"
              aria-label="Selecionar semana do ciclo"
            >
              {[1, 2, 3, 4, 5, 6].map((wk) => {
                const active = weekNumber === wk;
                return (
                  <button
                    key={wk}
                    type="button"
                    onClick={() => onSelectWeek(wk)}
                    aria-pressed={active}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A7029] ${
                      active
                        ? 'bg-[#121820] border-[#121820] text-[#D4AF5A]'
                        : 'bg-white border-[#DDD8CE] text-[#57534E] hover:border-[#121820] hover:text-[#121820]'
                    }`}
                  >
                    Semana {wk}
                  </button>
                );
              })}
            </div>
            <span className="text-xs text-[#57534E]">Semana {weekNumber} de 6</span>
          </div>

          {/* Alerts */}
          {result.alerts.length > 0 && (
            <div className="space-y-2.5 mb-6" role="status" aria-live="polite">
              {result.alerts.map((alert) => {
                const isError = alert.severity === 'error';
                return (
                  <div
                    key={alert.id}
                    className={`px-4 py-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isError
                        ? 'bg-[#FEF2F2] border-[#FECACA] text-[#7F1D1D]'
                        : 'bg-[#FFFBEB] border-[#FDE68A] text-[#78350F]'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle
                        className={`w-4 h-4 mt-0.5 shrink-0 ${
                          isError ? 'text-[#B91C1C]' : 'text-[#B45309]'
                        }`}
                        aria-hidden="true"
                      />
                      <div className="text-sm">
                        <p className="font-semibold">{alert.title}</p>
                        <p className="text-xs mt-0.5 opacity-90">{alert.detail}</p>
                      </div>
                    </div>

                    {alert.id === 'coverage-deficit' && result.extraEmployeesNeeded > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          onApplyRecommendedHeadcount(result.recommendedMinEmployees)
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#B91C1C] hover:bg-[#991B1B] rounded-md transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C]"
                      >
                        <Users className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Ajustar para {result.recommendedMinEmployees} pessoas</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* MAIN SCHEDULE VIEW */}
          {viewMode === 'grid' ? (
            <div className="bg-white border border-[#E5E2DA] rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[820px]">
                  <thead>
                    <tr className="bg-[#121820] text-[#F8F6F0] text-xs font-semibold">
                      <th className="py-3 px-4 w-48 sticky left-0 z-10 bg-[#121820]">
                        Funcionário
                      </th>
                      {DAY_LABELS_SHORT.map((day, dIdx) => (
                        <th
                          key={day}
                          className={`py-3 px-2.5 text-center border-l border-white/10 ${
                            dIdx === 6 ? 'text-[#D4AF5A]' : ''
                          }`}
                        >
                          {day}
                          {!config.openDays[dIdx] && (
                            <span className="block text-[10px] font-normal text-[#A8A29E]">
                              Fechado
                            </span>
                          )}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#EFECE5] text-xs">
                    {result.employeeSchedules.map((row, idx) => {
                      const displayName =
                        row.employee.name.trim() || `Funcionário ${idx + 1}`;
                      const accent =
                        (row.assignedShiftId && shiftAccentMap.get(row.assignedShiftId)) ||
                        SHIFT_ACCENTS[0];

                      return (
                        <tr
                          key={row.employee.id}
                          className="hover:bg-[#FAF9F6]/80 transition-colors"
                        >
                          <td className="py-2.5 px-4 align-middle sticky left-0 bg-white border-r border-[#EFECE5]">
                            <div className="font-semibold text-[#18181B] text-sm leading-tight">
                              {displayName}
                            </div>
                            <div className="mt-0.5 text-[11px] text-[#57534E]">
                              {row.assignedShiftName || 'Turno'} ·{' '}
                              {row.employee.isWoman ? 'Mulher' : 'Homem'}
                            </div>
                          </td>

                          {row.days.map((dayCell) => {
                            if (dayCell.status === 'closed') {
                              return (
                                <td
                                  key={dayCell.dayIndex}
                                  className="py-2.5 px-2 text-center align-middle border-l border-[#EFECE5] bg-[#F5F3EE]/70 text-[#78716C]"
                                >
                                  Fechado
                                </td>
                              );
                            }

                            if (dayCell.status === 'off') {
                              const isSunday = dayCell.dayIndex === 6;
                              return (
                                <td
                                  key={dayCell.dayIndex}
                                  className={`py-2.5 px-2 text-center align-middle border-l border-[#EFECE5] ${
                                    isSunday
                                      ? 'bg-[#FDF8EC] text-[#8A611C] font-semibold'
                                      : 'bg-[#FAF9F6] text-[#78716C] font-medium'
                                  }`}
                                >
                                  {isSunday ? 'Folga Dom.' : 'Folga'}
                                </td>
                              );
                            }

                            return (
                              <td
                                key={dayCell.dayIndex}
                                className={`py-2 px-2 text-center align-middle border-l border-[#EFECE5] ${accent.bg}`}
                              >
                                <div
                                  className={`font-semibold text-[11px] leading-tight ${accent.text}`}
                                >
                                  {dayCell.shiftName || 'Turno'}
                                </div>
                                <div className="font-mono tabular-nums font-semibold text-[#18181B] mt-0.5 whitespace-nowrap">
                                  {dayCell.startTime}–{dayCell.endTime}
                                </div>
                                {dayCell.lunchStart && dayCell.lunchEnd ? (
                                  <div className="font-mono tabular-nums text-[10px] text-[#57534E] mt-0.5 whitespace-nowrap">
                                    Int. {dayCell.lunchStart}–{dayCell.lunchEnd}
                                  </div>
                                ) : (
                                  <div className="text-[10px] text-[#78716C] mt-0.5">
                                    Sem intervalo
                                  </div>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>

                  <tfoot>
                    <tr className="bg-[#FAF9F6] border-t-2 border-[#E5E2DA] text-[11px]">
                      <td className="py-3 px-4 font-semibold text-[#121820] sticky left-0 bg-[#FAF9F6] border-r border-[#E5E2DA]">
                        Cobertura
                      </td>
                      {result.coverageByDay.map((dayList, dIdx) => (
                        <td
                          key={DAY_LABELS_SHORT[dIdx]}
                          className="py-2.5 px-2 text-center border-l border-[#E5E2DA] align-top"
                        >
                          {!config.openDays[dIdx] ? (
                            <span className="text-[#78716C]">—</span>
                          ) : (
                            <div className="space-y-1">
                              {dayList.map((cov, sIdx) => (
                                <div
                                  key={cov.shiftId}
                                  className={`font-mono tabular-nums whitespace-nowrap ${
                                    cov.deficit > 0
                                      ? 'text-[#B91C1C] font-semibold'
                                      : 'text-[#15803D] font-medium'
                                  }`}
                                >
                                  <span className="font-sans text-[#57534E] font-normal">
                                    {(cov.shiftName.trim() || `T${sIdx + 1}`).slice(0, 6)}:{' '}
                                  </span>
                                  {cov.assigned}/{cov.needed}
                                </div>
                              ))}
                            </div>
                          )}
                        </td>
                      ))}
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          ) : (
            /* DAILY & SHIFT BREAKDOWN VIEW */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {DAY_LABELS_FULL.map((fullDay, dIdx) => {
                const isOpen = config.openDays[dIdx];
                const offEmployees = result.employeeSchedules
                  .map((es, idx) => ({ es, idx }))
                  .filter(({ es }) => es.days[dIdx]?.status === 'off');

                return (
                  <div
                    key={fullDay}
                    className="p-4 bg-white border border-[#E5E2DA] rounded-xl flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-[#EFECE5]">
                        <h3 className="font-semibold text-sm text-[#121820]">{fullDay}</h3>
                        <span className="text-xs text-[#57534E]">
                          {isOpen ? 'Aberto' : 'Fechado'}
                        </span>
                      </div>

                      {!isOpen ? (
                        <p className="text-xs text-[#78716C] py-3">Fechado.</p>
                      ) : (
                        <div className="space-y-3">
                          {config.shifts.map((shift, sIdx) => {
                            const cov = result.coverageByDay[dIdx]?.find(
                              (c) => c.shiftId === shift.id
                            );
                            const workers = result.employeeSchedules
                              .map((es, idx) => ({ es, idx }))
                              .filter(
                                ({ es }) =>
                                  es.days[dIdx]?.status === 'work' &&
                                  es.days[dIdx]?.shiftId === shift.id
                              );

                            return (
                              <div key={shift.id}>
                                <div className="flex items-center justify-between text-xs mb-1">
                                  <span className="font-semibold text-[#18181B]">
                                    {shift.name.trim() || `Turno ${sIdx + 1}`}{' '}
                                    <span className="font-mono tabular-nums font-normal text-[#57534E]">
                                      ({shift.startTime}–{shift.endTime})
                                    </span>
                                  </span>
                                  <span
                                    className={`font-mono tabular-nums font-semibold ${
                                      cov && cov.deficit > 0
                                        ? 'text-[#B91C1C]'
                                        : 'text-[#15803D]'
                                    }`}
                                  >
                                    {cov?.assigned ?? 0}/{cov?.needed ?? 0}
                                  </span>
                                </div>

                                {workers.length === 0 ? (
                                  <p className="text-xs text-[#78716C]">Nenhum escalado.</p>
                                ) : (
                                  <ul className="space-y-1 text-xs">
                                    {workers.map(({ es, idx }) => {
                                      const cell = es.days[dIdx];
                                      return (
                                        <li
                                          key={es.employee.id}
                                          className="flex items-center justify-between text-[#18181B]"
                                        >
                                          <span>
                                            {es.employee.name.trim() || `Funcionário ${idx + 1}`}
                                          </span>
                                          <span className="font-mono tabular-nums text-[11px] text-[#57534E]">
                                            {cell.lunchStart
                                              ? `Int. ${cell.lunchStart}–${cell.lunchEnd}`
                                              : 'Sem intervalo'}
                                          </span>
                                        </li>
                                      );
                                    })}
                                  </ul>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {isOpen && (
                      <div className="mt-4 pt-2.5 border-t border-[#EFECE5] text-xs text-[#57534E]">
                        <span className="font-semibold text-[#18181B]">Folga: </span>
                        {offEmployees.length > 0
                          ? offEmployees
                              .map(
                                ({ es, idx }) =>
                                  es.employee.name.trim() || `Funcionário ${idx + 1}`
                              )
                              .join(', ')
                          : 'Nenhum'}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}
