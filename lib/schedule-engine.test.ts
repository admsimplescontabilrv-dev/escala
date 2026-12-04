import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createEmptyConfig,
  createDefaultConfig,
  generateSchedule,
  calculateShiftMetrics,
  computeAutoEndTime,
  computePreviewIntervalWindow,
  validateShiftEndTimeChange,
  resizeEmployeesList,
  encodeConfigToParam,
  decodeConfigFromParam,
} from './schedule-engine';

test('createEmptyConfig starts completely blank with zero shifts, zero employees, and no open days', () => {
  const empty = createEmptyConfig();
  assert.equal(empty.storeName, '');
  assert.equal(empty.shifts.length, 0);
  assert.equal(empty.employees.length, 0);
  assert.equal(empty.openDays.some(Boolean), false);

  const result = generateSchedule(empty, 1);
  assert.equal(result.employeeSchedules.length, 0);
  assert.equal(result.totalNeededSlots, 0);

  const resized = resizeEmployeesList([], 3);
  assert.equal(resized.length, 3);
  assert.equal(resized[0].name, '');
  assert.equal(resizeEmployeesList(resized, 0).length, 0);
});

test('computeAutoEndTime calculates exact exit time from start time, interval, and weekly limit', () => {
  assert.equal(computeAutoEndTime('', 60, 42), '');
  assert.equal(computeAutoEndTime('08:00', 60, 42), '17:24');
  assert.equal(computeAutoEndTime('08:00', 90, 42), '17:54');
  assert.equal(computeAutoEndTime('08:00', 60, 40), '17:00');
  assert.equal(computeAutoEndTime('08:00', 60, 44), '17:48');
  assert.equal(computeAutoEndTime('07:00', 60, 42), '16:24');

  const preview = computePreviewIntervalWindow('08:00', '17:24', 60, 240);
  assert.deepEqual(preview, { start: '12:00', end: '13:00' });
});

test('validateShiftEndTimeChange blocks exits over weekly limit and returns valid start, end, and interval suggestions', () => {
  // Exact 42h allowed
  const okExact = validateShiftEndTimeChange('08:00', '17:24', 60, 42);
  assert.equal(okExact.isAllowed, true);

  // Shorter shift allowed
  const okShort = validateShiftEndTimeChange('08:00', '16:00', 60, 42);
  assert.equal(okShort.isAllowed, true);

  // 08:00-18:00 with 1h interval => 9h00/day (45h/5d > 42h) => blocked with all 3 suggestions
  const blockedWithInterval = validateShiftEndTimeChange('08:00', '18:00', 60, 42);
  assert.equal(blockedWithInterval.isAllowed, false);
  assert.equal(blockedWithInterval.workedMinutes, 540);
  assert.equal(blockedWithInterval.fiveDayWorkedMinutes, 2700);
  assert.equal(blockedWithInterval.suggestedStartTime, '08:36');
  assert.equal(blockedWithInterval.suggestedEndTime, '17:24');
  assert.equal(blockedWithInterval.suggestedIntervalMinutes, 96); // 1h36 <= 2h00 CLT max

  // 08:00-19:00 with 1h interval => would need 2h36 interval (> 2h00 CLT max) => no interval suggestion
  const blockedNoInterval = validateShiftEndTimeChange('08:00', '19:00', 60, 42);
  assert.equal(blockedNoInterval.isAllowed, false);
  assert.equal(blockedNoInterval.suggestedStartTime, '09:36');
  assert.equal(blockedNoInterval.suggestedEndTime, '17:24');
  assert.equal(blockedNoInterval.suggestedIntervalMinutes, null);
  assert.ok(blockedNoInterval.intervalNotPermittedReason?.includes('2h00'));
});

test('default 12-employee supermarket achieves 100% coverage and CLT compliance across all 6 weeks', () => {
  const config = createDefaultConfig();
  assert.equal(config.employees.length, 12);
  assert.equal(config.weeklyLimitHours, 42);

  for (let week = 1; week <= 6; week++) {
    const result = generateSchedule(config, week);
    assert.equal(result.totalNeededSlots, 60, `Week ${week} should require 60 slots`);
    assert.equal(result.totalAssignedSlots, 60, `Week ${week} should assign all 60 slots`);
    assert.equal(result.totalDeficitSlots, 0, `Week ${week} should have zero deficits`);
    assert.equal(result.isFullyCompliant, true, `Week ${week} should be fully CLT compliant`);

    for (const empSummary of result.employeeSchedules) {
      assert.equal(empSummary.workDaysCount, 5, `${empSummary.employee.name} works 5 days`);
      assert.equal(empSummary.offDaysCount, 2, `${empSummary.employee.name} has 2 days off`);
      assert.equal(empSummary.totalWorkedMinutes, 42 * 60, `${empSummary.employee.name} works 42h00`);
      assert.equal(empSummary.isOverHoursLimit, false);
      assert.equal(empSummary.sundayRuleOk, true, `${empSummary.employee.name} passes Sunday CLT rule`);
    }
  }
});

