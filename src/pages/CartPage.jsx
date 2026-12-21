import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import { supabase } from "../createClient";
import { getImageUrl, toRupiah } from "../lib/coffee";
import Swal from "sweetalert2";

// ID coffeecart dan foodcart bisa sama, jadi selalu sertakan jenisnya.
const itemKey = (item) => `${item.type}:${item.id}`;
const cartTable = (item) => item.type === "food" ? "foodcart" : "coffeecart";

export default function CartPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [checked, setChecked] = useState({});
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  const loadCart = useCallback(async () => {
    if (!user) {
      setItems([]);
      setChecked({});
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const [coffeeResult, foodResult] = await Promise.all([
        supabase.from("coffeecart")
          .select("id, id_user, id_product, cart_total, coffees(id, coffee_name, coffee_price, images)")
          .eq("id_user", user.id).order("id"),
        supabase.from("foodcart")
          .select("id, id_user, id_product, cart_total, foods(id, food_name, food_price, images, is_available)")
          .eq("id_user", user.id).order("id"),
      ]);
      if (coffeeResult.error) throw coffeeResult.error;
      if (foodResult.error) throw foodResult.error;

      const combined = [
        ...(coffeeResult.data || []).map((item) => ({
          ...item,
          type: "coffee",
          product: item.coffees,
          name: item.coffees?.coffee_name || "Produk kopi tidak tersedia",
          price: Number(item.coffees?.coffee_price || 0),
        })),
        ...(foodResult.data || []).map((item) => ({
          ...item,
          type: "food",
          product: item.foods,
          name: item.foods?.food_name || "Makanan tidak tersedia",
          price: Number(item.foods?.food_price || 0),
        })),
      ];

      setItems(combined);
      const validIds = new Set(combined.map(itemKey));
      setChecked((old) => Object.fromEntries(
        Object.entries(old).filter(([key]) => validIds.has(key))
      ));
    } catch (err) {
      await Swal.fire("Gagal membaca keranjang", err.message || "Terjadi kesalahan.", "error");
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => { void loadCart(); }, [loadCart]);

  // Perbarui data ketika tombol +Cart dipakai di halaman Coffee/Food.
  useEffect(() => {
    const refresh = () => void loadCart();
    window.addEventListener("coffeecart:updated", refresh);
    window.addEventListener("foodcart:updated", refresh);
    return () => {
      window.removeEventListener("coffeecart:updated", refresh);
      window.removeEventListener("foodcart:updated", refresh);
    };
  }, [loadCart]);

  const selectedItems = useMemo(
    () => items.filter((item) => Boolean(checked[itemKey(item)])),
    [items, checked]
  );
  const allSelected = items.length > 0 && items.every((item) => Boolean(checked[itemKey(item)]));
  const selectedQuantity = selectedItems.reduce((sum, item) => sum + Number(item.cart_total || 0), 0);
  const total = selectedItems.reduce(
    (sum, item) => sum + Number(item.cart_total || 0) * item.price, 0
  );

  function notifyCartUpdated() {
    window.dispatchEvent(new Event("coffeecart:updated"));
    window.dispatchEvent(new Event("foodcart:updated"));
  }

  function toggleAll() {
    setChecked(allSelected ? {} : Object.fromEntries(items.map((item) => [itemKey(item), true])));
  }

  async function updateQuantity(item, nextQty) {
    if (!user || updatingId !== null || nextQty < 1 || nextQty > 99) return;
    const key = itemKey(item);
    setUpdatingId(key);
    try {
      const { data, error } = await supabase.from(cartTable(item))
        .update({ cart_total: nextQty })
        .eq("id", item.id).eq("id_user", user.id)
        .select("id").maybeSingle();
      if (error || !data) throw error || new Error("Jumlah produk tidak berhasil diperbarui.");
      setItems((old) => old.map((entry) =>
        itemKey(entry) === key ? { ...entry, cart_total: nextQty } : entry
      ));
      notifyCartUpdated();
    } catch (err) {
      await Swal.fire("Gagal mengubah jumlah", err.message || "Terjadi kesalahan.", "error");
    } finally {
      setUpdatingId(null);
    }
  }

  async function deleteItem(item) {
    if (!user || updatingId !== null) return;
    const { isConfirmed } = await Swal.fire({
      title: "Hapus produk?",
      text: `${item.name} akan dihapus dari keranjang.`,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Ya, hapus",
      cancelButtonText: "Batal",
      confirmButtonColor: "#a85646",
    });
    if (!isConfirmed) return;

    const key = itemKey(item);
    setUpdatingId(key);
    try {
      const { data, error } = await supabase.from(cartTable(item))
        .delete().eq("id", item.id).eq("id_user", user.id)
        .select("id").maybeSingle();
      if (error || !data) throw error || new Error("Produk tidak berhasil dihapus.");
      setItems((old) => old.filter((entry) => itemKey(entry) !== key));
      setChecked((old) => ({ ...old, [key]: false }));
      notifyCartUpdated();
    } catch (err) {
      await Swal.fire("Gagal menghapus", err.message || "Terjadi kesalahan.", "error");
    } finally {
      setUpdatingId(null);
    }
  }

  function checkout(e) {
    e.preventDefault();
    if (updatingId !== null) return;
    if (!selectedItems.length) {
      void Swal.fire("Pilih produk", "Centang produk yang ingin dibeli.", "warning");
      return;
    }
    if (selectedItems.some((item) => !item.product ||
      (item.type === "food" && !item.product.is_available))) {
      void Swal.fire("Produk tidak tersedia", "Periksa kembali menu di keranjang.", "warning");
      return;
    }

    navigate("/checkout", {
      state: {
        cartIds: selectedItems.filter((item) => item.type === "coffee").map((item) => item.id),
        foodCartIds: selectedItems.filter((item) => item.type === "food").map((item) => item.id),
      },
    });
  }

  return (
    <main className="min-h-screen bg-[#F3F4F6] dark:bg-[#211f1f] text-gray-900 dark:text-white pb-40 transition-colors duration-300 ease-in-out">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-8">
        <p className="text-[#96734c] dark:text-[#c9aa84] uppercase tracking-[0.25em] text-xs font-semibold mb-3">NewLight / Your Order</p>
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">Shopping Cart</h1>
            <p className="text-gray-600 dark:text-gray-400 mt-3 text-sm">{items.length} produk kopi dan makanan dalam keranjang kamu</p>
          </div>
          <Link to="/" className="inline-flex items-center gap-2 text-sm text-[#8b6744] dark:text-[#d7bd9d] hover:text-black dark:hover:text-white transition-colors duration-300">← Lanjut belanja</Link>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {loading && <div className="text-center py-20 text-gray-600 dark:text-gray-400">Memuat keranjang...</div>}

        {!loading && items.length === 0 && (
          <div className="bg-white dark:bg-[#141414] border border-gray-200 dark:border-white/10 transition-colors duration-300 rounded-2xl py-16 px-6 text-center">
            <div className="text-5xl mb-5">☕</div>
            <h2 className="text-2xl font-bold">Keranjang masih kosong</h2>
            <p className="text-gray-600 dark:text-gray-400 mt-3 mb-7">Belum ada kopi atau makanan yang ditambahkan ke keranjang.</p>
            <Link to="/" className="inline-flex items-center justify-center px-7 py-3 rounded-xl bg-[#c9aa84] text-black font-semibold hover:bg-[#dec4a5] transition">Jelajahi Menu</Link>
          </div>
        )}

        {!loading && items.length > 0 && (
          <>
            <div className="bg-white dark:bg-[#111111] border border-gray-200 dark:border-white/10 transition-colors duration-300 rounded-xl px-5 py-4 mb-4 flex items-center justify-between gap-3">
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" checked={allSelected} onChange={toggleAll} disabled={updatingId !== null}
                  className="checkbox checkbox-sm border-gray-400 dark:border-gray-500 checked:bg-[#c9aa84] checked:border-[#c9aa84]" />
                <span className="font-medium text-sm sm:text-base">Pilih Semua</span>
              </label>
              <span className="text-sm text-gray-600 dark:text-gray-400">{selectedItems.length} dari {items.length} produk</span>
            </div>

            <div className="space-y-4">
              {items.map((item) => {
                const qty = Number(item.cart_total || 0);
                const subtotal = qty * item.price;
                const isSelected = Boolean(checked[itemKey(item)]);
                return (
                  <article key={itemKey(item)} className={`bg-white dark:bg-[#111111] border rounded-2xl p-4 sm:p-5 transition-colors duration-300 ease-in-out ${isSelected ? "border-[#b99a75]" : "border-gray-200 dark:border-white/10"}`}>
                    <div className="flex items-start gap-3 sm:gap-5">
                      <input type="checkbox" checked={isSelected} disabled={updatingId !== null}
                        aria-label={`Pilih ${item.name}`}
                        onChange={(e) => setChecked((old) => ({ ...old, [itemKey(item)]: e.target.checked }))}
                        className="checkbox checkbox-sm mt-8 border-gray-400 dark:border-gray-500 checked:bg-[#c9aa84] checked:border-[#c9aa84]" />
                      <div className="w-24 h-24 sm:w-32 sm:h-32 shrink-0 rounded-xl overflow-hidden bg-white flex items-center justify-center">
                        {item.product?.images ? <img src={getImageUrl(item.product.images)} alt={item.name} className="w-full h-full object-contain" /> : <span className="text-4xl">🍽️</span>}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[11px] uppercase tracking-widest text-[#96734c] dark:text-[#c9aa84] mb-2">NewLight / {item.type === "food" ? "Food" : "Coffee"}</p>
                        <h2 className="text-base sm:text-lg font-bold">{item.name}</h2>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">Harga satuan</p>
                        <p className="font-semibold text-[#795735] dark:text-[#e1c9aa]">{toRupiah(item.price)}</p>
                        {item.type === "food" && !item.product?.is_available && <p className="text-xs text-red-500 mt-2">Saat ini tidak tersedia</p>}
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                          <div className="inline-flex items-center border border-gray-300 dark:border-white/15 rounded-lg overflow-hidden">
                            <button type="button" disabled={qty <= 1 || updatingId !== null}
                              onClick={() => void updateQuantity(item, qty - 1)}
                              className="w-9 h-9 hover:bg-gray-100 dark:hover:bg-white/10 disabled:opacity-30 transition-colors duration-300">−</button>
                            <span className="min-w-10 text-center text-sm font-semibold">{qty}</span>
                            <button type="button" disabled={qty >= 99 || updatingId !== null}
                              onClick={() => void updateQuantity(item, qty + 1)}
                              className="w-9 h-9 hover:bg-gray-100 dark:hover:bg-white/10 disabled:opacity-30 transition-colors duration-300">+</button>
                          </div>
                          <div className="text-right">
                            <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Subtotal</p>
                            <p className="font-bold text-base sm:text-lg">{toRupiah(subtotal)}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex justify-end mt-4 pt-3 border-t border-gray-200 dark:border-white/10">
                      <button type="button" onClick={() => void deleteItem(item)} disabled={updatingId !== null}
                        className="text-sm text-red-500 dark:text-red-400 hover:underline disabled:opacity-50 transition-colors">Hapus produk</button>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </div>

      <form onSubmit={checkout} className="fixed bottom-0 left-0 right-0 z-40 bg-white dark:bg-[#0b0b0b] text-gray-900 dark:text-white transition-colors duration-300 ease-in-out border-t border-gray-200 dark:border-white/10 shadow-[0_-12px_35px_rgba(0,0,0,0.3)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mb-1">{selectedItems.length} produk terpilih{selectedQuantity > 0 ? ` · ${selectedQuantity} item` : ""}</p>
            <h2 className="text-xl sm:text-2xl font-bold">{toRupiah(total)}</h2>
          </div>
          <button type="submit" disabled={!selectedItems.length || updatingId !== null}
            className="px-6 sm:px-12 h-12 rounded-xl bg-[#c9aa84] text-[#15110d] font-bold hover:bg-[#e0c4a2] transition-colors disabled:bg-gray-200 dark:disabled:bg-[#33363f] disabled:text-gray-500 disabled:cursor-not-allowed">
            Lanjut ke Pembayaran
          </button>
        </div>
      </form>
    </main>
  );
}
