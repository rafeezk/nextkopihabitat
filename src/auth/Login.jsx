
import { useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { supabase } from "../createClient";
import Swal from "sweetalert2";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();

    if (loading) return;
    setLoading(true);

    try {
      const { data, error } =
        await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        });

      if (error) throw error;

      if (!data.session) {
        throw new Error("Sesi login tidak berhasil dibuat.");
      }

      // KEMBALI KE HALAMAN YANG DITUJU
      const destination = location.state?.path;

      const safePath =
        typeof destination === "string" &&
        destination.startsWith("/") &&
        !destination.startsWith("//")
          ? destination
          : "/";

      navigate(safePath, { replace: true });
    } catch (err) {
      const message =
        err.code === "email_not_confirmed"
          ? "Email belum diverifikasi. Silakan periksa email atau hubungi admin."
          : err.code === "invalid_credentials"
          ? "Email atau password salah, atau akun belum bisa digunakan."
          : err.message || "Terjadi kesalahan.";

      await Swal.fire({
        icon: "error",
        title: "Login Gagal",
        text: message,
        confirmButtonColor: "#c9aa84",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="min-h-screen bg-[#F3F4F6] dark:bg-[#221f1f] flex items-center justify-center p-4 transition-colors duration-300">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#282726] p-7 sm:p-8 shadow-xl border border-gray-200 dark:border-white/10 text-gray-900 dark:text-white transition-colors duration-300"
      >
        <h1 className="text-2xl font-bold text-center mb-2">
          Login Kopi Habitat
        </h1>

        <p className="text-sm text-gray-500 dark:text-gray-400 text-center mb-7">
          Masuk untuk melanjutkan ke akun kamu.
        </p>

        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          className="w-full mb-4 px-4 h-12 rounded-xl border border-gray-300 dark:border-white/15 bg-gray-50 dark:bg-[#171717] text-gray-900 dark:text-white placeholder:text-gray-400 outline-none focus:border-[#c9aa84] transition-colors duration-300"
        />

        <input
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          className="w-full mb-4 px-4 h-12 rounded-xl border border-gray-300 dark:border-white/15 bg-gray-50 dark:bg-[#171717] text-gray-900 dark:text-white placeholder:text-gray-400 outline-none focus:border-[#c9aa84] transition-colors duration-300"
        />

        <button
          type="submit"
          disabled={loading}
          className="w-full h-12 mt-2 rounded-xl bg-[#c9aa84] text-[#21190f] font-bold hover:bg-[#e0c4a2] disabled:opacity-50 transition"
        >
          {loading ? "Memproses..." : "Login"}
        </button>

        <p className="text-sm text-center mt-6 text-gray-600 dark:text-gray-400">
          Belum punya akun?{" "}
          <Link
            to="/register"
            className="text-[#a47c4c] dark:text-[#d4b996] font-semibold hover:underline"
          >
            Daftar
          </Link>
        </p>
      </form>
    </section>
  );
}