test('Art. 386 CLT alternates women Sundays and Lei 10.101 gives men at least 1 Sunday off every 3 weeks', () => {
  const config = createDefaultConfig();
  const week1 = generateSchedule(config, 1);

  for (const empSummary of week1.employeeSchedules) {
    const pattern = empSummary.sundayCyclePattern;
    assert.equal(pattern.length, 6);
    if (empSummary.employee.isWoman) {
      assert.ok(empSummary.sundayCycleOffCount >= 3, 'Women must get at least 3 Sundays off in 6 weeks');
      for (let i = 0; i < 6; i++) {
        assert.notEqual(
          pattern[i] === 'Trab.' && pattern[(i + 1) % 6] === 'Trab.',
          true,
          'Women must never work two consecutive Sundays (Art. 386 CLT)'
        );
      }
    } else {
      assert.ok(empSummary.sundayCycleOffCount >= 2, 'Men must get at least 2 Sundays off in 6 weeks');
      for (let i = 0; i < 6; i++) {
        assert.notEqual(
          pattern[i] === 'Trab.' &&
            pattern[(i + 1) % 6] === 'Trab.' &&
            pattern[(i + 2) % 6] === 'Trab.',
          true,
          'Men must never work 3 consecutive Sundays (Lei 10.101/2000)'
        );
      }
    }
  }
});

test('closing Sunday marks Sunday as closed and schedules zero Sunday workers', () => {
  const config = createDefaultConfig();
  config.openDays[6] = false; // close Sunday
  const result = generateSchedule(config, 1);

  for (const emp of result.employeeSchedules) {
    assert.equal(emp.days[6].status, 'closed');
    assert.equal(emp.days[6].workedMinutes, 0);
  }
  const sundayCov = result.coverageByDay[6];
  assert.equal(
    sundayCov.reduce((s, c) => s + c.needed + c.assigned, 0),
    0
  );
});

test('switching weekly limit to 40h flags 8h24 shifts that exceed 40h over 5 days', () => {
  const config = createDefaultConfig();
  config.weeklyLimitHours = 40;
  const result = generateSchedule(config, 1);

  const hourAlerts = result.alerts.filter((a) => a.id.startsWith('hours-'));
  assert.equal(hourAlerts.length, 2, 'Both 8h24 shifts should trigger 40h weekly limit advisories');
  // Employees are automatically capped so none work more than 40h
  for (const emp of result.employeeSchedules) {
    assert.ok(emp.totalWorkedMinutes <= 40 * 60);
  }
});

test('understaffed team reports exact deficit and minimum recommended headcount', () => {
  const config = createDefaultConfig();
  config.employees = resizeEmployeesList(config.employees, 8);
  const result = generateSchedule(config, 1);

  assert.ok(result.totalDeficitSlots > 0, '8 employees cannot cover 60 slots under 5x2');
  assert.ok(result.recommendedMinEmployees >= 12);
  assert.ok(result.extraEmployeesNeeded >= 4);
  assert.ok(result.alerts.some((a) => a.id === 'coverage-deficit'));
});

test('Art. 71 CLT warns when interval is under 1h for shifts longer than 6h', () => {
  const metrics = calculateShiftMetrics({ startTime: '08:00', endTime: '17:00' }, 30);
  assert.equal(metrics.workedMinutes, 510); // 8h30
  assert.ok(metrics.cltLunchWarning && metrics.cltLunchWarning.includes('art. 71'));

  const okMetrics = calculateShiftMetrics({ startTime: '08:00', endTime: '17:00' }, 60);
  assert.equal(okMetrics.workedMinutes, 480); // 8h00
  assert.equal(okMetrics.cltLunchWarning, null);
});

test('URL parameter encoding and decoding round-trips full configuration faithfully', () => {
  const config = createDefaultConfig();
  config.storeName = 'Mercado Rio Verde';
  config.weeklyLimitHours = 40;
  config.openDays[6] = false;
  config.employees[0].name = 'Maria Clara';
  config.employees[0].shiftId = 'manha';

  const encoded = encodeConfigToParam(config);
  const decoded = decodeConfigFromParam(encoded);

  assert.ok(decoded, 'Decoded config should not be null');
  assert.equal(decoded.storeName, 'Mercado Rio Verde');
  assert.equal(decoded.weeklyLimitHours, 40);
  assert.deepEqual(decoded.openDays, config.openDays);
  assert.equal(decoded.employees.length, 12);
  assert.equal(decoded.employees[0].name, 'Maria Clara');
  assert.equal(decoded.employees[0].shiftId, 'manha');
});
