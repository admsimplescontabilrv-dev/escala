'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import { motion } from 'motion/react';
import { MessageCircle } from 'lucide-react';
import {
  EmployeeConfig,
  ScheduleConfig,
  ShiftConfig,
  ShiftExitValidation,
  computeAutoEndTime,
  createEmptyConfig,
  generateSchedule,
  getShiftIntervalMinutes,
  resizeEmployeesList,
  validateShiftEndTimeChange,
} from '@/lib/schedule-engine';
import { downloadSchedulePdf } from '@/lib/export-pdf';
import TopBar from '@/components/TopBar';
import ConfigStepDays from '@/components/ConfigStepDays';
import ConfigStepShifts from '@/components/ConfigStepShifts';
import ConfigStepTeam from '@/components/ConfigStepTeam';
import ScheduleResults from '@/components/ScheduleResults';
import PrintScheduleA4 from '@/components/PrintScheduleA4';

const WHATSAPP_SIMPLES_URL =
  'https://wa.me/556436216798?text=Ol%C3%A1!%0APreciso%20de%20ajuda%20para%20montar%20minha%20escala%20de%20trabalho.';

export default function SimulatorApp() {
  const [config, setConfig] = useState<ScheduleConfig>(() => createEmptyConfig());
  const [weekNumber, setWeekNumber] = useState<number>(1);
  const [viewMode, setViewMode] = useState<'grid' | 'daily'>('grid');
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [blockedExits, setBlockedExits] = useState<Record<string, ShiftExitValidation>>({});

  const scheduleResult = useMemo(
    () => generateSchedule(config, weekNumber),
    [config, weekNumber]
  );

  const clearBlockedForShift = (shiftId: string) => {
    setBlockedExits((prev) => {
      if (!(shiftId in prev)) return prev;
      const next = { ...prev };
      delete next[shiftId];
      return next;
    });
  };

  const handleToggleDay = (dayIndex: number) => {
    setConfig((prev) => {
      const nextDays = [...prev.openDays];
      nextDays[dayIndex] = !nextDays[dayIndex];
      return { ...prev, openDays: nextDays };
    });
  };

  const handleApplyDaysPreset = (days: boolean[]) => {
    setConfig((prev) => ({ ...prev, openDays: [...days] }));
  };

  const handleUpdateShift = (shiftId: string, updater: (shift: ShiftConfig) => ShiftConfig) => {
    setConfig((prev) => ({
      ...prev,
      shifts: prev.shifts.map((sh) => (sh.id === shiftId ? updater(sh) : sh)),
    }));
  };

  const handleChangeShiftStartTime = (shiftId: string, newStartTime: string) => {
    clearBlockedForShift(shiftId);
    setConfig((prev) => ({
      ...prev,
      shifts: prev.shifts.map((sh) => {
        if (sh.id !== shiftId) return sh;
        const intervalMin = getShiftIntervalMinutes(sh, prev.lunchDurationMinutes);
        const autoEnd = computeAutoEndTime(newStartTime, intervalMin, prev.weeklyLimitHours);
        return {
          ...sh,
          startTime: newStartTime,
          endTime: autoEnd,
        };
      }),
    }));
  };

  const handleChangeShiftEndTime = (shiftId: string, attemptedEndTime: string) => {
    const targetShift = config.shifts.find((sh) => sh.id === shiftId);
    if (!targetShift) return;

    if (!targetShift.startTime.trim() || !attemptedEndTime.trim()) {
      clearBlockedForShift(shiftId);
      handleUpdateShift(shiftId, (s) => ({ ...s, endTime: attemptedEndTime }));
      return;
    }

    const shiftInterval = getShiftIntervalMinutes(targetShift, config.lunchDurationMinutes);
    const validation = validateShiftEndTimeChange(
      targetShift.startTime,
      attemptedEndTime,
      shiftInterval,
      config.weeklyLimitHours
    );

    if (!validation.isAllowed) {
      setBlockedExits((prev) => ({ ...prev, [shiftId]: validation }));
      return;
    }

    clearBlockedForShift(shiftId);
    handleUpdateShift(shiftId, (s) => ({ ...s, endTime: attemptedEndTime }));
  };

  const handleApplyBlockedSuggestion = (
    shiftId: string,
    action: 'start' | 'end' | 'interval'
  ) => {
    const blocked = blockedExits[shiftId];
    if (!blocked) return;

    clearBlockedForShift(shiftId);

    if (action === 'start') {
      handleUpdateShift(shiftId, (s) => ({
        ...s,
        startTime: blocked.suggestedStartTime,
        endTime: blocked.attemptedEndTime,
      }));
      return;
    }

    if (action === 'end') {
      handleUpdateShift(shiftId, (s) => ({
        ...s,
        endTime: blocked.suggestedEndTime,
      }));
      return;
    }

    if (action === 'interval' && blocked.suggestedIntervalMinutes !== null) {
      const nextInterval = blocked.suggestedIntervalMinutes;
      setConfig((prev) => {
        if (prev.shifts.length === 1) {
          return {
            ...prev,
            lunchDurationMinutes: nextInterval,
            shifts: prev.shifts.map((sh) =>
              sh.id === shiftId
                ? { ...sh, intervalMinutes: undefined, endTime: blocked.attemptedEndTime }
                : sh
            ),
          };
        }
        return {
          ...prev,
          shifts: prev.shifts.map((sh) =>
            sh.id === shiftId
              ? { ...sh, intervalMinutes: nextInterval, endTime: blocked.attemptedEndTime }
              : sh
          ),
        };
      });
    }
  };

  const handleAddShift = () => {
    setConfig((prev) => {
      const newShift: ShiftConfig = {
        id: `turno-${Date.now().toString(36)}-${prev.shifts.length + 1}`,
        name: '',
        startTime: '',
        endTime: '',
        staffNeeded: [0, 0, 0, 0, 0, 0, 0],
      };
      return { ...prev, shifts: [...prev.shifts, newShift] };
    });
  };

  const handleRemoveShift = (shiftId: string) => {
    clearBlockedForShift(shiftId);
    setConfig((prev) => ({
      ...prev,
      shifts: prev.shifts.filter((sh) => sh.id !== shiftId),
      employees: prev.employees.map((emp) =>
        emp.shiftId === shiftId ? { ...emp, shiftId: 'auto' } : emp
      ),
    }));
  };

  const handleChangeLunchDuration = (minutes: number) => {
    setBlockedExits({});
    setConfig((prev) => ({
      ...prev,
      lunchDurationMinutes: minutes,
      shifts: prev.shifts.map((sh) => ({
        ...sh,
        intervalMinutes: undefined,
        endTime: sh.startTime.trim()
          ? computeAutoEndTime(sh.startTime, minutes, prev.weeklyLimitHours)
          : sh.endTime,
      })),
    }));
  };

  const handleChangeWeeklyLimit = (hours: number) => {
    setBlockedExits({});
    setConfig((prev) => ({
      ...prev,
      weeklyLimitHours: hours,
      shifts: prev.shifts.map((sh) => {
        const shiftInterval = getShiftIntervalMinutes(sh, prev.lunchDurationMinutes);
        return {
          ...sh,
          endTime: sh.startTime.trim()
            ? computeAutoEndTime(sh.startTime, shiftInterval, hours)
            : sh.endTime,
        };
      }),
    }));
  };

  const handleAutoFitShiftsToLimit = () => {
    setBlockedExits({});
    setConfig((prev) => ({
      ...prev,
      shifts: prev.shifts.map((sh) => {
        if (!sh.startTime.trim()) return sh;
        const shiftInterval = getShiftIntervalMinutes(sh, prev.lunchDurationMinutes);
        return {
          ...sh,
          endTime: computeAutoEndTime(sh.startTime, shiftInterval, prev.weeklyLimitHours),
        };
      }),
    }));
  };

  const handleChangeEmployeeCount = (count: number) => {
    setConfig((prev) => ({
      ...prev,
      employees: resizeEmployeesList(prev.employees, count),
    }));
  };

  const handleUpdateEmployee = (
    id: string,
    updater: (emp: EmployeeConfig) => EmployeeConfig
  ) => {
    setConfig((prev) => ({
      ...prev,
      employees: prev.employees.map((emp) => (emp.id === id ? updater(emp) : emp)),
    }));
  };

  const handleDownloadPdf = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      await downloadSchedulePdf(config, scheduleResult, viewMode);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div id="topo" className="min-h-screen flex flex-col">
      <TopBar onDownloadPdf={handleDownloadPdf} isExporting={isExporting} />

      <main className="no-print flex-1">
        {/* Clean, Direct Hero */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-9 pb-7 sm:pt-12 sm:pb-8">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-2xl"
          >
            <p className="text-xs font-medium text-[#9A7029] mb-2">
              Simples Assessoria Contábil e Empresarial · Rio Verde-GO
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-[#121820] leading-[1.12] [text-wrap:balance]">
              Simulador de Escala <em className="italic font-normal text-[#9A7029]">5x2</em>
            </h1>
            <p className="mt-3 text-base text-[#44403C]">
              Preencha os dias de funcionamento, turnos e equipe para gerar a escala e baixar em PDF.
            </p>
          </motion.div>
        </section>

        {/* Configuration Steps + Live Schedule */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <ConfigStepDays
            openDays={config.openDays}
            onToggleDay={handleToggleDay}
            onApplyPreset={handleApplyDaysPreset}
          />

          <ConfigStepShifts
            openDays={config.openDays}
            shifts={config.shifts}
            lunchDurationMinutes={config.lunchDurationMinutes}
            lunchAfterMinutes={config.lunchAfterMinutes}
            weeklyLimitHours={config.weeklyLimitHours}
            blockedExits={blockedExits}
            onUpdateShift={handleUpdateShift}
            onChangeShiftStartTime={handleChangeShiftStartTime}
            onChangeShiftEndTime={handleChangeShiftEndTime}
            onApplyBlockedSuggestion={handleApplyBlockedSuggestion}
            onDismissBlockedExit={clearBlockedForShift}
            onAddShift={handleAddShift}
            onRemoveShift={handleRemoveShift}
            onChangeLunchDuration={handleChangeLunchDuration}
            onChangeLunchAfter={(minutes) =>
              setConfig((prev) => ({ ...prev, lunchAfterMinutes: minutes }))
            }
            onChangeWeeklyLimit={handleChangeWeeklyLimit}
            onToggleDay={handleToggleDay}
            onAutoFitShiftsToLimit={handleAutoFitShiftsToLimit}
          />

          <ConfigStepTeam
            storeName={config.storeName}
            employees={config.employees}
            shifts={config.shifts}
            onChangeStoreName={(name) => setConfig((prev) => ({ ...prev, storeName: name }))}
            onChangeEmployeeCount={handleChangeEmployeeCount}
            onUpdateEmployee={handleUpdateEmployee}
          />

          <ScheduleResults
            config={config}
            result={scheduleResult}
            weekNumber={weekNumber}
            viewMode={viewMode}
            isExporting={isExporting}
            onSelectWeek={setWeekNumber}
            onChangeViewMode={setViewMode}
            onDownloadPdf={handleDownloadPdf}
            onApplyRecommendedHeadcount={handleChangeEmployeeCount}
          />
        </div>

        {/* Direct Simples WhatsApp CTA */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-12">
          <div className="bg-[#121820] text-[#F8F6F0] rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <Image
                src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/assets/aistudio/logo_5e011812.png`}
                alt="Simples Assessoria Contábil e Empresarial"
                width={140}
                height={46}
                referrerPolicy="no-referrer"
                className="h-8 w-auto object-contain self-start"
              />
              <p className="text-sm sm:text-base text-[#E7E5E4]">
                Precisa de ajuda para montar a escala da sua empresa?
              </p>
            </div>

            <a
              href={WHATSAPP_SIMPLES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#121820] bg-[#D4AF5A] hover:bg-[#E0BE70] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F8F6F0]"
            >
              <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Falar com a Simples</span>
            </a>
          </div>
        </section>
      </main>

      <footer className="no-print border-t border-[#E5E2DA] bg-[#F5F3EE]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 text-xs text-[#57534E]">
          Simples Assessoria Contábil e Empresarial · Rio Verde-GO · Confira a convenção coletiva da
          sua categoria antes de aplicar.
        </div>
      </footer>

      <PrintScheduleA4 config={config} result={scheduleResult} viewMode={viewMode} />
    </div>
  );
}
