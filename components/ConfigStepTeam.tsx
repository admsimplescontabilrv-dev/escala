'use client';

import { Minus, Plus } from 'lucide-react';
import { EmployeeConfig, ShiftConfig } from '@/lib/schedule-engine';

interface ConfigStepTeamProps {
  storeName: string;
  employees: EmployeeConfig[];
  shifts: ShiftConfig[];
  onChangeStoreName: (name: string) => void;
  onChangeEmployeeCount: (count: number) => void;
  onUpdateEmployee: (id: string, updater: (emp: EmployeeConfig) => EmployeeConfig) => void;
}

export default function ConfigStepTeam({
  storeName,
  employees,
  shifts,
  onChangeStoreName,
  onChangeEmployeeCount,
  onUpdateEmployee,
}: ConfigStepTeamProps) {
  const womenCount = employees.filter((e) => e.isWoman).length;
  const menCount = employees.length - womenCount;

  return (
    <section
      id="equipe"
      aria-labelledby="heading-equipe"
      className="scroll-mt-20 py-8 border-t border-[#E5E2DA]"
    >
      <div className="mb-5">
        <h2
          id="heading-equipe"
          className="font-display text-2xl font-semibold tracking-tight text-[#121820]"
        >
          3. Equipe
        </h2>
        <p className="mt-0.5 text-sm text-[#57534E]">
          Cadastre a empresa, a quantidade e os funcionários.
        </p>
      </div>

      {/* Company name + Employee count */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 p-4 sm:p-5 bg-white border border-[#E5E2DA] rounded-xl mb-5">
        <div className="md:col-span-7">
          <label
            htmlFor="input-store-name"
            className="block text-xs font-semibold text-[#57534E] mb-1.5"
          >
            Nome da empresa
          </label>
          <input
            id="input-store-name"
            type="text"
            value={storeName}
            onChange={(e) => onChangeStoreName(e.target.value)}
            placeholder="Digite o nome da empresa"
            className="w-full h-10 px-3 text-sm font-medium text-[#18181B] bg-[#FAF9F6] border border-[#DDD8CE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9A7029]"
          />
        </div>

        <div className="md:col-span-5">
          <label
            htmlFor="input-employee-count"
            className="block text-xs font-semibold text-[#57534E] mb-1.5"
          >
            Quantos funcionários?
          </label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onChangeEmployeeCount(Math.max(0, employees.length - 1))}
              aria-label="Diminuir quantidade de funcionários"
              className="h-10 w-10 inline-flex items-center justify-center rounded-lg bg-[#FAF9F6] border border-[#DDD8CE] text-[#18181B] hover:border-[#121820] transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A7029]"
            >
              <Minus className="w-4 h-4" aria-hidden="true" />
            </button>

            <input
              id="input-employee-count"
              type="number"
              min={0}
              max={80}
              value={employees.length}
              onChange={(e) => {
                const raw = e.target.value;
                if (raw === '') {
                  onChangeEmployeeCount(0);
                  return;
                }
                const parsed = Number(raw);
                if (!Number.isNaN(parsed) && parsed >= 0) {
                  onChangeEmployeeCount(parsed);
                }
              }}
              className="w-20 h-10 px-3 text-center text-sm font-mono tabular-nums font-semibold text-[#18181B] bg-[#FAF9F6] border border-[#DDD8CE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9A7029]"
            />

            <button
              type="button"
              onClick={() => onChangeEmployeeCount(Math.min(80, employees.length + 1))}
              aria-label="Aumentar quantidade de funcionários"
              className="h-10 w-10 inline-flex items-center justify-center rounded-lg bg-[#FAF9F6] border border-[#DDD8CE] text-[#18181B] hover:border-[#121820] transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A7029]"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
            </button>

            {employees.length > 0 && (
              <span className="text-xs text-[#57534E] ml-1 whitespace-nowrap">
                <span className="font-mono tabular-nums font-medium text-[#18181B]">
                  {womenCount}
                </span>{' '}
                M ·{' '}
                <span className="font-mono tabular-nums font-medium text-[#18181B]">
                  {menCount}
                </span>{' '}
                H
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Employee roster or clean empty state */}
      {employees.length === 0 ? (
        <div className="p-6 bg-white border border-dashed border-[#D4CFC4] rounded-xl text-center">
          <p className="text-sm text-[#57534E] mb-3">Nenhum funcionário adicionado.</p>
          <button
            type="button"
            onClick={() => onChangeEmployeeCount(1)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#F8F6F0] bg-[#121820] hover:bg-[#1E2736] rounded-lg transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Adicionar funcionário</span>
          </button>
        </div>
      ) : (
        <div className="bg-white border border-[#E5E2DA] rounded-xl overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 divide-[#EFECE5]">
            {employees.map((emp, idx) => (
              <div
                key={emp.id}
                className={`px-4 py-2.5 flex flex-wrap sm:flex-nowrap items-center gap-2.5 border-b border-[#EFECE5] ${
                  idx % 2 === 0 ? 'lg:border-r lg:border-r-[#EFECE5]' : ''
                }`}
              >
                <span className="w-6 text-xs font-mono tabular-nums text-[#78716C] shrink-0">
                  {String(idx + 1).padStart(2, '0')}
                </span>

                <input
                  type="text"
                  aria-label={`Nome do funcionário ${idx + 1}`}
                  placeholder={`Funcionário ${idx + 1}`}
                  value={emp.name}
                  onChange={(e) =>
                    onUpdateEmployee(emp.id, (current) => ({ ...current, name: e.target.value }))
                  }
                  className="flex-1 min-w-[130px] h-9 px-2.5 text-sm text-[#18181B] bg-[#FAF9F6] border border-[#E5E2DA] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9A7029]"
                />

                <button
                  type="button"
                  role="switch"
                  aria-checked={emp.isWoman}
                  aria-label={`Funcionário ${idx + 1}: sexo`}
                  onClick={() =>
                    onUpdateEmployee(emp.id, (current) => ({
                      ...current,
                      isWoman: !current.isWoman,
                    }))
                  }
                  className={`h-9 px-3 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A7029] ${
                    emp.isWoman
                      ? 'bg-[#121820] border-[#121820] text-[#D4AF5A]'
                      : 'bg-[#FAF9F6] border-[#DDD8CE] text-[#57534E] hover:border-[#A8A29E]'
                  }`}
                >
                  {emp.isWoman ? 'Mulher' : 'Homem'}
                </button>

                <select
                  aria-label={`Turno do funcionário ${idx + 1}`}
                  value={emp.shiftId}
                  onChange={(e) =>
                    onUpdateEmployee(emp.id, (current) => ({
                      ...current,
                      shiftId: e.target.value,
                    }))
                  }
                  className="h-9 px-2.5 text-xs font-medium text-[#18181B] bg-[#FAF9F6] border border-[#DDD8CE] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9A7029] shrink-0"
                >
                  <option value="auto">Automático</option>
                  {shifts.map((sh, sIdx) => (
                    <option key={sh.id} value={sh.id}>
                      {sh.name.trim() || `Turno ${sIdx + 1}`}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
