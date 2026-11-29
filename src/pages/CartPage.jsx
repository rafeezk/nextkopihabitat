
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import { supabase } from "../createClient";
import { getImageUrl, toRupiah } from "../lib/coffee";
import Swal from "sweetalert2";

export default function CartPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [checked, setChecked] = useState({});
  const [loading, setLoading] = useState(true);
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  async function loadCart() {
    if (!user) {
      setItems([]);
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from("coffeecart")
      .select(
        "id, id_user, id_product, cart_total, coffees (id, coffee_name, coffee_price, images)"
      )
      .eq("id_user", user.id)
      .order("id");

    setLoading(false);

    if (error) {
      await Swal.fire(
        "Gagal membaca keranjang",
        error.message,
        "error"
      );
      return;
    }

    setItems(data || []);

    // Bersihkan pilihan untuk produk yang sudah tidak ada.
    const validIds = new Set((data || []).map((item) => String(item.id)));

    setChecked((old) =>
      Object.fromEntries(
        Object.entries(old).filter(([id]) => validIds.has(id))
      )
    );
  }

  useEffect(() => {
    void loadCart();
  }, [user?.id]);

  const selectedItems = useMemo(
    () => items.filter((item) => checked[item.id]),
    [items, checked]
  );

  const allSelected =
    items.length > 0 &&
    items.every((item) => Boolean(checked[item.id]));

  const selectedQuantity = useMemo(
    () =>
      selectedItems.reduce(
        (sum, item) => sum + Number(item.cart_total || 0),
        0
      ),
    [selectedItems]
  );

  const total = useMemo(
    () =>
      selectedItems.reduce(
        (sum, item) =>
          sum +
          Number(item.cart_total || 0) *
            Number(item.coffees?.coffee_price || 0),
        0
      ),
    [selectedItems]
  );

  function toggleAll() {
    if (allSelected) {
      setChecked({});
      return;
    }

    setChecked(
      Object.fromEntries(
        items.map((item) => [item.id, true])
      )
    );
  }

  async function updateQuantity(item, nextQty) {
    if (
      nextQty < 1 ||
      nextQty > 99 ||
      updatingId !== null ||
      checkoutBusy
    ) {
      return;
    }

    setUpdatingId(item.id);

    const { error } = await supabase
      .from("coffeecart")
      .update({ cart_total: nextQty })
      .eq("id", item.id)
      .eq("id_user", user.id);

    if (error) {
      await Swal.fire(
        "Gagal mengubah jumlah",
        error.message,
        "error"
      );
    } else {
      setItems((old) =>
        old.map((product) =>
          product.id === item.id
            ? { ...product, cart_total: nextQty }
            : product
        )
      );

      window.dispatchEvent(
        new Event("coffeecart:updated")
      );
    }

    setUpdatingId(null);
  }

  async function deleteItem(itemId) {
    const { isConfirmed } = await Swal.fire({
      title: "Hapus produk?",
      text: "Produk akan dihapus dari keranjang.",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Ya, hapus",
      cancelButtonText: "Batal",
      confirmButtonColor: "#a85646",
    });

    if (!isConfirmed) return;

    const { error } = await supabase
      .from("coffeecart")
      .delete()
      .eq("id", itemId)
      .eq("id_user", user.id);

    if (error) {
      await Swal.fire(
        "Gagal menghapus",
        error.message,
        "error"
      );
      return;
    }

    setChecked((old) => {
      const next = { ...old };
      delete next[itemId];
      return next;
    });

    setItems((old) =>
      old.filter((item) => item.id !== itemId)
    );

    window.dispatchEvent(
      new Event("coffeecart:updated")
    );
  }

  // Checkout lama langsung menyimpan order. Sekarang pilih metode dahulu.
  async function checkout(e) {
    e.preventDefault();
    if (!selectedItems.length || checkoutBusy || updatingId !== null) {
      if (!selectedItems.length) {
        await Swal.fire("Pilih produk", "Centang produk yang ingin dibeli.", "warning");
      }
      return;
    }
    navigate("/checkout", {
      state: { cartIds: selectedItems.map((item) => item.id) },
    });
  }

  return (
    <main className="min-h-screen bg-[#F3F4F6] dark:bg-[#211f1f] text-gray-900 dark:text-white pb-40 transition-colors duration-300 ease-in-out">

      {/* HEADER */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-8">
        <p className="text-[#96734c] dark:text-[#c9aa84] uppercase tracking-[0.25em] text-xs font-semibold mb-3">
          Kopi Habitat / Your Order
        </p>

        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Shopping Cart
            </h1>

            <p className="text-gray-600 dark:text-gray-400 mt-3 text-sm">
              {items.length} produk dalam keranjang kamu
            </p>
          </div>

          <Link
            to="/coffee"
            className="inline-flex items-center gap-2 text-sm text-[#8b6744] dark:text-[#d7bd9d] hover:text-black dark:hover:text-white transition-colors duration-300"
          >
            ← Lanjut belanja
          </Link>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6">

        {loading && (
          <div className="text-center py-20 text-gray-600 dark:text-gray-400">
            Memuat keranjang...
          </div>
        )}

        {!loading && items.length === 0 && (
          <div className="bg-white dark:bg-[#141414] border border-gray-200 dark:border-white/10 transition-colors duration-300 ease-in-out rounded-2xl py-16 px-6 text-center">
            <div className="text-5xl mb-5">☕</div>

            <h2 className="text-2xl font-bold">
              Keranjang masih kosong
            </h2>

            <p className="text-gray-600 dark:text-gray-400 mt-3 mb-7">
              Belum ada kopi yang ditambahkan ke keranjang.
            </p>

            <Link
              to="/coffee"
              className="inline-flex items-center justify-center px-7 py-3 rounded-xl bg-[#c9aa84] text-black font-semibold hover:bg-[#dec4a5] transition"
            >
              Jelajahi Menu Kopi
            </Link>
          </div>
        )}

        {!loading && items.length > 0 && (
          <>
            {/* PILIH SEMUA */}
            <div className="bg-white dark:bg-[#111111] border border-gray-200 dark:border-white/10 transition-colors duration-300 ease-in-out rounded-xl px-5 py-4 mb-4 flex items-center justify-between">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleAll}
                  disabled={checkoutBusy}
                  className="checkbox checkbox-sm border-gray-400 dark:border-gray-500 checked:bg-[#c9aa84] checked:border-[#c9aa84]"
                />

                <span className="font-medium text-sm sm:text-base">
                  Pilih Semua
                </span>
              </label>

              <span className="text-sm text-gray-600 dark:text-gray-400">
                {selectedItems.length} dari {items.length} produk
              </span>
            </div>

            {/* DAFTAR PRODUK */}
            <div className="space-y-4">
              {items.map((item) => {
                const product = item.coffees;
                const qty = Number(item.cart_total || 0);
                const unitPrice = Number(
                  product?.coffee_price || 0
                );
                const subtotal = qty * unitPrice;
                const isSelected = Boolean(checked[item.id]);

                return (
                  <article
                    key={item.id}
                    className={`
                      bg-white dark:bg-[#111111]
                      border rounded-2xl
                      p-4 sm:p-5
                      transition-colors duration-300 ease-in-out
                      ${
                        isSelected
                          ? "border-[#b99a75]"
                          : "border-gray-200 dark:border-white/10"
                      }
                    `}
                  >
                    <div className="flex items-start gap-3 sm:gap-5">

                      {/* CHECKBOX */}
                      <input
                        type="checkbox"
                        aria-label={`Pilih ${
                          product?.coffee_name || "kopi"
                        }`}
                        checked={isSelected}
                        onChange={(e) =>
                          setChecked((old) => ({
                            ...old,
                            [item.id]: e.target.checked,
                          }))
                        }
                        disabled={checkoutBusy}
                        className="checkbox checkbox-sm mt-8 border-gray-400 dark:border-gray-500 checked:bg-[#c9aa84] checked:border-[#c9aa84]"
                      />

                      {/* GAMBAR */}
                      <div className="w-24 h-24 sm:w-32 sm:h-32 shrink-0 rounded-xl overflow-hidden bg-white">
                        <img
                          src={getImageUrl(product?.images)}
                          alt={product?.coffee_name || "Kopi"}
                          className="w-full h-full object-contain"
                        />
                      </div>

                      {/* DETAIL */}
                      <div className="flex-1 min-w-0">
                        <p className="text-[11px] uppercase tracking-widest text-[#96734c] dark:text-[#c9aa84] mb-2">
                          Kopi Habitat Coffee
                        </p>

                        <h2 className="text-base sm:text-lg font-bold">
                          {product?.coffee_name ||
                            "Produk tidak tersedia"}
                        </h2>

                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                          Harga satuan
                        </p>

                        <p className="font-semibold text-[#795735] dark:text-[#e1c9aa]">
                          {toRupiah(unitPrice)}
                        </p>

                        {/* MOBILE CONTROLS */}
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">

                          {/* QUANTITY */}
                          <div className="inline-flex items-center border border-gray-300 dark:border-white/15 rounded-lg overflow-hidden">
                            <button
                              type="button"
                              disabled={
                                qty <= 1 ||
                                updatingId !== null ||
                                checkoutBusy
                              }
                              onClick={() =>
                                void updateQuantity(
                                  item,
                                  qty - 1
                                )
                              }
                              className="w-9 h-9 hover:bg-gray-100 dark:hover:bg-white/10 disabled:opacity-30 transition-colors duration-300"
                            >
                              −
                            </button>

                            <span className="min-w-10 text-center text-sm font-semibold">
                              {qty}
                            </span>

                            <button
                              type="button"
                              disabled={
                                qty >= 99 ||
                                updatingId !== null ||
                                checkoutBusy
                              }
                              onClick={() =>
                                void updateQuantity(
                                  item,
                                  qty + 1
                                )
                              }
                              className="w-9 h-9 hover:bg-gray-100 dark:hover:bg-white/10 disabled:opacity-30 transition-colors duration-300"
                            >
                              +
                            </button>
                          </div>

                          {/* SUBTOTAL */}
                          <div className="text-right">
                            <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                              Subtotal
                            </p>

                            <p className="font-bold text-base sm:text-lg">
                              {toRupiah(subtotal)}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* HAPUS */}
                    <div className="flex justify-end mt-4 pt-3 border-t border-gray-200 dark:border-white/10">
                      <button
                        type="button"
                        onClick={() =>
                          void deleteItem(item.id)
                        }
                        disabled={checkoutBusy}
                        className="text-sm text-red-400 hover:text-red-300 transition-colors"
                      >
                        Hapus produk
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* CHECKOUT BAR */}
      <form
        onSubmit={checkout}
        className="
          fixed bottom-0 left-0 right-0
          z-40
          bg-white dark:bg-[#0b0b0b]
          text-gray-900 dark:text-white
          transition-colors duration-300 ease-in-out
          border-t border-gray-200 dark:border-white/10
          shadow-[0_-12px_35px_rgba(0,0,0,0.3)]
        "
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">

          <div>
            <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mb-1">
              {selectedItems.length} produk terpilih
              {selectedQuantity > 0 &&
                ` · ${selectedQuantity} item`}
            </p>

            <h2 className="text-xl sm:text-2xl font-bold">
              {toRupiah(total)}
            </h2>
          </div>

          <button
            type="submit"
            disabled={
              checkoutBusy ||
              !selectedItems.length ||
              updatingId !== null
            }
            className="
              px-6 sm:px-12
              h-12 sm:h-13
              rounded-xl
              bg-[#c9aa84]
              text-[#15110d]
              font-bold
              hover:bg-[#e0c4a2]
              transition
              disabled:bg-gray-200 dark:disabled:bg-[#33363f]
              disabled:text-gray-500 dark:disabled:text-gray-400
              disabled:cursor-not-allowed
            "
          >
            {checkoutBusy
              ? "Memproses..."
              : "Lanjut ke Pembayaran"}
          </button>
        </div>
      </form>
    </main>
  );
}
