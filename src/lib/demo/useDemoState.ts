'use client';

import { useEffect, useState } from 'react';
import { DEMO_CHANGE_EVENT, loadDemoState, type DemoState } from './store';

/** Returns the demo state (null until mounted, since it lives in localStorage) and keeps it in sync across components. */
export function useDemoState(): DemoState | null {
  const [state, setState] = useState<DemoState | null>(null);
  useEffect(() => {
    const sync = () => setState(loadDemoState());
    sync();
    window.addEventListener(DEMO_CHANGE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(DEMO_CHANGE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return state;
}
