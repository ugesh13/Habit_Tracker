import { AppNav } from '@/components/AppNav';
import { CommandPalette } from '@/components/CommandPalette';
import { DemoBanner } from '@/components/DemoBanner';

// No-login demo: same shell as the real app, but backed by browser storage only (no Supabase, no env vars).
export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-transparent">
      <CommandPalette />
      <AppNav demo />
      <main className="pt-14 md:ml-60 md:pt-0">
        <DemoBanner />
        <div className="mx-auto max-w-4xl px-4 py-6 md:px-10 md:py-10">{children}</div>
      </main>
    </div>
  );
}
