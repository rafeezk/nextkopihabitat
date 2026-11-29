
import { createClient } from "@supabase/supabase-js";

// Membersihkan spasi dan newline dari ENV
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
  ?.trim();

const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY
  ?.trim();

if (!supabaseUrl || !supabaseKey) {
  throw new Error(
    "VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY wajib diisi."
  );
}

export const supabase = createClient(
  supabaseUrl,
  supabaseKey
);
