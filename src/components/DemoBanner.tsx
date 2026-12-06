'use client';

import Link from 'next/link';
import { resetDemoState } from '@/lib/demo/store';

export function DemoBanner() {
  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-b border-sage/20 bg-sage/10 px-4 py-2 text-center text-xs text-sage-dark backdrop-blur dark:text-sage-light"
    >
      <span>Demo mode: data stays in your browser.</span>
      <span className="flex items-center gap-3">
        <Link href="/signup" className="font-medium underline underline-offset-4">Sign in to save</Link>
        <button
          type="button"
          onClick={() => resetDemoState()}
          className="focus-ring rounded-full border border-sage/40 px-3 py-0.5 font-medium hover:bg-sage/10"
        >
          Reset demo
        </button>
      </span>
    </div>
  );
}
