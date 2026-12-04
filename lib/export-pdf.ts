import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  DAY_LABELS_FULL,
  DAY_LABELS_SHORT,
  ScheduleConfig,
  WeeklyScheduleResult,
  formatDuration,
} from '@/lib/schedule-engine';

async function loadLogoDataUrl(): Promise<string | null> {
  try {
    const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
    const response = await fetch(`${basePath}/assets/aistudio/logo_5e011812.png`);
    if (!response.ok) return null;
    const blob = await response.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () =>
        resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getEmployeeDisplayName(name: string, index: number): string {
  return name.trim() || `Funcionário ${index + 1}`;
}

export async function downloadSchedulePdf(
  config: ScheduleConfig,
  result: WeeklyScheduleResult,
  viewMode: 'grid' | 'daily'
): Promise<void> {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 12;

  const companyName = config.storeName.trim() || 'Escala de Trabalho';
  const modeLabel = viewMode === 'grid' ? 'Por funcionário' : 'Por dia e turno';
  const logoDataUrl = await loadLogoDataUrl();

  const drawHeader = () => {
    doc.setFillColor(18, 24, 32); // #121820
    doc.rect(0, 0, pageWidth, 24, 'F');

    if (logoDataUrl) {
      doc.addImage(logoDataUrl, 'PNG', margin, 4.5, 39, 13);
    } else {
      doc.setTextColor(212, 175, 90);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.text('SIMPLES CONTÁBIL', margin, 13);
    }

    doc.setTextColor(248, 246, 240);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(`${companyName} — Escala 5x2 (Semana ${result.weekNumber}/6)`, 58, 10.5);

    doc.setTextColor(212, 175, 90);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(
      `Visão: ${modeLabel}  ·  Limite: ${config.weeklyLimitHours}h/sem  ·  Intervalo: ${formatDuration(
        config.lunchDurationMinutes
      )}  ·  Equipe: ${config.employees.length}`,
      58,
      16.5
    );
  };

  drawHeader();

  if (viewMode === 'grid') {
    const head = [
      ['Funcionário', ...DAY_LABELS_SHORT, 'Horas'],
    ];

    const body = result.employeeSchedules.map((row, idx) => {
      const displayName = getEmployeeDisplayName(row.employee.name, idx);
      const firstCol = `${displayName}\n${row.assignedShiftName || 'Sem turno'} · ${
        row.employee.isWoman ? 'M' : 'H'
      }`;

      const dayCols = row.days.map((cell) => {
        if (cell.status === 'closed') return 'Fechado';
        if (cell.status === 'off') return cell.dayIndex === 6 ? 'Folga Dom.' : 'Folga';
        const intervalLine =
          cell.lunchStart && cell.lunchEnd ? `\nInt. ${cell.lunchStart}–${cell.lunchEnd}` : '';
        return `${cell.shiftName || 'Turno'}\n${cell.startTime}–${cell.endTime}${intervalLine}`;
      });

      const hoursCol = `${formatDuration(row.totalWorkedMinutes)}\n${row.offDaysCount} folgas`;
      return [firstCol, ...dayCols, hoursCol];
    });

    // Coverage footer row
    const coverageRow = [
      'Cobertura',
      ...result.coverageByDay.map((dayList, dIdx) => {
        if (!config.openDays[dIdx]) return '—';
        return dayList
          .map((cov) => `${(cov.shiftName || 'Turno').slice(0, 6)}: ${cov.assigned}/${cov.needed}`)
          .join('\n');
      }),
      `${result.totalAssignedSlots}/${result.totalNeededSlots}`,
    ];
    body.push(coverageRow);

    autoTable(doc, {
      startY: 29,
      margin: { left: margin, right: margin, bottom: 14 },
      head,
      body,
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 7.5,
        cellPadding: 2.2,
        textColor: [24, 24, 27],
        lineColor: [214, 211, 205],
        lineWidth: 0.2,
        valign: 'middle',
        halign: 'center',
      },
      headStyles: {
        fillColor: [18, 24, 32],
        textColor: [248, 246, 240],
        fontStyle: 'bold',
        fontSize: 8,
      },
      columnStyles: {
        0: { halign: 'left', cellWidth: 42 },
        8: { cellWidth: 20 },
      },
      didParseCell: (data) => {
        if (data.section === 'body') {
          const isLastRow = data.row.index === body.length - 1;
          if (isLastRow) {
            data.cell.styles.fillColor = [245, 243, 238];
            data.cell.styles.fontStyle = 'bold';
          } else if (data.column.index >= 1 && data.column.index <= 7) {
            const text = String(data.cell.raw ?? '');
            if (text === 'Folga Dom.') {
              data.cell.styles.fillColor = [253, 248, 236];
              data.cell.styles.textColor = [138, 97, 28];
              data.cell.styles.fontStyle = 'bold';
            } else if (text === 'Folga') {
              data.cell.styles.fillColor = [250, 249, 246];
              data.cell.styles.textColor = [120, 113, 108];
            } else if (text === 'Fechado') {
              data.cell.styles.fillColor = [243, 244, 246];
              data.cell.styles.textColor = [120, 113, 108];
            }
          }
        }
      },
      didDrawPage: () => {
        doc.setFontSize(7.5);
        doc.setTextColor(120, 113, 108);
        doc.text(
          'Simples Assessoria Contábil e Empresarial · Rio Verde-GO',
          margin,
          pageHeight - 6
        );
      },
    });
  } else {
    // Daily & Shift breakdown covering all days, shifts, workers, lunch times, and off-days
    const head = [['Dia', 'Turno', 'Horário', 'Escalados (Intervalo)', 'Folga no dia']];
    const body: string[][] = [];

    DAY_LABELS_FULL.forEach((fullDay, dIdx) => {
      if (!config.openDays[dIdx]) {
        body.push([fullDay, 'Fechado', '—', 'Estabelecimento fechado', '—']);
        return;
      }

      const offNames = result.employeeSchedules
        .map((es, idx) => ({ es, idx }))
        .filter(({ es }) => es.days[dIdx]?.status === 'off')
        .map(({ es, idx }) => getEmployeeDisplayName(es.employee.name, idx));
      const offLabel = offNames.length > 0 ? offNames.join(', ') : 'Nenhum';

      if (config.shifts.length === 0) {
        body.push([fullDay, 'Sem turnos', '—', '—', offLabel]);
        return;
      }

      config.shifts.forEach((shift, shiftIdx) => {
        const cov = result.coverageByDay[dIdx]?.find((c) => c.shiftId === shift.id);
        const workers = result.employeeSchedules
          .map((es, idx) => ({ es, idx }))
          .filter(
            ({ es }) =>
              es.days[dIdx]?.status === 'work' && es.days[dIdx]?.shiftId === shift.id
          );

        const workersText =
          workers.length > 0
            ? workers
                .map(({ es, idx }) => {
                  const name = getEmployeeDisplayName(es.employee.name, idx);
                  const cell = es.days[dIdx];
                  const interval =
                    cell.lunchStart && cell.lunchEnd
                      ? ` (Int. ${cell.lunchStart}–${cell.lunchEnd})`
                      : '';
                  return `${name}${interval}`;
                })
                .join('\n')
            : 'Nenhum escalado';

        body.push([
          shiftIdx === 0 ? fullDay : '',
          `${shift.name || `Turno ${shiftIdx + 1}`} (${cov?.assigned ?? 0}/${cov?.needed ?? 0})`,
          `${shift.startTime}–${shift.endTime}`,
          workersText,
          shiftIdx === 0 ? offLabel : '',
        ]);
      });
    });

    autoTable(doc, {
      startY: 29,
      margin: { left: margin, right: margin, bottom: 14 },
      head,
      body,
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 8,
        cellPadding: 2.6,
        textColor: [24, 24, 27],
        lineColor: [214, 211, 205],
        lineWidth: 0.2,
        valign: 'top',
        halign: 'left',
      },
      headStyles: {
        fillColor: [18, 24, 32],
        textColor: [248, 246, 240],
        fontStyle: 'bold',
        fontSize: 8.5,
      },
      columnStyles: {
        0: { cellWidth: 34, fontStyle: 'bold' },
        1: { cellWidth: 38, fontStyle: 'bold' },
        2: { cellWidth: 26, halign: 'center' },
        3: { cellWidth: 112 },
        4: { cellWidth: 63 },
      },
      didDrawPage: () => {
        doc.setFontSize(7.5);
        doc.setTextColor(120, 113, 108);
        doc.text(
          'Simples Assessoria Contábil e Empresarial · Rio Verde-GO',
          margin,
          pageHeight - 6
        );
      },
    });
  }

  const slug = slugify(config.storeName.trim() || 'simples-contabil');
  const modeSlug = viewMode === 'grid' ? 'por-funcionario' : 'por-dia-e-turno';
  doc.save(`escala-5x2-${slug}-semana-${result.weekNumber}-${modeSlug}.pdf`);
}
