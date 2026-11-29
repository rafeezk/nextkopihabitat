import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import { supabase } from "../createClient";
import Swal from "sweetalert2";

const DEFAULT_AVATAR = "/images/profile.png";
const BUCKET = "profile_avatars";

function resolveAvatar(value) {
  if (!value) return DEFAULT_AVATAR;
  if (/^https?:\/\//i.test(value)) return value;
  const { data } = supabase.storage.from(BUCKET).getPublicUrl(value);
  return data.publicUrl || DEFAULT_AVATAR;
}

export default function ProfilePage() {
  const { user, username, role, phone, avatarUrl, logout, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ username: "", email: "", phone: "" });
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");

  useEffect(() => {
    let active = true;
    if (!user?.id) return;
    async function loadProfile() {
      const { data, error } = await supabase
        .from("profiles")
        .select("username, phone, avatar_url")
        .eq("id", user.id)
        .maybeSingle();
      if (!active) return;
      if (error) console.error("Gagal membaca profil:", error.message);
      setProfile(data || {});
    }
    void loadProfile();
    return () => { active = false; };
  }, [user?.id]);

  useEffect(() => {
    if (!photoFile) { setPhotoPreview(""); return; }
    const url = URL.createObjectURL(photoFile);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photoFile]);

  function openEditor() {
    setForm({
      username: profile?.username || username || "",
      email: user?.email || "",
      phone: profile?.phone || phone || "",
    });
    setPhotoFile(null);
    setIsEditing(true);
  }

  function closeEditor() {
    if (saving) return;
    setIsEditing(false);
    setPhotoFile(null);
  }

  function handlePickPhoto(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const types = ["image/jpeg", "image/png", "image/webp"];
    if (!types.includes(file.type) || file.size > 3 * 1024 * 1024) {
      void Swal.fire("Foto tidak valid", "Gunakan JPG, PNG, atau WEBP maksimal 3 MB.", "warning");
      e.target.value = "";
      return;
    }
    setPhotoFile(file);
  }

  async function handleSave(e) {
    e.preventDefault();
    if (saving || !user) return;

    const name = form.username.trim();
    const nextEmail = form.email.trim().toLowerCase();
    const phone = form.phone.trim();
    const oldEmail = (user.email || "").toLowerCase();
    if (name.length < 2) {
      return Swal.fire("Nama tidak valid", "Username minimal 2 karakter.", "warning");
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) {
      return Swal.fire("Email tidak valid", "Masukkan alamat email yang benar.", "warning");
    }
    if (phone && !/^\+?[0-9\s-]{8,20}$/.test(phone)) {
      return Swal.fire("Nomor tidak valid", "Gunakan 8–20 digit (boleh diawali +, spasi, atau tanda -).", "warning");
    }

    setSaving(true);
    let uploadedPath = null;
    let profileSaved = false;
    try {
      if (photoFile) {
        const ext = photoFile.type === "image/png" ? "png" : photoFile.type === "image/webp" ? "webp" : "jpg";
        uploadedPath = `${user.id}/${crypto.randomUUID()}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from(BUCKET)
          .upload(uploadedPath, photoFile, { upsert: false, contentType: photoFile.type });
        if (uploadError) throw uploadError;
      }

      const update = { username: name, phone: phone || null };
      if (uploadedPath) update.avatar_url = uploadedPath;
      const { data: updatedProfile, error: profileError } = await supabase
        .from("profiles")
        .update(update)
        .eq("id", user.id)
        .select("username, phone, avatar_url")
        .single();
      if (profileError) throw profileError;
      profileSaved = true;
      setProfile(updatedProfile);
      if (refreshProfile) {
        const result = await refreshProfile();
        if (result?.error) console.warn("Gagal menyinkronkan profil:", result.error.message);
      }

      // Email autentikasi diubah terpisah. Supabase dapat mengharuskan
      // konfirmasi melalui email lama dan/atau email baru.
      let emailChangeRequested = false;
      let emailError = null;
      if (nextEmail !== oldEmail) {
        const { error } = await supabase.auth.updateUser({ email: nextEmail });
        if (error) emailError = error;
        else emailChangeRequested = true;
      }

      // Bersihkan foto lama hanya jika path memang milik user dan bukan URL.
      const oldAvatar = profile?.avatar_url;
      if (uploadedPath && oldAvatar && oldAvatar.startsWith(`${user.id}/`)) {
        const { error } = await supabase.storage.from(BUCKET).remove([oldAvatar]);
        if (error) console.warn("Foto lama belum dapat dihapus:", error.message);
      }

      setPhotoFile(null);
      setIsEditing(false);
      if (emailError) {
        await Swal.fire("Profil tersimpan", `Nama, nomor telepon, dan foto berhasil disimpan, tetapi perubahan email gagal: ${emailError.message}`, "warning");
      } else if (emailChangeRequested) {
        await Swal.fire("Profil tersimpan", "Perubahan email diminta. Periksa email lama dan/atau email baru untuk konfirmasi sesuai pengaturan Supabase. Sebelum dikonfirmasi, email login bisa tetap yang lama.", "info");
      } else {
        await Swal.fire("Berhasil", "Profil berhasil diperbarui.", "success");
      }
    } catch (error) {
      if (uploadedPath && !profileSaved) {
        await supabase.storage.from(BUCKET).remove([uploadedPath]);
      }
      await Swal.fire("Gagal menyimpan profil", error.message || "Terjadi kesalahan.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    const { isConfirmed } = await Swal.fire({
      title: "Yakin ingin logout?",
      text: "Kamu akan keluar dari akun Kopi Habitat.",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Ya, Logout",
      cancelButtonText: "Batal",
      confirmButtonColor: "#c9aa84",
      cancelButtonColor: "#555",
    });
    if (!isConfirmed) return;
    try {
      const { error } = await logout();
      if (error) throw error;
      navigate("/", { replace: true });
    } catch (error) {
      await Swal.fire("Gagal logout", error.message, "error");
    }
  }

  const displayName = profile?.username || username || "Pengguna Kopi Habitat";
  const avatarSrc = resolveAvatar(profile?.avatar_url || avatarUrl);
  const secondaryButton = "h-11 flex items-center justify-center rounded-xl border border-gray-300 dark:border-white/20 font-semibold text-sm hover:bg-gray-100 dark:hover:bg-white/10 transition-colors duration-300";

  return (
    <main className="min-h-screen bg-[#F3F4F6] dark:bg-[#221f1f] text-gray-900 dark:text-white px-4 sm:px-6 py-12 transition-colors duration-300">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold">My Profile</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-2 text-sm">Informasi akun Kopi Habitat kamu.</p>
        </div>

        <div className="bg-white dark:bg-[#292727] rounded-2xl overflow-hidden border border-gray-200 dark:border-white/10 shadow-xl transition-colors duration-300">
          <div className="relative h-40 sm:h-48 bg-[#171717]">
            <img src="/images/profilebg.png" alt="Background profil" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-black/10" />
          </div>
          <div className="relative px-5 sm:px-8 pb-8">
            <div className="flex justify-center -mt-14 relative z-10">
              <img src={avatarSrc} alt="Avatar profil" className="w-28 h-28 rounded-full border-4 border-white dark:border-[#292727] object-cover shadow-lg bg-gray-200" />
            </div>
            <div className="text-center mt-4">
              <h2 className="text-2xl font-bold tracking-tight break-words">{displayName}</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-2 break-all">{user?.email || "-"}</p>
              <div className="flex justify-center mt-4">
                <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#c9aa84]/15 border border-[#c9aa84]/30 text-[#a47c4c] dark:text-[#e1c5a1] text-xs font-semibold uppercase tracking-wider">
                  <span className="w-2 h-2 rounded-full bg-[#c9aa84]" />{role || "user"}
                </span>
              </div>
            </div>

            <div className="border-t border-gray-200 dark:border-white/10 my-7" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-7">
              {[
                ["Username", displayName],
                ["Email", user?.email || "-"],
                ["Nomor Telepon", profile?.phone || phone || "Belum ditambahkan"],
              ].map(([label, value]) => (
                <div key={label} className="bg-gray-50 dark:bg-[#211f1f] rounded-xl px-5 py-4 border border-gray-100 dark:border-white/5 transition-colors duration-300">
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">{label}</p>
                  <p className="font-semibold text-sm break-words">{value}</p>
                </div>
              ))}
            </div>
            <div className={`grid grid-cols-2 ${role === "admin" ? "sm:grid-cols-3" : "sm:grid-cols-2"} gap-3`}>
              <Link to="/" className={secondaryButton}>Beranda</Link>
              <Link to="/history" className={secondaryButton}>Riwayat</Link>
              {role === "admin" && (
                <Link to="/admin" className="h-11 flex items-center justify-center rounded-xl bg-[#c9aa84] text-[#21190f] font-semibold text-sm hover:bg-[#e0c4a2] transition-colors">Kelola Produk</Link>
              )}
              <div className={`col-span-2 grid grid-cols-2 gap-3 ${role === "admin" ? "sm:col-span-3" : "sm:col-span-2"}`}>
                <button type="button" onClick={openEditor} className={secondaryButton}>✎ Edit Profile</button>
                <button type="button" onClick={() => void handleLogout()} className="h-11 flex items-center justify-center rounded-xl bg-[#a85646] text-white font-semibold text-sm hover:bg-[#bf6655] transition-colors">Logout</button>
              </div>
            </div>
          </div>
        </div>
        <p className="text-center text-xs text-gray-500 mt-7">Kopi Habitat — Crafted with care.</p>
      </div>

      {isEditing && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 px-4 py-6" onMouseDown={(e) => { if (e.target === e.currentTarget) closeEditor(); }}>
          <div role="dialog" aria-modal="true" aria-labelledby="edit-profile-title" className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#292727] text-gray-900 dark:text-white p-6 sm:p-7 shadow-2xl border border-gray-200 dark:border-white/10 transition-colors duration-300">
            <div className="flex items-start justify-between gap-4 mb-6">
              <div>
                <h2 id="edit-profile-title" className="text-xl font-bold">Edit Profile</h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Perbarui foto dan informasi akun kamu.</p>
              </div>
              <button type="button" disabled={saving} onClick={closeEditor} className="text-2xl text-gray-500 hover:text-gray-900 dark:hover:text-white" aria-label="Tutup">×</button>
            </div>
            <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
              <div className="flex flex-col items-center gap-3">
                <img src={photoPreview || avatarSrc} alt="Preview avatar" className="w-24 h-24 object-cover rounded-full border-4 border-[#c9aa84]/50" />
                <label className="cursor-pointer rounded-lg px-4 py-2 border border-gray-300 dark:border-white/20 text-sm font-semibold hover:bg-gray-100 dark:hover:bg-white/10">
                  Ganti Foto Profil
                  <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handlePickPhoto} className="sr-only" />
                </label>
                <p className="text-xs text-gray-500 dark:text-gray-400">JPG, PNG, WEBP • Maksimal 3 MB</p>
              </div>
              {[
                ["Username", "username", "text", "username"],
                ["Email", "email", "email", "email"],
                ["Nomor Telepon", "phone", "tel", "tel"],
              ].map(([label, key, type, autoComplete]) => (
                <label key={key} className="block">
                  <span className="block text-sm font-semibold mb-2">{label}</span>
                  <input type={type} autoComplete={autoComplete} required={key !== "phone"} value={form[key]}
                    onChange={(e) => setForm((old) => ({ ...old, [key]: e.target.value }))}
                    placeholder={key === "phone" ? "Contoh: 081234567890" : label}
                    className="w-full h-11 px-4 rounded-xl bg-gray-50 dark:bg-[#171717] border border-gray-300 dark:border-white/15 outline-none focus:border-[#c9aa84] transition-colors duration-300" />
                </label>
              ))}
              <p className="text-xs text-gray-500 dark:text-gray-400 leading-5">Perubahan email dapat memerlukan konfirmasi dari email lama atau baru sebelum berlaku untuk login.</p>
              <div className="grid grid-cols-2 gap-3 pt-2">
                <button type="button" disabled={saving} onClick={closeEditor} className="h-11 rounded-xl border border-gray-300 dark:border-white/20 font-semibold disabled:opacity-50">Batal</button>
                <button type="submit" disabled={saving} className="h-11 rounded-xl bg-[#c9aa84] text-[#21190f] font-bold hover:bg-[#e0c4a2] disabled:opacity-50">{saving ? "Menyimpan..." : "Simpan Perubahan"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
