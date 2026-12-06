// Browser-side Supabase client. Safe to import from client components.
import { createBrowserClient } from '@supabase/ssr';

export function createClient() {
  // The placeholders only apply when the env vars are missing (e.g. a preview deploy): they let pages
  // prerender instead of failing the build. Real requests need the real values, as before.
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'http://localhost:54321',
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? 'missing-anon-key'
  );
}
