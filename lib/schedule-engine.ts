export const DAY_KEYS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom'] as const;
export const DAY_LABELS_SHORT = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'] as const;
export const DAY_LABELS_FULL = [
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
  'Domingo',
] as const;

export interface ShiftConfig {
  id: string;
  name: string;
  startTime: string; // "HH:MM"
  endTime: string; // "HH:MM"
  staffNeeded: number[]; // length 7 (Mon..Sun)
  intervalMinutes?: number; // optional per-shift override; falls back to global lunchDurationMinutes
}

export interface EmployeeConfig {
  id: string;
  name: string;
  isWoman: boolean;
  shiftId: string; // 'auto' or ShiftConfig['id']
}

export interface ScheduleConfig {
  storeName: string;
  openDays: boolean[]; // length 7 (Mon..Sun)
  shifts: ShiftConfig[];
  lunchDurationMinutes: number; // e.g. 15, 30, 60, 90, 120
  lunchAfterMinutes: number; // e.g. 180, 210, 240, 270, 300
  weeklyLimitHours: number; // e.g. 42 (2026), 40 (2027), 44 (atual)
  employees: EmployeeConfig[];
}

export interface DayAssignment {
  dayIndex: number;
  status: 'work' | 'off' | 'closed';
  shiftId?: string;
  shiftName?: string;
  startTime?: string;
  endTime?: string;
  lunchStart?: string;
  lunchEnd?: string;
  lunchMinutes?: number;
  workedMinutes: number;
}

export interface EmployeeScheduleSummary {
  employee: EmployeeConfig;
  assignedShiftId: string | null;
  assignedShiftName: string;
  days: DayAssignment[]; // length 7
  workDaysCount: number;
  offDaysCount: number;
  offDayLabels: string[];
  totalWorkedMinutes: number;
  weeklyLimitMinutes: number;
  isOverHoursLimit: boolean;
  isUnderMinOffDays: boolean;
  sundayCycleOffCount: number; // out of 6 weeks
  sundayCyclePattern: ('Folga' | 'Trab.' | 'Fech.')[]; // length 6
  sundayRuleOk: boolean;
  sundayRuleLabel: string;
}

export interface ShiftDayCoverage {
  shiftId: string;
  shiftName: string;
  dayIndex: number;
  needed: number;
  assigned: number;
  deficit: number;
}

export interface ScheduleAlert {
  id: string;
  severity: 'error' | 'warning';
  title: string;
  detail: string;
}

export interface WeeklyScheduleResult {
  weekNumber: number; // 1..6
  employeeSchedules: EmployeeScheduleSummary[];
  coverageByDay: ShiftDayCoverage[][]; // [dayIndex][shiftIndex]
  totalNeededSlots: number;
  totalAssignedSlots: number;
  totalDeficitSlots: number;
  recommendedMinEmployees: number;
  extraEmployeesNeeded: number;
  alerts: ScheduleAlert[];
  isFullyCompliant: boolean;
}

const DEFAULT_NAMES: { name: string; isWoman: boolean }[] = [
  { name: 'Ana Paula', isWoman: true },
  { name: 'Carlos Eduardo', isWoman: false },
  { name: 'Fernanda Lima', isWoman: true },
  { name: 'João Victor', isWoman: false },
  { name: 'Mariana Souza', isWoman: true },
  { name: 'Rafael Santos', isWoman: false },
  { name: 'Juliana Costa', isWoman: true },
  { name: 'Lucas Oliveira', isWoman: false },
  { name: 'Patrícia Alves', isWoman: true },
  { name: 'Bruno Ferreira', isWoman: false },
  { name: 'Camila Rocha', isWoman: true },
  { name: 'Diego Martins', isWoman: false },
  { name: 'Larissa Ribeiro', isWoman: true },
  { name: 'Mateus Gomes', isWoman: false },
  { name: 'Beatriz Cardoso', isWoman: true },
  { name: 'Thiago Barbosa', isWoman: false },
  { name: 'Amanda Pereira', isWoman: true },
  { name: 'Gabriel Dias', isWoman: false },
  { name: 'Renata Moura', isWoman: true },
  { name: 'Felipe Castro', isWoman: false },
];

export function createEmptyConfig(): ScheduleConfig {
  return {
    storeName: '',
    openDays: [false, false, false, false, false, false, false],
    shifts: [],
    lunchDurationMinutes: 60,
    lunchAfterMinutes: 240, // 4h
    weeklyLimitHours: 42,
    employees: [],
  };
}

export function createDefaultConfig(): ScheduleConfig {
  return {
    storeName: 'Empresa Modelo',
    openDays: [true, true, true, true, true, true, true],
    shifts: [
      {
        id: 'manha',
        name: 'Manhã',
        startTime: '07:00',
        endTime: '16:24',
        staffNeeded: [4, 4, 5, 4, 5, 5, 3],
      },
      {
        id: 'tarde',
        name: 'Tarde',
        startTime: '12:36',
        endTime: '22:00',
        staffNeeded: [4, 4, 5, 4, 5, 5, 3],
      },
    ],
    lunchDurationMinutes: 60,
    lunchAfterMinutes: 240, // 4h
    weeklyLimitHours: 42,
    employees: DEFAULT_NAMES.slice(0, 12).map((person, index) => ({
      id: `emp-${index + 1}`,
      name: person.name,
      isWoman: person.isWoman,
      shiftId: 'auto',
    })),
  };
}

