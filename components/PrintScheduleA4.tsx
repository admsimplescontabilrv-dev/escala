'use client';

import {
  DAY_LABELS_FULL,
  DAY_LABELS_SHORT,
  ScheduleConfig,
  WeeklyScheduleResult,
  formatDuration,
} from '@/lib/schedule-engine';

interface PrintScheduleA4Props {
  config: ScheduleConfig;
  result: WeeklyScheduleResult;
  viewMode: 'grid' | 'daily';
}

/**
 * Self-contained A4 landscape print fallback matching the active view mode
 * using explicit inline CSS for exact A4 geometry on Ctrl+P.
 */
export default function PrintScheduleA4({
  config,
  result,
  viewMode,
}: PrintScheduleA4Props) {
  const companyName = config.storeName.trim() || 'Escala de Trabalho';
  const modeLabel = viewMode === 'grid' ? 'Por funcionário' : 'Por dia e turno';

  return (
    <div
      className="print-only"
      style={{
        fontFamily: 'Arial, Helvetica, sans-serif',
        color: '#111827',
        backgroundColor: '#FFFFFF',
        width: '100%',
        fontSize: '10px',
        lineHeight: 1.35,
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '2px solid #121820',
          paddingBottom: '8px',
          marginBottom: '12px',
        }}
      >
        <div>
          <div style={{ fontSize: '14px', fontWeight: 700, color: '#121820' }}>
            {companyName} — Escala 5x2 (Semana {result.weekNumber}/6)
          </div>
          <div style={{ fontSize: '9px', color: '#4B5563', marginTop: '2px' }}>
            Simples Assessoria Contábil e Empresarial · Visão: {modeLabel} · Limite:{' '}
            {config.weeklyLimitHours}h/semana
          </div>
        </div>
        <div style={{ textAlign: 'right', fontSize: '9px', color: '#374151' }}>
          <div>
            <strong>Cobertura:</strong> {result.totalAssignedSlots}/{result.totalNeededSlots}
          </div>
          <div>
            <strong>Equipe:</strong> {config.employees.length}
          </div>
        </div>
      </div>

      {viewMode === 'grid' ? (
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            marginBottom: '12px',
            tableLayout: 'fixed',
          }}
        >
          <thead>
            <tr style={{ backgroundColor: '#121820', color: '#FFFFFF' }}>
              <th
                style={{
                  border: '1px solid #121820',
                  padding: '5px 6px',
                  textAlign: 'left',
                  width: '18%',
                  fontSize: '9px',
                }}
              >
                Funcionário
              </th>
              {DAY_LABELS_SHORT.map((day) => (
                <th
                  key={day}
                  style={{
                    border: '1px solid #374151',
                    padding: '5px 4px',
                    textAlign: 'center',
                    fontSize: '9px',
                  }}
                >
                  {day}
                </th>
              ))}
              <th
                style={{
                  border: '1px solid #374151',
                  padding: '5px 4px',
                  textAlign: 'center',
                  width: '9%',
                  fontSize: '9px',
                }}
              >
                Horas
              </th>
            </tr>
          </thead>
          <tbody>
            {result.employeeSchedules.map((row, idx) => (
              <tr key={row.employee.id}>
                <td
                  style={{
                    border: '1px solid #D1D5DB',
                    padding: '4px 6px',
                    verticalAlign: 'middle',
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: '9.5px' }}>
                    {row.employee.name.trim() || `Funcionário ${idx + 1}`}
                  </div>
                  <div style={{ fontSize: '8px', color: '#4B5563' }}>
                    {row.assignedShiftName || 'Turno'} · {row.employee.isWoman ? 'M' : 'H'}
                  </div>
                </td>
                {row.days.map((cell) => (
                  <td
                    key={cell.dayIndex}
                    style={{
                      border: '1px solid #D1D5DB',
                      padding: '4px 3px',
                      textAlign: 'center',
                      verticalAlign: 'middle',
                      backgroundColor:
                        cell.status === 'closed'
                          ? '#F3F4F6'
                          : cell.status === 'off'
                            ? cell.dayIndex === 6
                              ? '#FEF9E7'
                              : '#F9FAFB'
                            : '#FFFFFF',
                    }}
                  >
                    {cell.status === 'closed' ? (
                      <span style={{ color: '#6B7280', fontSize: '8.5px' }}>Fechado</span>
                    ) : cell.status === 'off' ? (
                      <span style={{ fontWeight: 600, color: '#6B7280', fontSize: '8.5px' }}>
                        {cell.dayIndex === 6 ? 'Folga Dom.' : 'Folga'}
                      </span>
                    ) : (
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '8.5px' }}>
                          {cell.startTime}–{cell.endTime}
                        </div>
                        {cell.lunchStart && cell.lunchEnd && (
                          <div style={{ fontSize: '7.5px', color: '#4B5563' }}>
                            Int. {cell.lunchStart}–{cell.lunchEnd}
                          </div>
                        )}
                      </div>
                    )}
                  </td>
                ))}
                <td
                  style={{
                    border: '1px solid #D1D5DB',
                    padding: '4px 4px',
                    textAlign: 'center',
                    verticalAlign: 'middle',
                    fontSize: '8.5px',
                  }}
                >
                  <div style={{ fontWeight: 700 }}>{formatDuration(row.totalWorkedMinutes)}</div>
                  <div style={{ fontSize: '7.5px', color: '#4B5563' }}>
                    {row.offDaysCount} folgas
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            marginBottom: '12px',
          }}
        >
          <thead>
            <tr style={{ backgroundColor: '#121820', color: '#FFFFFF' }}>
              <th style={{ border: '1px solid #121820', padding: '5px 6px', textAlign: 'left' }}>
                Dia
              </th>
              <th style={{ border: '1px solid #374151', padding: '5px 6px', textAlign: 'left' }}>
                Turno
              </th>
              <th style={{ border: '1px solid #374151', padding: '5px 6px', textAlign: 'center' }}>
                Horário
              </th>
              <th style={{ border: '1px solid #374151', padding: '5px 6px', textAlign: 'left' }}>
                Escalados
              </th>
              <th style={{ border: '1px solid #374151', padding: '5px 6px', textAlign: 'left' }}>
                Folga
              </th>
            </tr>
          </thead>
          <tbody>
            {DAY_LABELS_FULL.map((fullDay, dIdx) => {
              if (!config.openDays[dIdx]) {
                return (
                  <tr key={fullDay}>
                    <td style={{ border: '1px solid #D1D5DB', padding: '4px 6px', fontWeight: 700 }}>
                      {fullDay}
                    </td>
                    <td
                      colSpan={4}
                      style={{ border: '1px solid #D1D5DB', padding: '4px 6px', color: '#6B7280' }}
                    >
                      Fechado
                    </td>
                  </tr>
                );
              }
              const offNames = result.employeeSchedules
                .map((es, idx) => ({ es, idx }))
                .filter(({ es }) => es.days[dIdx]?.status === 'off')
                .map(({ es, idx }) => es.employee.name.trim() || `Funcionário ${idx + 1}`);

              return config.shifts.map((shift, sIdx) => {
                const workers = result.employeeSchedules
                  .map((es, idx) => ({ es, idx }))
                  .filter(
                    ({ es }) =>
                      es.days[dIdx]?.status === 'work' && es.days[dIdx]?.shiftId === shift.id
                  );
                return (
                  <tr key={`${fullDay}-${shift.id}`}>
                    <td style={{ border: '1px solid #D1D5DB', padding: '4px 6px', fontWeight: 700 }}>
                      {sIdx === 0 ? fullDay : ''}
                    </td>
                    <td style={{ border: '1px solid #D1D5DB', padding: '4px 6px', fontWeight: 600 }}>
                      {shift.name.trim() || `Turno ${sIdx + 1}`}
                    </td>
                    <td style={{ border: '1px solid #D1D5DB', padding: '4px 6px', textAlign: 'center' }}>
                      {shift.startTime}–{shift.endTime}
                    </td>
                    <td style={{ border: '1px solid #D1D5DB', padding: '4px 6px' }}>
                      {workers
                        .map(({ es, idx }) => {
                          const cell = es.days[dIdx];
                          const name = es.employee.name.trim() || `Funcionário ${idx + 1}`;
                          return cell.lunchStart
                            ? `${name} (Int. ${cell.lunchStart}–${cell.lunchEnd})`
                            : name;
                        })
                        .join(', ') || '—'}
                    </td>
                    <td style={{ border: '1px solid #D1D5DB', padding: '4px 6px' }}>
                      {sIdx === 0 ? offNames.join(', ') || '—' : ''}
                    </td>
                  </tr>
                );
              });
            })}
          </tbody>
        </table>
      )}

      <div
        style={{
          borderTop: '1px solid #D1D5DB',
          paddingTop: '6px',
          fontSize: '8px',
          color: '#4B5563',
        }}
      >
        Simples Assessoria Contábil e Empresarial · Rio Verde-GO
      </div>
    </div>
  );
}
