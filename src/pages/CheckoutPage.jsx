import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import { useAuth } from "../auth/AuthProvider";
import { supabase } from "../createClient";
import { getImageUrl, toRupiah } from "../lib/coffee";

const EMPTY_ADDRESS = {
  label: "Rumah",
  recipient_name: "",
  phone: "",
  address_line: "",
  district: "",
  city: "",
  postal_code: "",
  notes: "",
};

const inputClass = "w-full rounded-xl border border-gray-300 dark:border-white/15 bg-white dark:bg-[#242424] text-gray-900 dark:text-white px-4 py-3 text-sm outline-none focus:border-[#c9aa84] transition-colors duration-300";
const DELIVERY_FEE = 10000;

const panelClass = "bg-white dark:bg-[#111111] border border-gray-200 dark:border-white/10 rounded-2xl p-5 sm:p-6 transition-colors duration-300 ease-in-out";

export default function CheckoutPage() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const cartIds = useMemo(() => {
    const raw = location.state?.cartIds;
    return Array.isArray(raw) ? [...new Set(raw.filter((n) => Number.isSafeInteger(Number(n)) && Number(n) > 0).map(Number))] : [];
  }, [location.state]);

  const foodCartIds = useMemo(() => {
    const raw = location.state?.foodCartIds;
    return Array.isArray(raw) ? [...new Set(raw.filter((n) => Number.isSafeInteger(Number(n)) && Number(n) > 0).map(Number))] : [];
  }, [location.state]);
  const [items, setItems] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [addressId, setAddressId] = useState("");
  const [addressForm, setAddressForm] = useState(EMPTY_ADDRESS);
  const [editingAddress, setEditingAddress] = useState(null);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
  const [fulfillment, setFulfillment] = useState("pickup");
  const [payment, setPayment] = useState("cash");
  const [orderNotes, setOrderNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState("");

  const total = useMemo(
    () => items.reduce((sum, item) => sum + Number(item.cart_total || 0) * item.price, 0),
    [items]
  );
  const deliveryFee = fulfillment === "delivery" ? DELIVERY_FEE : 0;
  const grandTotal = total + deliveryFee;
  const qty = useMemo(() => items.reduce((sum, item) => sum + Number(item.cart_total || 0), 0), [items]);

  useEffect(() => {
    let alive = true;
    async function fetchCheckout() {
      if (!user || (cartIds.length === 0 && foodCartIds.length === 0)) {
        if (alive) setLoading(false);
        return;
      }
      setLoading(true);
      const [cartResult, foodResult, addressResult] = await Promise.all([
        cartIds.length ? supabase.from("coffeecart")
          .select("id, id_user, cart_total, coffees(id, coffee_name, coffee_price, images)")
          .eq("id_user", user.id).in("id", cartIds).order("id")
          : Promise.resolve({ data: [], error: null }),
        foodCartIds.length ? supabase.from("foodcart")
          .select("id, id_user, cart_total, foods(id, food_name, food_price, images, is_available)")
          .eq("id_user", user.id).in("id", foodCartIds).order("id")
          : Promise.resolve({ data: [], error: null }),
        supabase.from("customer_addresses")
          .select("*").eq("user_id", user.id).order("is_default", { ascending: false }).order("created_at", { ascending: false }),
      ]);
      if (!alive) return;
      const problem = cartResult.error || foodResult.error || addressResult.error;
      setLoadError(problem?.message || "");
      const normalized = [
        ...(cartResult.data || []).map((item) => ({ ...item, type: "coffee", name: item.coffees?.coffee_name, price: Number(item.coffees?.coffee_price || 0), images: item.coffees?.images, valid: !!item.coffees })),
        ...(foodResult.data || []).map((item) => ({ ...item, type: "food", name: item.foods?.food_name, price: Number(item.foods?.food_price || 0), images: item.foods?.images, valid: !!item.foods && item.foods.is_available })),
      ];
      setItems(normalized);
      const saved = addressResult.data || [];
      setAddresses(saved);
      setAddressId((prev) => prev && saved.some((a) => String(a.id) === prev)
        ? prev : String(saved.find((a) => a.is_default)?.id || saved[0]?.id || ""));
      setLoading(false);
    }
    void fetchCheckout();
    return () => { alive = false; };
  }, [user?.id, cartIds, foodCartIds]);

  function startNewAddress() {
    setEditingAddress(null);
    setAddressForm({ ...EMPTY_ADDRESS });
    setShowAddressForm(true);
  }

  function startEditAddress(address) {
    setEditingAddress(address.id);
    setAddressForm(Object.fromEntries(Object.keys(EMPTY_ADDRESS).map((key) => [key, address[key] || ""])));
    setShowAddressForm(true);
  }

  async function reloadAddresses(preferredId) {
    const { data, error } = await supabase.from("customer_addresses")
      .select("*").eq("user_id", user.id)
      .order("is_default", { ascending: false }).order("created_at", { ascending: false });
    if (error) throw error;
    setAddresses(data || []);
    setAddressId(String(preferredId || data?.find((a) => a.is_default)?.id || data?.[0]?.id || ""));
  }

  async function saveAddress(e) {
    e.preventDefault();
    if (!user || savingAddress) return;
    setSavingAddress(true);
    try {
      const payload = Object.fromEntries(Object.entries(addressForm).map(([key, value]) => [key, value.trim()]));
      if (!payload.recipient_name || !payload.phone || !payload.address_line || !payload.city) {
        throw new Error("Nama penerima, telepon, jalan, dan kota wajib diisi.");
      }
      const query = editingAddress
        ? supabase.from("customer_addresses").update({ ...payload, updated_at: new Date().toISOString() })
          .eq("id", editingAddress).eq("user_id", user.id).select("id").single()
        : supabase.from("customer_addresses").insert({ ...payload, user_id: user.id, is_default: addresses.length === 0 })
          .select("id").single();
      const { data, error } = await query;
      if (error) throw error;
      await reloadAddresses(data.id);
      setShowAddressForm(false);
      setEditingAddress(null);
      await Swal.fire("Alamat tersimpan", "Alamat tersimpan di akun Supabase kamu.", "success");
    } catch (err) {
      await Swal.fire("Gagal menyimpan alamat", err.message, "error");
    } finally {
      setSavingAddress(false);
    }
  }

  async function setDefaultAddress(id) {
    if (!user || savingAddress) return;
    setSavingAddress(true);
    try {
      // Default hanya penanda kenyamanan; RLS menjaga alamat milik tiap user.
      const { error: resetError } = await supabase.from("customer_addresses")
        .update({ is_default: false }).eq("user_id", user.id).eq("is_default", true);
      if (resetError) throw resetError;
      const { error } = await supabase.from("customer_addresses")
        .update({ is_default: true }).eq("id", id).eq("user_id", user.id);
      if (error) throw error;
      await reloadAddresses(id);
    } catch (err) {
      await Swal.fire("Gagal mengatur alamat", err.message, "error");
    } finally { setSavingAddress(false); }
  }

  async function deleteAddress(id) {
    const { isConfirmed } = await Swal.fire({
      title: "Hapus alamat tersimpan?", icon: "warning", showCancelButton: true,
      confirmButtonText: "Hapus", cancelButtonText: "Batal",
    });
    if (!isConfirmed) return;
    const { error } = await supabase.from("customer_addresses")
      .delete().eq("id", id).eq("user_id", user.id);
    if (error) return Swal.fire("Gagal menghapus", error.message, "error");
    try { await reloadAddresses(); } catch (err) { await Swal.fire("Gagal memuat alamat", err.message, "error"); }
  }

  async function placeOrder(e) {
    e.preventDefault();
    if (busy || loading) return;
    if ((cartIds.length + foodCartIds.length) === 0 || items.length !== (cartIds.length + foodCartIds.length) || items.some((i) => !i.valid)) {
      return Swal.fire("Periksa keranjang", "Ada produk yang berubah. Kembali ke keranjang dan pilih ulang.", "warning");
    }
    if (fulfillment === "delivery" && !addressId) {
      return Swal.fire("Alamat diperlukan", "Pilih atau simpan alamat pengantaran dahulu.", "warning");
    }
    const { isConfirmed } = await Swal.fire({
      title: "Konfirmasi pesanan?",
      html: `${qty} item · Total ${toRupiah(grandTotal)} (termasuk ongkir ${toRupiah(deliveryFee)})<br/>${fulfillment === "pickup" ? "Pickup di toko" : "Antar ke alamat"}<br/>${payment === "cash" ? "Bayar tunai" : "Transfer bank manual"}`,
      icon: "question", showCancelButton: true,
      confirmButtonText: "Ya, buat pesanan", cancelButtonText: "Periksa lagi",
      confirmButtonColor: "#a47c4c",
    });
    if (!isConfirmed) return;

    setBusy(true);
    try {
      const { data: orderId, error } = await supabase.rpc("kopi_place_order_mixed", {
        p_food_cart_ids: foodCartIds,
        p_cart_ids: cartIds,
        p_fulfillment_method: fulfillment,
        p_payment_method: payment,
        p_address_id: fulfillment === "delivery" ? Number(addressId) : null,
        p_order_notes: orderNotes.trim() || null,
      });
      if (error) throw error;
      window.dispatchEvent(new Event("coffeecart:updated"));
      window.dispatchEvent(new Event("foodcart:updated"));
      await Swal.fire({
        icon: "success", title: `Pesanan #${orderId} dibuat`,
        text: payment === "bank_transfer"
          ? "Pembayaran belum terverifikasi. Hubungi toko untuk instruksi transfer dan konfirmasi pembayaran."
          : "Pembayaran tunai dilakukan ketika pesanan diambil / diterima.",
        confirmButtonColor: "#a47c4c",
      });
      navigate("/history", { replace: true });
    } catch (err) {
      await Swal.fire("Pesanan gagal dibuat", err.message, "error");
    } finally { setBusy(false); }
  }

  return (
    <main className="min-h-screen bg-[#F3F4F6] dark:bg-[#211f1f] text-gray-900 dark:text-white px-4 py-8 sm:px-6 transition-colors duration-300 ease-in-out">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between gap-3 mb-7">
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] uppercase text-[#a47c4c] dark:text-[#c9aa84]">NewLight / Checkout</p>
            <h1 className="text-3xl font-bold mt-2">Konfirmasi & Pembayaran</h1>
            <p className="text-sm mt-2 text-gray-500 dark:text-gray-400">Periksa menu, pilih pengambilan, dan metode pembayaran.</p>
          </div>
          <Link to="/cart" className="text-sm text-[#956f49] dark:text-[#dbc09a] whitespace-nowrap hover:underline">← Keranjang</Link>
        </div>

        {loading && <div className={panelClass}>Memuat pesanan dan alamat...</div>}
        {!loading && loadError && <div className="rounded-xl bg-red-50 text-red-700 p-4 mb-5">{loadError}</div>}
        {!loading && ((cartIds.length + foodCartIds.length) === 0 || items.length !== (cartIds.length + foodCartIds.length) || items.some((item) => !item.valid)) && (
          <div className={panelClass}>
            <p className="font-semibold">Pilihan produk tidak lengkap atau keranjang sudah berubah.</p>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">Pilih ulang produk dari halaman Cart, lalu klik Lanjut ke Pembayaran.</p>
            <Link to="/cart" className="inline-block mt-4 text-[#a47c4c] dark:text-[#c9aa84] underline">Kembali ke Cart</Link>
          </div>
        )}

        {!loading && !loadError && items.length > 0 && items.length === (cartIds.length + foodCartIds.length) && items.every((i) => i.valid) && (
          <form onSubmit={placeOrder} className="grid lg:grid-cols-[1.35fr_1fr] gap-5 items-start">
            <div className="space-y-5">
              <section className={panelClass}>
                <h2 className="text-lg font-bold mb-4">1. Konfirmasi menu</h2>
                <div className="space-y-4">
                  {items.map((item) => (
                    <div key={`${item.type}:${item.id}`} className="flex items-center gap-4 border-b last:border-0 border-gray-200 dark:border-white/10 pb-4 last:pb-0">
                      <img src={item.images ? getImageUrl(item.images) : "/images/profile.png"} alt={item.name} className="w-16 h-16 rounded-xl bg-[#f5f2ee] object-contain shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-sm">{item.name} ({item.type === "food" ? "Makanan" : "Kopi"})</p>
                        <p className="text-xs mt-1 text-gray-500 dark:text-gray-400">{item.cart_total} × {toRupiah(item.price)}</p>
                      </div>
                      <p className="text-sm font-bold whitespace-nowrap">{toRupiah(item.cart_total * item.price)}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section className={panelClass}>
                <h2 className="text-lg font-bold mb-4">2. Metode pengambilan</h2>
                <div className="grid sm:grid-cols-2 gap-3">
                  {[["pickup", "Pickup", "Ambil pesanan langsung di toko"], ["delivery", "Antar", "Kirim ke alamat tersimpan"]].map(([value, label, description]) => (
                    <label key={value} className={`block cursor-pointer rounded-xl border p-4 transition-colors ${fulfillment === value ? "border-[#c9aa84] bg-[#c9aa84]/10" : "border-gray-200 dark:border-white/15"}`}>
                      <input type="radio" name="fulfillment" value={value} checked={fulfillment === value} onChange={() => setFulfillment(value)} className="accent-[#a47c4c] mr-2" />
                      <span className="font-semibold">{label}</span>
                      <p className="text-xs mt-2 text-gray-500 dark:text-gray-400">{description}</p>
                    </label>
                  ))}
                </div>

                {fulfillment === "delivery" && (
                  <div className="mt-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-sm">Alamat pengantaran</h3>
                      <button type="button" onClick={startNewAddress} className="text-sm font-semibold text-[#a47c4c] dark:text-[#c9aa84]">+ Tambah alamat</button>
                    </div>
                    {addresses.length === 0 && <p className="text-sm text-gray-500 dark:text-gray-400">Belum ada alamat. Tambahkan alamat sebelum membuat pesanan.</p>}
                    {addresses.map((address) => (
                      <div key={address.id} className={`rounded-xl border p-4 ${addressId === String(address.id) ? "border-[#c9aa84]" : "border-gray-200 dark:border-white/15"}`}>
                        <label className="flex items-start gap-3 cursor-pointer">
                          <input type="radio" name="delivery_address" checked={addressId === String(address.id)} onChange={() => setAddressId(String(address.id))} className="accent-[#a47c4c] mt-1" />
                          <span className="flex-1 min-w-0">
                            <span className="block font-semibold text-sm">{address.label} {address.is_default && <span className="text-xs text-[#a47c4c]">· Utama</span>}</span>
                            <span className="block text-sm mt-1">{address.recipient_name} · {address.phone}</span>
                            <span className="block text-xs mt-1 text-gray-500 dark:text-gray-400 break-words">{[address.address_line, address.district, address.city, address.postal_code].filter(Boolean).join(", ")}</span>
                          </span>
                        </label>
                        <div className="flex flex-wrap gap-4 mt-3 ml-6 text-xs font-semibold text-[#a47c4c] dark:text-[#c9aa84]">
                          <button type="button" onClick={() => startEditAddress(address)}>Edit</button>
                          {!address.is_default && <button type="button" disabled={savingAddress} onClick={() => void setDefaultAddress(address.id)}>Jadikan utama</button>}
                          <button type="button" onClick={() => void deleteAddress(address.id)} className="text-red-500">Hapus</button>
                        </div>
                      </div>
                    ))}

                    {showAddressForm && (
                      <div className="border border-[#c9aa84]/60 rounded-xl p-4 space-y-3">
                        <h4 className="font-bold text-sm">{editingAddress ? "Edit alamat" : "Alamat baru"}</h4>
                        {[['label', 'Label (Rumah/Kantor)'], ['recipient_name', 'Nama penerima *'], ['phone', 'Nomor HP *'], ['address_line', 'Alamat lengkap / jalan *'], ['district', 'Kecamatan'], ['city', 'Kota / Kabupaten *'], ['postal_code', 'Kode pos'], ['notes', 'Patokan / catatan alamat']].map(([key, label]) => (
                          <label key={key} className="block text-xs text-gray-600 dark:text-gray-300">
                            {label}
                            <input type="text" value={addressForm[key]} required={['recipient_name','phone','address_line','city'].includes(key)} maxLength={key === 'notes' ? 300 : 250} onChange={(e) => setAddressForm((old) => ({ ...old, [key]: e.target.value }))} className={`${inputClass} mt-1`} />
                          </label>
                        ))}
                        <div className="flex gap-3">
                          <button type="button" disabled={savingAddress} onClick={() => { const fakeEvent = { preventDefault: () => {} }; void saveAddress(fakeEvent); }} className="rounded-xl bg-[#c9aa84] text-[#17120e] px-5 py-2.5 font-semibold text-sm disabled:opacity-50">{savingAddress ? "Menyimpan..." : "Simpan alamat"}</button>
                          <button type="button" onClick={() => setShowAddressForm(false)} className="text-sm">Batal</button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </section>

              <section className={panelClass}>
                <h2 className="text-lg font-bold mb-4">3. Metode pembayaran</h2>
                <div className="space-y-3">
                  {[["cash", "Bayar tunai", fulfillment === "pickup" ? "Bayar saat mengambil pesanan" : "Bayar saat pesanan diantar"], ["bank_transfer", "Transfer bank (manual)", "Menunggu instruksi rekening dan verifikasi dari toko"]].map(([value, label, description]) => (
                    <label key={value} className={`flex gap-3 cursor-pointer border rounded-xl p-4 transition-colors ${payment === value ? "border-[#c9aa84] bg-[#c9aa84]/10" : "border-gray-200 dark:border-white/15"}`}>
                      <input type="radio" name="payment" value={value} checked={payment === value} onChange={() => setPayment(value)} className="accent-[#a47c4c]" />
                      <span><span className="block font-semibold text-sm">{label}</span><span className="block text-xs mt-1 text-gray-500 dark:text-gray-400">{description}</span></span>
                    </label>
                  ))}
                </div>
                {payment === "bank_transfer" && <p className="mt-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 p-3 text-xs text-amber-900 dark:text-amber-200">Tidak ada pembayaran otomatis di website. Pesanan berstatus pending; toko harus mengirim instruksi transfer dan memverifikasi pembayaran secara manual.</p>}
              </section>
              <section className={panelClass}>
                <label className="text-sm font-semibold block mb-2" htmlFor="orderNotes">Catatan pesanan (opsional)</label>
                <textarea id="orderNotes" value={orderNotes} onChange={(e) => setOrderNotes(e.target.value)} maxLength={500} rows={3} placeholder="Contoh: Kurangi es, hubungi sebelum diantar" className={inputClass} />
              </section>
            </div>

            <aside className={`${panelClass} lg:sticky lg:top-5`}>
              <h2 className="text-lg font-bold mb-5">Ringkasan pembayaran</h2>
              <div className="flex justify-between text-sm mb-3"><span className="text-gray-500 dark:text-gray-400">Jumlah produk</span><span>{qty} item</span></div>
              <div className="flex justify-between text-sm mb-3"><span className="text-gray-500 dark:text-gray-400">Subtotal produk</span><span>{toRupiah(total)}</span></div>
              <div className="flex justify-between text-sm mb-4"><span className="text-gray-500 dark:text-gray-400">Pengambilan</span><span>{fulfillment === "pickup" ? "Pickup" : "Antar"}</span></div>
              <div className="flex justify-between text-sm mb-4"><span className="text-gray-500 dark:text-gray-400">Ongkos antar</span><span>{toRupiah(deliveryFee)}{fulfillment === "delivery" ? " / pengantaran" : ""}</span></div>
              <div className="flex justify-between items-center font-bold border-t border-gray-200 dark:border-white/10 pt-4"><span>Total bayar</span><span className="text-xl">{toRupiah(grandTotal)}</span></div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-3">Harga produk dihitung ulang oleh Supabase saat pesanan dibuat. Status pembayaran awal: pending.</p>
              <button type="submit" disabled={busy || (fulfillment === "delivery" && !addressId)} className="mt-6 w-full py-3 rounded-xl bg-[#c9aa84] text-[#17120e] font-bold hover:bg-[#e0c4a2] disabled:opacity-50 disabled:cursor-not-allowed transition-colors">{busy ? "Menyimpan pesanan..." : "Konfirmasi & Buat Pesanan"}</button>
              <Link to="/cart" className="block mt-4 text-center text-sm text-gray-500 dark:text-gray-400 hover:underline">Ubah keranjang</Link>
            </aside>
          </form>
        )}
      </div>
    </main>
  );
}