export function resizeEmployeesList(
  current: EmployeeConfig[],
  targetCount: number
): EmployeeConfig[] {
  const clamped = Math.max(0, Math.min(80, Math.round(targetCount)));
  if (clamped === current.length) return current;
  if (clamped < current.length) {
    return current.slice(0, clamped);
  }
  const next = [...current];
  for (let i = current.length; i < clamped; i++) {
    next.push({
      id: `emp-${i + 1}-${Date.now().toString(36).slice(-3)}`,
      name: '',
      isWoman: false,
      shiftId: 'auto',
    });
  }
  return next;
}

export function parseTimeToMinutes(timeStr: string): number {
  const match = /^(\d{1,2}):(\d{2})$/.exec(timeStr.trim());
  if (!match) return 0;
  const h = Math.min(23, Math.max(0, Number(match[1])));
  const m = Math.min(59, Math.max(0, Number(match[2])));
  return h * 60 + m;
}

export function formatMinutesToTime(totalMinutes: number): string {
  const normalized = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatDuration(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return `${h}h${String(m).padStart(2, '0')}`;
}

export interface ShiftDurationMetrics {
  spanMinutes: number;
  appliedLunchMinutes: number;
  workedMinutes: number;
  fiveDayWorkedMinutes: number;
  cltLunchWarning: string | null;
}

export function getShiftIntervalMinutes(
  shift: Pick<ShiftConfig, 'intervalMinutes'>,
  globalIntervalMinutes: number
): number {
  return typeof shift.intervalMinutes === 'number' && !Number.isNaN(shift.intervalMinutes)
    ? shift.intervalMinutes
    : globalIntervalMinutes;
}

export function computeAutoEndTime(
  startTime: string,
  intervalMinutes: number,
  weeklyLimitHours: number
): string {
  if (!startTime.trim()) return '';
  const startMin = parseTimeToMinutes(startTime);
  const maxDailyWorked = Math.floor((weeklyLimitHours * 60) / 5);
  const appliedInterval = maxDailyWorked > 240 && intervalMinutes > 0 ? intervalMinutes : 0;
  return formatMinutesToTime(startMin + maxDailyWorked + appliedInterval);
}

export interface ShiftExitValidation {
  isAllowed: boolean;
  attemptedEndTime: string;
  workedMinutes: number;
  fiveDayWorkedMinutes: number;
  weeklyLimitMinutes: number;
  excessMinutesPerDay: number;
  excessMinutesPerWeek: number;
  suggestedStartTime: string;
  suggestedEndTime: string;
  suggestedIntervalMinutes: number | null;
  intervalNotPermittedReason: string | null;
}

export function validateShiftEndTimeChange(
  startTime: string,
  attemptedEndTime: string,
  currentIntervalMinutes: number,
  weeklyLimitHours: number
): ShiftExitValidation {
  const weeklyLimitMinutes = Math.round(weeklyLimitHours * 60);
  const maxDailyWorked = Math.floor(weeklyLimitMinutes / 5);

  if (!startTime.trim() || !attemptedEndTime.trim()) {
    return {
      isAllowed: true,
      attemptedEndTime,
      workedMinutes: 0,
      fiveDayWorkedMinutes: 0,
      weeklyLimitMinutes,
      excessMinutesPerDay: 0,
      excessMinutesPerWeek: 0,
      suggestedStartTime: startTime,
      suggestedEndTime: attemptedEndTime,
      suggestedIntervalMinutes: null,
      intervalNotPermittedReason: null,
    };
  }

  const metrics = calculateShiftMetrics(
    { startTime, endTime: attemptedEndTime },
    currentIntervalMinutes
  );

  const isAllowed = metrics.fiveDayWorkedMinutes <= weeklyLimitMinutes;

  const endMin = parseTimeToMinutes(attemptedEndTime);
  const appliedIntervalForAuto =
    maxDailyWorked > 240 && currentIntervalMinutes > 0 ? currentIntervalMinutes : 0;

  const suggestedStartTime = formatMinutesToTime(
    endMin - (maxDailyWorked + appliedIntervalForAuto)
  );
  const suggestedEndTime = computeAutoEndTime(
    startTime,
    currentIntervalMinutes,
    weeklyLimitHours
  );

  const rawNeededInterval = metrics.spanMinutes - maxDailyWorked;
  const minLegalInterval = maxDailyWorked > 360 ? 60 : maxDailyWorked > 240 ? 15 : 0;
  const maxLegalInterval = 120; // art. 71 CLT: limite máximo de 2h sem acordo coletivo

  let suggestedIntervalMinutes: number | null = null;
  let intervalNotPermittedReason: string | null = null;

  if (!isAllowed) {
    if (rawNeededInterval <= maxLegalInterval) {
      const candidate = Math.max(minLegalInterval, rawNeededInterval);
      if (
        candidate <= maxLegalInterval &&
        candidate !== currentIntervalMinutes &&
        metrics.spanMinutes - candidate > 0 &&
        (metrics.spanMinutes - candidate) * 5 <= weeklyLimitMinutes
      ) {
        suggestedIntervalMinutes = candidate;
      }
    } else {
      intervalNotPermittedReason = `Ajustar apenas o intervalo exigiria ${formatDuration(
        rawNeededInterval
      )}, acima do limite legal de 2h00 (art. 71 da CLT).`;
    }
  }

  const excessMinutesPerWeek = Math.max(0, metrics.fiveDayWorkedMinutes - weeklyLimitMinutes);
  const excessMinutesPerDay = Math.max(0, metrics.workedMinutes - maxDailyWorked);

  return {
    isAllowed,
    attemptedEndTime,
    workedMinutes: metrics.workedMinutes,
    fiveDayWorkedMinutes: metrics.fiveDayWorkedMinutes,
    weeklyLimitMinutes,
    excessMinutesPerDay,
    excessMinutesPerWeek,
    suggestedStartTime,
    suggestedEndTime,
    suggestedIntervalMinutes,
    intervalNotPermittedReason,
  };
}

export function computePreviewIntervalWindow(
  startTime: string,
  endTime: string,
  intervalMinutes: number,
  intervalAfterMinutes: number
): { start: string; end: string } | null {
  if (!startTime.trim() || !endTime.trim() || intervalMinutes <= 0) return null;
  const metrics = calculateShiftMetrics({ startTime, endTime }, intervalMinutes);
  if (metrics.appliedLunchMinutes <= 0) return null;
  const startMin = parseTimeToMinutes(startTime);
  let endMin = parseTimeToMinutes(endTime);
  if (endMin <= startMin) endMin += 1440;
  const res = computeStaggeredLunch(
    startMin,
    endMin,
    metrics.appliedLunchMinutes,
    intervalAfterMinutes,
    0,
    1
  );
  if (!res.lunchStart || !res.lunchEnd) return null;
  return { start: res.lunchStart, end: res.lunchEnd };
}

export function calculateShiftMetrics(
  shift: Pick<ShiftConfig, 'startTime' | 'endTime'>,
  lunchDurationMinutes: number
): ShiftDurationMetrics {
  if (!shift.startTime.trim() || !shift.endTime.trim()) {
    return {
      spanMinutes: 0,
      appliedLunchMinutes: 0,
      workedMinutes: 0,
      fiveDayWorkedMinutes: 0,
      cltLunchWarning: null,
    };
  }

  const startMin = parseTimeToMinutes(shift.startTime);
  let endMin = parseTimeToMinutes(shift.endTime);
  if (endMin <= startMin) {
    endMin += 1440; // overnight shift
  }
  const spanMinutes = endMin - startMin;

  // Determine applied interval: if total span <= 4h, no break needed unless span > interval
  let appliedLunchMinutes = 0;
  if (spanMinutes > 240 && lunchDurationMinutes > 0) {
    appliedLunchMinutes = Math.min(lunchDurationMinutes, Math.max(0, spanMinutes - 60));
  } else if (spanMinutes > 240 && lunchDurationMinutes === 0) {
    appliedLunchMinutes = 0;
  }

  const workedMinutes = Math.max(0, spanMinutes - appliedLunchMinutes);
  const fiveDayWorkedMinutes = workedMinutes * 5;

  let cltLunchWarning: string | null = null;
  if (workedMinutes > 360) {
    if (appliedLunchMinutes < 60) {
      cltLunchWarning =
        'Jornada acima de 6h exige intervalo mínimo de 1h (art. 71 da CLT).';
    } else if (appliedLunchMinutes > 120) {
      cltLunchWarning =
        'Intervalo acima de 2h exige previsão expressa em acordo ou convenção coletiva (art. 71 da CLT).';
    }
  } else if (workedMinutes > 240 && appliedLunchMinutes < 15) {
    cltLunchWarning =
      'Jornada entre 4h e 6h exige intervalo mínimo de 15 minutos (art. 71, §1º da CLT).';
  }

  return {
    spanMinutes,
    appliedLunchMinutes,
    workedMinutes,
    fiveDayWorkedMinutes,
    cltLunchWarning,
  };
}

/**
 * Computes staggered lunch start/end window for an employee within a shift wave.
 */
function computeStaggeredLunch(
  startMin: number,
  endMin: number,
  lunchDuration: number,
  lunchAfterMinutes: number,
  employeeOrderInDayShift: number,
  totalInDayShift: number
): { lunchStart?: string; lunchEnd?: string } {
  if (lunchDuration <= 0) return {};

  const earliestStart = startMin + Math.max(90, lunchAfterMinutes);
  const latestStart = endMin - lunchDuration - 60; // keep at least 1h after lunch
  const safeEarliest = Math.min(earliestStart, Math.max(startMin + 60, latestStart));

  if (totalInDayShift <= 1 || latestStart <= safeEarliest) {
    return {
      lunchStart: formatMinutesToTime(safeEarliest),
      lunchEnd: formatMinutesToTime(safeEarliest + lunchDuration),
    };
  }

  // Split team into 2 or 3 lunch waves so floor/checkout stays covered
  const waveCount = totalInDayShift >= 5 ? 3 : 2;
  const waveIndex = employeeOrderInDayShift % waveCount;
  const availableSpread = Math.max(0, latestStart - safeEarliest);
  const preferredStep = Math.min(lunchDuration, Math.floor(availableSpread / (waveCount - 1)));
  // Snap step to 15-minute increments for clean supermarket schedules
  const snappedStep = Math.max(15, Math.floor(preferredStep / 15) * 15);
  const rawLunchStart = Math.min(latestStart, safeEarliest + waveIndex * snappedStep);

  return {
    lunchStart: formatMinutesToTime(rawLunchStart),
    lunchEnd: formatMinutesToTime(rawLunchStart + lunchDuration),
  };
}

/**
 * Assigns each employee with shiftId === 'auto' to a concrete shift,
 * proportionally matching weekly demand and balancing genders across shifts
 * so Art. 386 CLT Sunday alternation works evenly.
 */
function resolveEmployeeShifts(config: ScheduleConfig): Map<string, string> {
  const result = new Map<string, string>();
  const validShiftIds = new Set(config.shifts.map((s) => s.id));
  if (config.shifts.length === 0) return result;

  const shiftDemand = new Map<string, number>();
  const shiftCount = new Map<string, number>();
  const shiftWomenCount = new Map<string, number>();

  for (const shift of config.shifts) {
    const demand = shift.staffNeeded.reduce(
      (sum, needed, dayIdx) => sum + (config.openDays[dayIdx] ? Math.max(0, needed) : 0),
      0
    );
    shiftDemand.set(shift.id, Math.max(1, demand));
    shiftCount.set(shift.id, 0);
    shiftWomenCount.set(shift.id, 0);
  }

  // 1. Pin fixed-shift employees first
  const autoEmployees: EmployeeConfig[] = [];
  for (const emp of config.employees) {
    if (emp.shiftId !== 'auto' && validShiftIds.has(emp.shiftId)) {
      result.set(emp.id, emp.shiftId);
      shiftCount.set(emp.shiftId, (shiftCount.get(emp.shiftId) ?? 0) + 1);
      if (emp.isWoman) {
        shiftWomenCount.set(emp.shiftId, (shiftWomenCount.get(emp.shiftId) ?? 0) + 1);
      }
    } else {
      autoEmployees.push(emp);
    }
  }

  // 2. Assign auto employees (women first, then men) to balance coverage ratio & gender
  const orderedAuto = [
    ...autoEmployees.filter((e) => e.isWoman),
    ...autoEmployees.filter((e) => !e.isWoman),
  ];

  for (const emp of orderedAuto) {
    let bestShiftId = config.shifts[0].id;
    let bestScore = Infinity;

    for (const shift of config.shifts) {
      const demand = shiftDemand.get(shift.id) ?? 1;
      const count = shiftCount.get(shift.id) ?? 0;
      const ratio = count / demand;
      const womenBias = emp.isWoman ? (shiftWomenCount.get(shift.id) ?? 0) * 0.001 : 0;
      const score = ratio + womenBias;
      if (score < bestScore) {
        bestScore = score;
        bestShiftId = shift.id;
      }
    }

    result.set(emp.id, bestShiftId);
    shiftCount.set(bestShiftId, (shiftCount.get(bestShiftId) ?? 0) + 1);
    if (emp.isWoman) {
      shiftWomenCount.set(bestShiftId, (shiftWomenCount.get(bestShiftId) ?? 0) + 1);
    }
  }

  return result;
}

/**
 * Determines whether an employee is legally resting on Sunday in a given 0-based weekIndex (0..5),
 * honoring Art. 386 CLT (women: every other Sunday, 2-week cycle) and
 * Lei 10.101/2000 (men: at least 1 Sunday off every 3 weeks).
 */
function isMandatorySundayOff(
  isWoman: boolean,
  genderRankInShift: number,
  weekIndex: number
): boolean {
  if (isWoman) {
    return (genderRankInShift + weekIndex) % 2 === 0;
  }
  return (genderRankInShift + weekIndex) % 3 === 0;
}

interface InternalWeekAllocation {
  // employeeId -> boolean[7] (true = works that day)
  workMatrix: Map<string, boolean[]>;
}

/**
 * Allocates workdays for a single week (0-based weekIndex) for all shifts.
 */
function allocateWeek(
  config: ScheduleConfig,
  assignedShiftMap: Map<string, string>,
  weekIndex: number
): InternalWeekAllocation {
  const workMatrix = new Map<string, boolean[]>();
  for (const emp of config.employees) {
    workMatrix.set(emp.id, [false, false, false, false, false, false, false]);
  }

  const openDaysCount = config.openDays.filter(Boolean).length;
  const maxWeeklyMinutes = Math.round(config.weeklyLimitHours * 60);

  for (const shift of config.shifts) {
    if (!shift.startTime.trim() || !shift.endTime.trim()) continue;
    const shiftInterval = getShiftIntervalMinutes(shift, config.lunchDurationMinutes);
    const metrics = calculateShiftMetrics(shift, shiftInterval);
    const shiftEmployees = config.employees.filter((e) => assignedShiftMap.get(e.id) === shift.id);
    if (shiftEmployees.length === 0) continue;

    // Max days an employee on this shift can work without exceeding 5 days or weekly hour limit
    const maxDaysBy5x2 = Math.min(5, openDaysCount);
    const maxDaysByHours =
      metrics.workedMinutes > 0
        ? Math.min(maxDaysBy5x2, Math.floor(maxWeeklyMinutes / metrics.workedMinutes))
        : maxDaysBy5x2;
    // Always allow at least 0 (or if single shift > limit, cap at 0? No: if someone sets a 12h shift, allow up to floor(limit/worked) or 1 so schedule stays intelligible and triggers warning)
    const employeeMaxDays = Math.max(0, maxDaysByHours);

    const remainingCapacity = new Map<string, number>();
    for (const emp of shiftEmployees) {
      remainingCapacity.set(emp.id, employeeMaxDays);
    }

    // Track gender rank inside this shift for deterministic Sunday rotation
    let womanIdx = 0;
    let manIdx = 0;
    const genderRank = new Map<string, number>();
    for (const emp of shiftEmployees) {
      if (emp.isWoman) {
        genderRank.set(emp.id, womanIdx++);
      } else {
        genderRank.set(emp.id, manIdx++);
      }
    }

    // Step A: Allocate Sunday (dayIndex = 6) first to guarantee CLT Sunday rest rules
    if (config.openDays[6]) {
      const sundayNeeded = Math.max(0, shift.staffNeeded[6] ?? 0);
      if (sundayNeeded > 0) {
        const eligibleSunday = shiftEmployees.filter(
          (emp) =>
            (remainingCapacity.get(emp.id) ?? 0) > 0 &&
            !isMandatorySundayOff(emp.isWoman, genderRank.get(emp.id) ?? 0, weekIndex)
        );

        // Rotate selection among eligible Sunday workers across weeks for fairness
        const rotatedEligible = eligibleSunday
          .map((emp, idx) => ({
            emp,
            order: (idx + weekIndex) % Math.max(1, eligibleSunday.length),
          }))
          .sort((a, b) => a.order - b.order)
          .map((item) => item.emp);

        const chosenSunday = rotatedEligible.slice(0, sundayNeeded);
        for (const emp of chosenSunday) {
          const arr = workMatrix.get(emp.id)!;
          arr[6] = true;
          remainingCapacity.set(emp.id, (remainingCapacity.get(emp.id) ?? 0) - 1);
        }
      }
    }

    // Step B: Allocate Monday..Saturday (dayIndex 0..5)
    // Sort open weekdays by highest demand first (most constrained day first),
    // breaking ties by rotating with weekIndex so weekday off-days rotate fairly across weeks.
    const openWeekdays = [0, 1, 2, 3, 4, 5].filter((d) => config.openDays[d]);
    const sortedWeekdays = [...openWeekdays].sort((a, b) => {
      const diff = (shift.staffNeeded[b] ?? 0) - (shift.staffNeeded[a] ?? 0);
      if (diff !== 0) return diff;
      return ((a + weekIndex) % 6) - ((b + weekIndex) % 6);
    });

    for (const dayIdx of sortedWeekdays) {
      const needed = Math.max(0, shift.staffNeeded[dayIdx] ?? 0);
      if (needed <= 0) continue;

      const available = shiftEmployees.filter(
        (emp) => (remainingCapacity.get(emp.id) ?? 0) > 0 && !workMatrix.get(emp.id)![dayIdx]
      );

      // Prioritize employees with the highest remaining work capacity (so everyone reaches balanced 5 days),
      // breaking ties deterministically with week + day rotation so off-days distribute cleanly.
      available.sort((a, b) => {
        const capDiff = (remainingCapacity.get(b.id) ?? 0) - (remainingCapacity.get(a.id) ?? 0);
        if (capDiff !== 0) return capDiff;

        // Slight preference: employees working Sunday get slightly earlier weekday off (e.g. Mon/Tue/Wed)
        const aWorksSun = workMatrix.get(a.id)![6] ? 1 : 0;
        const bWorksSun = workMatrix.get(b.id)![6] ? 1 : 0;
        if (dayIdx <= 2 && aWorksSun !== bWorksSun) {
          return aWorksSun - bWorksSun; // give Sunday workers preference for Mon-Wed rest
        }

        const idxA = shiftEmployees.indexOf(a);
        const idxB = shiftEmployees.indexOf(b);
        const rotA = (idxA + weekIndex * 2 + dayIdx) % shiftEmployees.length;
        const rotB = (idxB + weekIndex * 2 + dayIdx) % shiftEmployees.length;
        return rotA - rotB;
      });

      const chosen = available.slice(0, needed);
      for (const emp of chosen) {
        workMatrix.get(emp.id)![dayIdx] = true;
        remainingCapacity.set(emp.id, (remainingCapacity.get(emp.id) ?? 0) - 1);
      }
    }
  }

  return { workMatrix };
}

export function generateSchedule(
  config: ScheduleConfig,
  weekNumber: number = 1
): WeeklyScheduleResult {
  const safeWeek = Math.max(1, Math.min(6, Math.round(weekNumber)));
  const weekIndex = safeWeek - 1;
  const assignedShiftMap = resolveEmployeeShifts(config);
  const shiftById = new Map(config.shifts.map((s) => [s.id, s]));

  // Pre-compute all 6 weeks to audit Sunday rotation compliance across the full 6-week CLT cycle
  const allSixWeeks = [0, 1, 2, 3, 4, 5].map((w) => allocateWeek(config, assignedShiftMap, w));
  const currentAlloc = allSixWeeks[weekIndex];

  // Build per-day-per-shift worker order for staggered lunch calculation
  const dayShiftWorkers = new Map<string, string[]>();
  for (let d = 0; d < 7; d++) {
    for (const shift of config.shifts) {
      const workers = config.employees
        .filter((e) => assignedShiftMap.get(e.id) === shift.id && currentAlloc.workMatrix.get(e.id)?.[d])
        .map((e) => e.id);
      dayShiftWorkers.set(`${d}:${shift.id}`, workers);
    }
  }

  const weeklyLimitMinutes = Math.round(config.weeklyLimitHours * 60);

  const employeeSchedules: EmployeeScheduleSummary[] = config.employees.map((emp) => {
    const shiftId = assignedShiftMap.get(emp.id) ?? null;
    const shift = shiftId ? shiftById.get(shiftId) : undefined;
    const metrics = shift
      ? calculateShiftMetrics(shift, getShiftIntervalMinutes(shift, config.lunchDurationMinutes))
      : null;
    const weekFlags = currentAlloc.workMatrix.get(emp.id) ?? [
      false,
      false,
      false,
      false,
      false,
      false,
      false,
    ];

    const days: DayAssignment[] = [];
    let workDaysCount = 0;
    let totalWorkedMinutes = 0;
    const offDayLabels: string[] = [];

    for (let d = 0; d < 7; d++) {
      if (!config.openDays[d]) {
        days.push({ dayIndex: d, status: 'closed', workedMinutes: 0 });
        offDayLabels.push(DAY_LABELS_SHORT[d]);
        continue;
      }

      if (weekFlags[d] && shift && metrics) {
        workDaysCount++;
        totalWorkedMinutes += metrics.workedMinutes;
        const workersList = dayShiftWorkers.get(`${d}:${shift.id}`) ?? [];
        const orderInShift = Math.max(0, workersList.indexOf(emp.id));
        const startMin = parseTimeToMinutes(shift.startTime);
        let endMin = parseTimeToMinutes(shift.endTime);
        if (endMin <= startMin) endMin += 1440;

        const lunch = computeStaggeredLunch(
          startMin,
          endMin,
          metrics.appliedLunchMinutes,
          config.lunchAfterMinutes,
          orderInShift,
          workersList.length
        );

        days.push({
          dayIndex: d,
          status: 'work',
          shiftId: shift.id,
          shiftName: shift.name,
          startTime: shift.startTime,
          endTime: shift.endTime,
          lunchStart: lunch.lunchStart,
          lunchEnd: lunch.lunchEnd,
          lunchMinutes: metrics.appliedLunchMinutes,
          workedMinutes: metrics.workedMinutes,
        });
      } else {
        days.push({ dayIndex: d, status: 'off', workedMinutes: 0 });
        offDayLabels.push(DAY_LABELS_SHORT[d]);
      }
    }

    const offDaysCount = 7 - workDaysCount;

    // 6-week Sunday cycle audit
    const sundayCyclePattern: ('Folga' | 'Trab.' | 'Fech.')[] = allSixWeeks.map((alloc) => {
      if (!config.openDays[6]) return 'Fech.';
      return alloc.workMatrix.get(emp.id)?.[6] ? 'Trab.' : 'Folga';
    });

    const sundayCycleOffCount = sundayCyclePattern.filter((s) => s !== 'Trab.').length;

    let sundayRuleOk = true;
    let sundayRuleLabel = 'Loja fechada aos domingos';
    if (config.openDays[6]) {
      if (emp.isWoman) {
        // Art. 386 CLT: no two consecutive working Sundays
        let hasConsecutiveSundays = false;
        for (let i = 0; i < 6; i++) {
          if (
            sundayCyclePattern[i] === 'Trab.' &&
            sundayCyclePattern[(i + 1) % 6] === 'Trab.'
          ) {
            hasConsecutiveSundays = true;
          }
        }
        sundayRuleOk = !hasConsecutiveSundays && sundayCycleOffCount >= 3;
        sundayRuleLabel = `Art. 386 CLT · ${sundayCycleOffCount}/6 dom. folga`;
      } else {
        // Lei 10.101/2000: at least 1 Sunday off every 3 weeks (never 3 working Sundays in a row)
        let hasThreeConsecutive = false;
        for (let i = 0; i < 6; i++) {
          if (
            sundayCyclePattern[i] === 'Trab.' &&
            sundayCyclePattern[(i + 1) % 6] === 'Trab.' &&
            sundayCyclePattern[(i + 2) % 6] === 'Trab.'
          ) {
            hasThreeConsecutive = true;
          }
        }
        sundayRuleOk = !hasThreeConsecutive && sundayCycleOffCount >= 2;
        sundayRuleLabel = `Lei 10.101 · ${sundayCycleOffCount}/6 dom. folga`;
      }
    }

    return {
      employee: emp,
      assignedShiftId: shiftId,
      assignedShiftName: shift?.name ?? 'Sem turno',
      days,
      workDaysCount,
      offDaysCount,
      offDayLabels,
      totalWorkedMinutes,
      weeklyLimitMinutes,
      isOverHoursLimit: totalWorkedMinutes > weeklyLimitMinutes,
      isUnderMinOffDays: offDaysCount < 2,
      sundayCycleOffCount,
      sundayCyclePattern,
      sundayRuleOk,
      sundayRuleLabel,
    };
  });

  // Coverage by day and shift
  const coverageByDay: ShiftDayCoverage[][] = [];
  let totalNeededSlots = 0;
  let totalAssignedSlots = 0;
  let totalDeficitSlots = 0;

  for (let d = 0; d < 7; d++) {
    const dayCoverage: ShiftDayCoverage[] = [];
    for (const shift of config.shifts) {
      const needed = config.openDays[d] ? Math.max(0, shift.staffNeeded[d] ?? 0) : 0;
      const assigned = config.openDays[d]
        ? (dayShiftWorkers.get(`${d}:${shift.id}`)?.length ?? 0)
        : 0;
      const deficit = Math.max(0, needed - assigned);

      totalNeededSlots += needed;
      totalAssignedSlots += assigned;
      totalDeficitSlots += deficit;

      dayCoverage.push({
        shiftId: shift.id,
        shiftName: shift.name,
        dayIndex: d,
        needed,
        assigned,
        deficit,
      });
    }
    coverageByDay.push(dayCoverage);
  }

  // Compute recommended minimum headcount
  const openDaysCount = config.openDays.filter(Boolean).length;
  const maxWorkDaysPerEmp = Math.max(1, Math.min(5, openDaysCount));
  const minByWeeklyDemand =
    totalNeededSlots > 0 ? Math.ceil(totalNeededSlots / maxWorkDaysPerEmp) : 0;

  // Account for Sunday CLT availability (~50% women, ~66.7% men -> ~58% average availability)
  let sundayTotalNeeded = 0;
  if (config.openDays[6]) {
    for (const shift of config.shifts) {
      sundayTotalNeeded += Math.max(0, shift.staffNeeded[6] ?? 0);
    }
  }
  const womenRatio =
    config.employees.length > 0
      ? config.employees.filter((e) => e.isWoman).length / config.employees.length
      : 0.5;
  const avgSundayAvailability = womenRatio * 0.5 + (1 - womenRatio) * (2 / 3);
  const minBySundayRule =
    sundayTotalNeeded > 0 && avgSundayAvailability > 0
      ? Math.ceil(sundayTotalNeeded / avgSundayAvailability)
      : 0;

  // Also check if any single shift has 5-day hours exceeding weekly limit -> reduces effective workdays
  let minByShiftLimits = 0;
  for (const shift of config.shifts) {
    const metrics = calculateShiftMetrics(
      shift,
      getShiftIntervalMinutes(shift, config.lunchDurationMinutes)
    );
    const shiftDemand = shift.staffNeeded.reduce(
      (s, n, idx) => s + (config.openDays[idx] ? Math.max(0, n) : 0),
      0
    );
    const shiftMaxDays =
      metrics.workedMinutes > 0
        ? Math.max(1, Math.min(maxWorkDaysPerEmp, Math.floor(weeklyLimitMinutes / metrics.workedMinutes)))
        : maxWorkDaysPerEmp;
    minByShiftLimits += Math.ceil(shiftDemand / shiftMaxDays);
  }

  const recommendedMinEmployees = Math.max(minByWeeklyDemand, minBySundayRule, minByShiftLimits);
  const extraEmployeesNeeded = Math.max(0, recommendedMinEmployees - config.employees.length);

  // Build actionable alerts
  const alerts: ScheduleAlert[] = [];

  for (const shift of config.shifts) {
    if (!shift.startTime.trim() || !shift.endTime.trim()) continue;
    const metrics = calculateShiftMetrics(
      shift,
      getShiftIntervalMinutes(shift, config.lunchDurationMinutes)
    );
    if (metrics.cltLunchWarning) {
      alerts.push({
        id: `lunch-${shift.id}`,
        severity: 'warning',
        title: `Intervalo — Turno ${shift.name || 'sem nome'}`,
        detail: metrics.cltLunchWarning,
      });
    }
    if (metrics.fiveDayWorkedMinutes > weeklyLimitMinutes) {
      const excessPerDay = Math.ceil((metrics.fiveDayWorkedMinutes - weeklyLimitMinutes) / 5);
      alerts.push({
        id: `hours-${shift.id}`,
        severity: 'warning',
        title: `Turno ${shift.name || 'sem nome'} passa de ${config.weeklyLimitHours}h em 5 dias`,
        detail: `Com ${formatDuration(metrics.workedMinutes)}/dia, 5 dias somam ${formatDuration(
          metrics.fiveDayWorkedMinutes
        )}. Para manter 5 dias dentro de ${config.weeklyLimitHours}h, reduza ${excessPerDay} min/dia ou ajuste o intervalo.`,
      });
    }
  }

  if (totalDeficitSlots > 0) {
    const deficitDays = coverageByDay
      .map((dayList, d) => {
        const missing = dayList.filter((c) => c.deficit > 0);
        if (missing.length === 0) return null;
        return `${DAY_LABELS_SHORT[d]} (${missing
          .map((m) => `${m.shiftName}: -${m.deficit}`)
          .join(', ')})`;
      })
      .filter(Boolean);

    const headcountHint =
      extraEmployeesNeeded > 0
        ? ` Recomendação mínima: ${recommendedMinEmployees} funcionários (+${extraEmployeesNeeded} na equipe).`
        : ' Verifique a distribuição de turnos fixos ou o rodízio de domingos (Art. 386 CLT / Lei 10.101).';

    alerts.push({
      id: 'coverage-deficit',
      severity: 'error',
      title: `Faltam ${totalDeficitSlots} ${
        totalDeficitSlots === 1 ? 'vaga descoberta' : 'vagas descobertas'
      } na Semana ${safeWeek}`,
      detail: `Dias descobertos: ${deficitDays.join(' · ')}.${headcountHint}`,
    });
  }

  const isFullyCompliant =
    totalDeficitSlots === 0 &&
    alerts.every((a) => a.severity !== 'error') &&
    employeeSchedules.every((e) => !e.isOverHoursLimit && !e.isUnderMinOffDays && e.sundayRuleOk);

  return {
    weekNumber: safeWeek,
    employeeSchedules,
    coverageByDay,
    totalNeededSlots,
    totalAssignedSlots,
    totalDeficitSlots,
    recommendedMinEmployees,
    extraEmployeesNeeded,
    alerts,
    isFullyCompliant,
  };
}

/**
 * Compact URL-safe base64 serialization for public share links.
 */
export function encodeConfigToParam(config: ScheduleConfig): string {
  const compact = {
    s: config.storeName,
    d: config.openDays.map((b) => (b ? 1 : 0)),
    t: config.shifts.map((sh) => [sh.id, sh.name, sh.startTime, sh.endTime, sh.staffNeeded]),
    l: config.lunchDurationMinutes,
    a: config.lunchAfterMinutes,
    w: config.weeklyLimitHours,
    e: config.employees.map((em) => [em.name, em.isWoman ? 1 : 0, em.shiftId]),
  };
  const json = JSON.stringify(compact);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeConfigFromParam(encoded: string): ScheduleConfig | null {
  try {
    const padded = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const padLength = (4 - (padded.length % 4)) % 4;
    const binary = atob(padded + '='.repeat(padLength));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const data = JSON.parse(json);

    if (!data || !Array.isArray(data.d) || data.d.length !== 7 || !Array.isArray(data.t)) {
      return null;
    }

    const shifts: ShiftConfig[] = data.t.map((row: unknown, idx: number) => {
      const r = Array.isArray(row) ? row : [];
      const rawNeeded = Array.isArray(r[4]) ? r[4] : [0, 0, 0, 0, 0, 0, 0];
      return {
        id: typeof r[0] === 'string' && r[0] ? r[0] : `turno-${idx + 1}`,
        name: typeof r[1] === 'string' && r[1] ? r[1] : `Turno ${idx + 1}`,
        startTime: typeof r[2] === 'string' ? r[2] : '08:00',
        endTime: typeof r[3] === 'string' ? r[3] : '17:00',
        staffNeeded: Array.from({ length: 7 }, (_, i) => Math.max(0, Number(rawNeeded[i]) || 0)),
      };
    });

    if (shifts.length === 0) return null;

    const employees: EmployeeConfig[] = Array.isArray(data.e)
      ? data.e.map((row: unknown, idx: number) => {
          const r = Array.isArray(row) ? row : [];
          return {
            id: `emp-${idx + 1}`,
            name: typeof r[0] === 'string' && r[0].trim() ? r[0] : `Funcionário ${idx + 1}`,
            isWoman: Boolean(r[1]),
            shiftId: typeof r[2] === 'string' ? r[2] : 'auto',
          };
        })
      : createDefaultConfig().employees;

    return {
      storeName: typeof data.s === 'string' ? data.s : 'Supermercado Modelo',
      openDays: data.d.map((v: unknown) => Boolean(v)),
      shifts,
      lunchDurationMinutes:
        typeof data.l === 'number' && !Number.isNaN(data.l)
          ? Math.max(0, Math.min(180, data.l))
          : 60,
      lunchAfterMinutes:
        typeof data.a === 'number' && !Number.isNaN(data.a)
          ? Math.max(60, Math.min(360, data.a))
          : 240,
      weeklyLimitHours:
        typeof data.w === 'number' && !Number.isNaN(data.w)
          ? Math.max(20, Math.min(44, data.w))
          : 42,
      employees: employees.length > 0 ? employees : createDefaultConfig().employees,
    };
  } catch {
    return null;
  }
}
