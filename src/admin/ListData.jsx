import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../createClient";
import { getImageUrl, toRupiah } from "../lib/coffee";
import Swal from "sweetalert2";

const EMPTY_COFFEE = {
  coffee_name: "", coffee_description: "", coffee_ingredients: "", coffee_price: "", images: "",
};
const EMPTY_FOOD = {
  food_name: "", food_description: "", food_ingredients: "", food_price: "",
  images: "", is_available: true,
};
const EMPTY_BEAN = {
  name: "", description: "", price: "", weight: "250", region: "",
  flavor_profile: "", roast_level: "", grind_option: "Whole bean, Medium", images: "",
};

export default function ListData() {
  const [type, setType] = useState("coffees");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_COFFEE);
  const [imageFile, setImageFile] = useState(null);
  const [search, setSearch] = useState("");
  const [preview, setPreview] = useState("");
  const [fileInputKey, setFileInputKey] = useState(0);

  useEffect(() => {
    if (!imageFile) { setPreview(""); return; }
    const url = URL.createObjectURL(imageFile);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  const loadItems = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.from(type).select("*").order("created_at", { ascending: false });
    setLoading(false);
    if (error) await Swal.fire("Gagal memuat data", error.message, "error");
    setItems(data || []);
  }, [type]);

  useEffect(() => { void loadItems(); }, [loadItems]);

  function changeType(nextType) {
    setType(nextType);
    setSearch("");
    resetForm(nextType);
  }

  function resetForm(forType = type) {
    setEditingId(null);
    setForm(forType === "coffees" ? { ...EMPTY_COFFEE } : forType === "foods" ? { ...EMPTY_FOOD } : { ...EMPTY_BEAN });
    setImageFile(null);
    setFileInputKey((n) => n + 1);
  }

  function startEdit(item) {
    setEditingId(item.id);
    setImageFile(null);
    setFileInputKey((n) => n + 1);
    setForm(type === "beans" ? {
      ...item,
      grind_option: Array.isArray(item.grind_option) ? item.grind_option.join(", ") : (item.grind_option || ""),
    } : { ...item });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function changeForm(e) { setForm((old) => ({ ...old, [e.target.name]: e.target.value })); }

  async function uploadImage(file) {
    if (!file) return null;
    if (!file.type.startsWith("image/") || !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
      throw new Error("Gunakan gambar JPG, PNG, WEBP, atau GIF.");
    }
    if (file.size > 5 * 1024 * 1024) throw new Error("Ukuran gambar maksimal 5 MB.");
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const folder = type === "beans" ? "beans" : type === "foods" ? "foods" : "coffee";
    const path = `${folder}/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from("coffee_images").upload(path, file, { upsert: false, contentType: file.type });
    if (error) throw error;
    return path;
  }

  async function saveItem(e) {
    e.preventDefault();
    if (busy) return;
    if (!editingId && !imageFile) {
      await Swal.fire("Gambar wajib diisi", "Pilih foto produk saat menambah data.", "warning");
      return;
    }
    setBusy(true);
    let newImagePath = null;
    let databaseSaved = false;
    try {
      if (imageFile) newImagePath = await uploadImage(imageFile);
      const payload = type === "coffees" ? {
        coffee_name: form.coffee_name.trim(),
        coffee_description: form.coffee_description.trim(),
        coffee_ingredients: form.coffee_ingredients.trim(),
        coffee_price: Number(form.coffee_price),
        images: newImagePath || form.images || null,
      } : type === "foods" ? {
        food_name: form.food_name.trim(),
        food_description: form.food_description.trim(),
        food_ingredients: form.food_ingredients.trim(),
        food_price: Number(form.food_price),
        images: newImagePath || form.images || null,
        is_available: Boolean(form.is_available),
      } : {
        name: form.name.trim(), description: form.description.trim(),
        price: Number(form.price), weight: Number(form.weight),
        region: form.region.trim(), flavor_profile: form.flavor_profile.trim(),
        roast_level: form.roast_level.trim(),
        grind_option: form.grind_option.split(",").map((x) => x.trim()).filter(Boolean),
        images: newImagePath || form.images || null,
      };
      if (type === "beans" && payload.weight <= 0) throw new Error("Berat harus lebih dari 0 gram.");
      if ((type === "beans" ? payload.price : type === "foods" ? payload.food_price : payload.coffee_price) < 0) throw new Error("Harga tidak boleh negatif.");

      // Penting: Supabase update() tanpa select() bisa sukses tanpa
      // mengubah satu baris pun (misalnya RLS menolak baris target).
      // Verifikasi data terbaru sebelum menganggap upload berhasil.
      const result = editingId
        ? await supabase.from(type)
            .update(payload)
            .eq("id", editingId)
            .select("id, images")
            .maybeSingle()
        : await supabase.from(type)
            .insert(payload)
            .select("id, images")
            .maybeSingle();

      if (result.error) throw result.error;
      if (!result.data) {
        throw new Error(
          "Data tidak tersimpan. Periksa izin SELECT/UPDATE atau INSERT (RLS) tabel " + type + "."
        );
      }
      if (newImagePath && result.data.images !== newImagePath) {
        throw new Error("Path foto baru belum tersimpan di kolom images.");
      }

      databaseSaved = true;

      // Jangan hapus foto lama otomatis. Foto lama mungkin sedang dipakai
      // di pesanan / referensi lain. Hapus manual setelah verifikasi bila perlu.
      resetForm();
      await loadItems();
      await Swal.fire({
        icon: "success",
        title: "Berhasil",
        text: "Data dan foto produk berhasil disimpan.",
      });
    } catch (error) {
      if (newImagePath && !databaseSaved) {
        const { error: cleanupError } = await supabase.storage
          .from("coffee_images")
          .remove([newImagePath]);
        if (cleanupError) console.warn("Gagal membersihkan upload:", cleanupError.message);
      }
      await Swal.fire("Gagal menyimpan", error.message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function deleteItem(item) {
    const { isConfirmed } = await Swal.fire({
      title: "Hapus produk?", text: "Produk akan dihapus dari database.",
      icon: "warning", showCancelButton: true, confirmButtonText: "Ya, hapus", cancelButtonText: "Batal",
    });
    if (!isConfirmed) return;
    const { error } = await supabase.from(type).delete().eq("id", item.id);
    if (error) return Swal.fire("Gagal menghapus", error.message, "error");
    if (item.images && !/^https?:\/\//i.test(item.images)) {
      const path = item.images.includes("/") ? item.images : `images/${item.images}`;
      const { error: storageError } = await supabase.storage.from("coffee_images").remove([path]);
      if (storageError) console.warn("Foto belum terhapus:", storageError.message);
    }
    await loadItems();
    await Swal.fire("Terhapus", "Data berhasil dihapus.", "success");
  }

  const fields = type === "coffees" ? [
    ["coffee_name", "Nama kopi", "text"],
    ["coffee_description", "Deskripsi", "textarea"],
    ["coffee_ingredients", "Komposisi", "text"],
    ["coffee_price", "Harga (Rp)", "number"],
  ] : type === "foods" ? [
    ["food_name", "Nama makanan", "text"],
    ["food_description", "Deskripsi makanan", "textarea"],
    ["food_ingredients", "Komposisi", "text"],
    ["food_price", "Harga (Rp)", "number"],
  ] : [
    ["name", "Nama biji kopi", "text"],
    ["description", "Deskripsi", "textarea"],
    ["price", "Harga (Rp)", "number"],
    ["weight", "Berat (gram)", "number"],
    ["region", "Asal daerah", "text"],
    ["flavor_profile", "Profil rasa", "text"],
    ["roast_level", "Tingkat roasting", "text"],
    ["grind_option", "Opsi giling (pisahkan koma)", "text"],
  ];

  const filteredItems = useMemo(() => items.filter((item) => {
    const haystack = `${item.coffee_name || item.food_name || item.name || ""} ${item.coffee_description || item.food_description || item.description || ""}`.toLowerCase();
    return haystack.includes(search.toLowerCase().trim());
  }), [items, search]);

  const controlClass = "w-full rounded-xl border border-[#DDD6CA] dark:border-white/20 bg-white dark:bg-[#211f1f] px-4 py-3 text-sm text-[#29251F] dark:text-white placeholder:text-[#A39A8E] dark:placeholder:text-gray-500 outline-none transition-colors duration-300 ease-in-out focus:border-[#775A3A] dark:focus:border-[#c9aa84] focus:ring-2 focus:ring-[#CDB89A]/40 disabled:opacity-60";
  const pill = "inline-flex items-center justify-center rounded-xl px-5 py-3 text-sm font-semibold transition-colors duration-300 ease-in-out";
  const selectedName = type === "coffees" ? "Minuman Kopi" : type === "foods" ? "Makanan" : "Biji Kopi";

  return (
    <main className="min-h-screen bg-[#F7F5F0] dark:bg-[#221f1f] text-[#29251F] dark:text-white transition-colors duration-300 ease-in-out px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.3em] text-[#9C7951] dark:text-[#c9aa84] transition-colors duration-300">KOPIHABITAT / DASHBOARD</p>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Kelola Menu Kopi & Makanan</h1>
            <p className="mt-2 text-sm text-[#80796F] dark:text-gray-400 transition-colors duration-300">Atur produk, harga, dan foto yang tampil di website.</p>
          </div>
          <Link to="/profile" className="inline-flex w-fit items-center gap-2 rounded-xl border border-[#D9D2C6] dark:border-white/20 bg-white dark:bg-[#292727] px-5 py-3 text-sm font-semibold text-[#554B40] dark:text-white hover:bg-[#EEE9E1] dark:hover:bg-white/10 transition-colors duration-300">
            <span aria-hidden="true">←</span> Kembali ke profil
          </Link>
        </header>

        <section className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-3" aria-label="Ringkasan dashboard">
          <div className="rounded-2xl border border-[#EBE4D9] dark:border-white/10 bg-white dark:bg-[#111111] p-5 shadow-sm transition-colors duration-300 ease-in-out">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#9C8C7C] dark:text-[#c9aa84] transition-colors duration-300">Total produk aktif</p>
            <p className="mt-2 text-3xl font-extrabold">{loading ? "…" : items.length}</p>
            <p className="mt-1 text-xs text-[#80796F] dark:text-gray-400 transition-colors duration-300">{selectedName}</p>
          </div>
          <div className="rounded-2xl bg-[#30261F] dark:bg-[#111111] p-5 text-white transition-colors duration-300 ease-in-out shadow-sm sm:col-span-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#CDB89A]">Manajemen katalog</p>
            <p className="mt-2 text-xl font-bold">Satu panel untuk semua menu</p>
            <p className="mt-1 text-sm text-[#E1D6CB]">Tambah produk baru atau perbarui foto dan harga langsung ke Supabase.</p>
          </div>
        </section>

        <div className="mb-7 inline-flex flex-wrap gap-2 rounded-2xl border border-[#E5DED3] dark:border-white/10 bg-white dark:bg-[#111111] p-1.5 transition-colors duration-300 ease-in-out shadow-sm" role="tablist" aria-label="Jenis produk">
          {[["coffees", "☕ Minuman kopi"], ["beans", "◈ Biji kopi"], ["foods", "🍽️ Makanan"]].map(([key, label]) => (
            <button key={key} type="button" role="tab" aria-selected={type === key} onClick={() => changeType(key)}
              className={`${pill} ${type === key ? "bg-[#30261F] dark:bg-[#c9aa84] text-white dark:text-[#21190f] shadow-sm" : "text-[#75695C] dark:text-gray-300 hover:bg-[#F4EFE8] dark:hover:bg-white/10"}`}>
              {label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 items-start gap-7 xl:grid-cols-5">
          <section className="overflow-hidden rounded-2xl border border-[#EBE4D9] dark:border-white/10 bg-white dark:bg-[#111111] shadow-sm transition-colors duration-300 ease-in-out xl:col-span-2">
            <div className="border-b border-[#EEE8E0] dark:border-white/10 px-5 py-5 sm:px-6">
              <span className="mb-2 inline-block rounded-lg bg-[#F2E9DD] dark:bg-[#c9aa84]/15 px-3 py-1 text-xs font-semibold text-[#856440] dark:text-[#e0c4a2] transition-colors duration-300">{editingId ? "MODE EDIT" : "PRODUK BARU"}</span>
              <h2 className="text-xl font-bold">{editingId ? "Edit" : "Tambah"} {selectedName.toLowerCase()}</h2>
              <p className="mt-1 text-xs leading-5 text-[#8D8275] dark:text-gray-400 transition-colors duration-300">Isi informasi produk dan pilih foto yang sesuai dengan menu.</p>
            </div>
            <form onSubmit={saveItem} className="space-y-5 p-5 sm:p-6">
              {fields.map(([name, label, kind]) => (
                <label key={name} className="block">
                  <span className="mb-2 block text-sm font-semibold text-[#493C30] dark:text-gray-200 transition-colors duration-300">{label} <span className="text-[#A46C4A]">*</span></span>
                  {kind === "textarea" ? (
                    <textarea name={name} value={form[name] ?? ""} onChange={changeForm} required rows={3} className={`${controlClass} resize-y`} placeholder={`Masukkan ${label.toLowerCase()}`} />
                  ) : (
                    <input name={name} value={form[name] ?? ""} onChange={changeForm} type={kind}
                      min={kind === "number" ? "0" : undefined} required className={controlClass}
                      placeholder={kind === "number" ? "0" : `Masukkan ${label.toLowerCase()}`} />
                  )}
                </label>
              ))}
              {type === "foods" && (
                <label className="flex items-center gap-3 rounded-xl border border-[#DDD6CA] dark:border-white/20 bg-[#FBF8F4] dark:bg-[#211f1f] px-4 py-3 transition-colors duration-300">
                  <input type="checkbox" checked={Boolean(form.is_available)}
                    onChange={(e) => setForm((old) => ({ ...old, is_available: e.target.checked }))}
                    className="checkbox checkbox-sm" />
                  <span className="text-sm font-semibold">Makanan tersedia untuk dijual</span>
                </label>
              )}
              <div>
                <span className="mb-2 block text-sm font-semibold text-[#493C30] dark:text-gray-200 transition-colors duration-300">Foto produk <span className="text-[#A46C4A]">{editingId ? "(opsional)" : "*"}</span></span>
                <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#D9CBBB] dark:border-white/20 bg-[#FBF8F4] dark:bg-[#211f1f] px-4 py-6 text-center transition-colors duration-300 ease-in-out hover:border-[#A78462] dark:hover:border-[#c9aa84] hover:bg-[#F5EDE3] dark:hover:bg-[#292727]">
                  {preview || form.images ? (
                    <img src={preview || getImageUrl(form.images)} alt="Pratinjau foto produk" className="h-36 w-full rounded-xl object-contain" />
                  ) : (
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EAE0D2] dark:bg-[#3a322b] text-2xl" aria-hidden="true">↥</span>
                  )}
                  <span className="text-sm font-semibold">{imageFile ? imageFile.name : "Klik untuk memilih gambar"}</span>
                  <span className="text-xs text-[#938777] dark:text-gray-400">JPG, PNG, WEBP, atau GIF • Maks. 5 MB</span>
                  <input key={fileInputKey} type="file" accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={(e) => setImageFile(e.target.files?.[0] || null)} className="sr-only" />
                </label>
                {imageFile && <button type="button" onClick={() => { setImageFile(null); setFileInputKey((n) => n + 1); }} className="mt-2 text-xs font-semibold text-[#9A563D] dark:text-[#e3b6a2] hover:underline">Hapus foto pilihan</button>}
              </div>
              <div className="flex flex-col gap-3 border-t border-[#EFE8E0] dark:border-white/10 pt-5 sm:flex-row">
                <button type="submit" disabled={busy} className="flex-1 rounded-xl bg-[#37664D] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#28523D] disabled:cursor-wait disabled:opacity-60">
                  {busy ? "Menyimpan…" : editingId ? "Simpan perubahan" : "Tambah produk"}
                </button>
                <button type="button" onClick={() => resetForm()} className="rounded-xl border border-[#DAD1C5] dark:border-white/20 px-5 py-3 text-sm font-semibold text-[#67594A] dark:text-gray-200 hover:bg-[#F5F1EC] dark:hover:bg-white/10 transition-colors duration-300">
                  {editingId ? "Batal edit" : "Kosongkan"}
                </button>
              </div>
            </form>
          </section>

          <section className="min-w-0 overflow-hidden rounded-2xl border border-[#EBE4D9] dark:border-white/10 bg-white dark:bg-[#111111] shadow-sm transition-colors duration-300 ease-in-out xl:col-span-3">
            <div className="flex flex-col gap-4 border-b border-[#EEE8E0] dark:border-white/10 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div>
                <h2 className="text-xl font-bold">Daftar {selectedName.toLowerCase()}</h2>
                <p className="mt-1 text-xs text-[#8D8275] dark:text-gray-400 transition-colors duration-300">{filteredItems.length} dari {items.length} produk ditampilkan</p>
              </div>
              <input type="search" value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama atau deskripsi…" aria-label="Cari produk"
                className="w-full rounded-xl border border-[#DDD6CA] dark:border-white/20 bg-[#FAF8F5] dark:bg-[#211f1f] px-4 py-3 text-sm text-[#29251F] dark:text-white placeholder:text-gray-500 outline-none focus:border-[#9E805E] dark:focus:border-[#c9aa84] transition-colors duration-300 sm:max-w-64" />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] border-collapse text-left text-sm">
                <thead className="bg-[#FAF7F2] dark:bg-[#211f1f] text-xs uppercase tracking-wider text-[#8B8175] dark:text-gray-300 transition-colors duration-300">
                  <tr><th className="px-5 py-4 font-semibold">Produk</th><th className="px-4 py-4 font-semibold">Deskripsi</th><th className="px-4 py-4 font-semibold">Harga</th><th className="px-5 py-4 text-right font-semibold">Aksi</th></tr>
                </thead>
                <tbody className="divide-y divide-[#F0EBE4] dark:divide-white/10">
                  {filteredItems.map((item) => (
                    <tr key={item.id} className="transition-colors duration-300 hover:bg-[#FCFAF7] dark:hover:bg-white/5">
                      <td className="px-5 py-4">
                        <div className="flex min-w-[180px] items-center gap-3">
                          <img src={getImageUrl(item.images)} alt={item.coffee_name || item.food_name || item.name} className="h-14 w-14 shrink-0 rounded-xl bg-[#EEE6DC] dark:bg-[#39322c] object-cover" />
                          <div className="min-w-0"><p className="font-bold text-[#382C23] dark:text-white transition-colors duration-300">{item.coffee_name || item.food_name || item.name}</p><p className="mt-1 text-xs text-[#9B8E80] dark:text-gray-400">{type === "beans" ? `${item.weight || "–"} gram` : type === "foods" ? (item.is_available ? "Tersedia" : "Tidak tersedia") : "Minuman kopi"}</p></div>
                        </div>
                      </td>
                      <td className="max-w-44 px-4 py-4 text-[#7C7166] dark:text-gray-300 transition-colors duration-300"><p className="line-clamp-2 text-xs leading-5">{item.coffee_description || item.food_description || item.description || "–"}</p></td>
                      <td className="whitespace-nowrap px-4 py-4 font-bold text-[#634A31] dark:text-[#e0c4a2] transition-colors duration-300">{toRupiah(item.coffee_price ?? item.food_price ?? item.price)}</td>
                      <td className="px-5 py-4"><div className="flex justify-end gap-2">
                        <button type="button" onClick={() => startEdit(item)} className="rounded-lg bg-[#F0E6D9] dark:bg-[#c9aa84]/20 px-3 py-2 text-xs font-bold text-[#705032] dark:text-[#e0c4a2] hover:bg-[#E5D7C4] dark:hover:bg-[#c9aa84]/30 transition-colors duration-300">Edit</button>
                        <button type="button" onClick={() => void deleteItem(item)} className="rounded-lg bg-[#FBEAE5] dark:bg-red-500/10 px-3 py-2 text-xs font-bold text-[#A64C3C] dark:text-red-400 hover:bg-[#F6D6CE] dark:hover:bg-red-500/20 transition-colors duration-300">Hapus</button>
                      </div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {loading && <p className="px-6 py-10 text-center text-sm text-[#897C6F] dark:text-gray-400">Memuat data Supabase…</p>}
              {!loading && filteredItems.length === 0 && <div className="px-6 py-14 text-center"><p className="text-3xl">☕</p><p className="mt-2 font-semibold">{search ? "Produk tidak ditemukan" : "Belum ada produk"}</p><p className="mt-1 text-sm text-[#928575] dark:text-gray-400">{search ? "Coba kata kunci lain." : "Tambahkan produk lewat formulir di samping."}</p></div>}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
