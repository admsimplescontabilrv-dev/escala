import type { Metadata } from 'next';
import { Fraunces, Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const fraunces = Fraunces({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-display',
  display: 'swap',
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Simulador Escala 5x2 — Simples Contábil',
  description:
    'Simulador da escala 5x2 (42h, 40h e 44h semanais), desenvolvido pela Simples Assessoria Contábil e Empresarial.',
  openGraph: {
    title: 'Simulador Escala 5x2 — Simples Contábil',
    description:
      'Simule turnos, intervalo, horas semanais e rodízio de domingos (Art. 386 CLT e Lei 10.101/2000) para a jornada 5x2.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Simulador Escala 5x2 — Simples Contábil',
    description:
      'Simule turnos, intervalo, horas semanais e rodízio de domingos na escala 5x2 com a Simples Contábil.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="pt-BR"
      className={`${fraunces.variable} ${plusJakarta.variable} ${jetbrainsMono.variable} scroll-smooth`}
    >
      <body
        suppressHydrationWarning
        className="font-sans bg-[#FAF9F6] text-[#18181B] antialiased selection:bg-[#C69C46]/25 selection:text-[#121820]"
      >
        {children}
      </body>
    </html>
  );
}
