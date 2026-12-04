'use client';

import Image from 'next/image';
import { FileDown } from 'lucide-react';

interface TopBarProps {
  onDownloadPdf: () => void;
  isExporting?: boolean;
}

export default function TopBar({ onDownloadPdf, isExporting = false }: TopBarProps) {
  return (
    <header className="no-print sticky top-0 z-40 bg-[#121820] text-[#F8F6F0] border-b border-white/10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand mark */}
        <a
          href="#topo"
          className="flex items-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF5A] rounded"
          aria-label="Simples Assessoria Contábil e Empresarial — Voltar ao topo"
        >
          <Image
            src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/assets/aistudio/logo_5e011812.png`}
            alt="Simples Assessoria Contábil e Empresarial"
            width={168}
            height={56}
            priority
            referrerPolicy="no-referrer"
            className="h-9 sm:h-10 w-auto object-contain"
          />
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Seções do simulador"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#D6D3CD]"
        >
          <a
            href="#dias"
            className="hover:text-[#F8F6F0] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#D4AF5A]"
          >
            Dias
          </a>
          <a
            href="#turnos"
            className="hover:text-[#F8F6F0] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#D4AF5A]"
          >
            Turnos
          </a>
          <a
            href="#equipe"
            className="hover:text-[#F8F6F0] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#D4AF5A]"
          >
            Equipe
          </a>
          <a
            href="#escala"
            className="hover:text-[#F8F6F0] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#D4AF5A]"
          >
            Escala
          </a>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onDownloadPdf}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#121820] bg-[#D4AF5A] hover:bg-[#E0BE70] active:bg-[#C39B43] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F8F6F0]"
          >
            <FileDown className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{isExporting ? 'Gerando PDF...' : 'Imprimir A4'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
