
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../createClient";
import Swal from "sweetalert2";

export default function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    username: "",
    email: "",
    password: "",
    confirm: "",
  });

  const [loading, setLoading] = useState(false);

  function handleChange(e) {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (loading) return;

    const username = form.username.trim();
    const email = form.email.trim().toLowerCase();

    if (username.length < 2) {
      return Swal.fire(
        "Registrasi gagal",
        "Username minimal 2 karakter.",
        "warning"
      );
    }

    if (form.password.length < 6) {
      return Swal.fire(
        "Registrasi gagal",
        "Password minimal 6 karakter.",
        "warning"
      );
    }

    if (form.password !== form.confirm) {
      return Swal.fire(
        "Registrasi gagal",
        "Konfirmasi password tidak cocok.",
        "warning"
      );
    }

    setLoading(true);

    try {
      // DAFTARKAN USER KE SUPABASE AUTH
      const { data, error } = await supabase.auth.signUp({
        email,
        password: form.password,
        options: {
          data: {
            username,
          },
        },
      });

      if (error) throw error;

      // JIKA KONFIRMASI EMAIL MASIH AKTIF
      if (!data.session) {
        await Swal.fire({
          icon: "info",
          title: "Periksa Email Kamu",
          text: "Jika pendaftaran berhasil, buka email untuk konfirmasi akun sebelum login.",
          confirmButtonColor: "#c9aa84",
        });

        navigate("/login", { replace: true });
        return;
      }

      // SESI LOGIN SUDAH DIBUAT
      // Profil otomatis dibuat oleh trigger database.
      // Tidak mengirim role dari browser.

      await Swal.fire({
        icon: "success",
        title: "Registrasi Berhasil!",
        text: `Selamat datang di Kopi Habitat, ${username}!`,
        timer: 1500,
        showConfirmButton: false,
      });

      navigate("/", { replace: true });
    } catch (err) {
      await Swal.fire({
        icon: "error",
        title: "Registrasi Gagal",
        text: err.message || "Terjadi kesalahan.",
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
          Daftar Kopi Habitat
        </h1>

        <p className="text-sm text-gray-500 dark:text-gray-400 text-center mb-7">
          Buat akun untuk mulai menikmati kopi favoritmu.
        </p>

        {[
          ["username", "Username", "text"],
          ["email", "Email", "email"],
          ["password", "Password", "password"],
          ["confirm", "Konfirmasi Password", "password"],
        ].map(([name, placeholder, type]) => (
          <input
            key={name}
            name={name}
            type={type}
            required
            minLength={name === "username" ? 2 : undefined}
            autoComplete={
              name === "email"
                ? "email"
                : name === "username"
                ? "username"
                : name === "password"
                ? "new-password"
                : "off"
            }
            value={form[name]}
            onChange={handleChange}
            placeholder={placeholder}
            className="w-full mb-4 px-4 h-12 rounded-xl border border-gray-300 dark:border-white/15 bg-gray-50 dark:bg-[#171717] text-gray-900 dark:text-white placeholder:text-gray-400 outline-none focus:border-[#c9aa84] transition-colors duration-300"
          />
        ))}

        <button
          type="submit"
          disabled={loading || !form.username.trim()}
          className="w-full h-12 mt-2 rounded-xl bg-[#c9aa84] text-[#21190f] font-bold hover:bg-[#e0c4a2] disabled:opacity-50 transition"
        >
          {loading ? "Memproses..." : "Register"}
        </button>

        <p className="text-sm text-center mt-6 text-gray-600 dark:text-gray-400">
          Sudah punya akun?{" "}
          <Link
            to="/login"
            className="text-[#a47c4c] dark:text-[#d4b996] font-semibold hover:underline"
          >
            Login
          </Link>
        </p>
      </form>
    </section>
  );
}
