
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = String(
  import.meta.env.VITE_SUPABASE_URL || ""
)
  .trim()
  .replace(/[\r\n]/g, "")
  .replace(/\/+$/, "");

const supabaseKey = String(
  import.meta.env.VITE_SUPABASE_ANON_KEY || ""
).trim();

if (!supabaseUrl || !supabaseKey) {
  throw new Error(
    "Konfigurasi Supabase belum lengkap."
  );
}

export const supabase = createClient(
  supabaseUrl,
  supabaseKey
);
