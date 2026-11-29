
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../createClient";
import { useAuth } from "../auth/AuthProvider";
import { toRupiah } from "../lib/coffee";
import Swal from "sweetalert2";

// FORMAT TANGGAL WIB
function formatDate(isoDate) {
  if (!isoDate) return "-";

  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "-";

  const datePart = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })
    .format(date)
    .replaceAll("/", "-");

  const timePart = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(date);

  return `${timePart} ${datePart}`;
}

function getProductNames(order) {
  if (Array.isArray(order.coffee_name)) {
    return order.coffee_name.join(", ");
  }

  return order.coffee_name || "-";
}

function getQuantity(order) {
  if (!Array.isArray(order.items)) return 0;

  return order.items.reduce(
    (total, item) =>
      total + Number(item.quantity || 0),
    0
  );
}


// Normalisasi data pesanan baru dan transaksi lama.
function getOrderItems(order) {
  if (Array.isArray(order.items) && order.items.length > 0) {
    return order.items;
  }
  const names = Array.isArray(order.coffee_name)
    ? order.coffee_name
    : [order.coffee_name];
  return names.filter(Boolean).map((name) => ({
    name, quantity: null, unit_price: null, subtotal: null,
  }));
}

function paymentLabel(value) {
  return ({ cash: "Tunai", bank_transfer: "Transfer bank manual" })[value]
    || value || "Belum tercatat";
}

function fulfillmentLabel(value) {
  return ({ pickup: "Pickup di toko", delivery: "Antar ke alamat" })[value]
    || value || "Belum tercatat";
}

function statusLabel(value) {
  return ({
    pending: "Menunggu pembayaran",
    pending_confirmation: "Menunggu konfirmasi",
    paid: "Lunas",
    preparing: "Sedang disiapkan",
    completed: "Selesai",
    cancelled: "Dibatalkan",
  })[value] || value || "Belum tercatat";
}

export default function HistoryPage() {
  const { user, role } = useAuth();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [search, setSearch] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);

  const isAdmin = role === "admin";

  // AMBIL RIWAYAT DARI SUPABASE
  const loadOrders = useCallback(async () => {
    if (!user) {
      setOrders([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    let query = supabase
      .from("coffeecheckout")
      .select("*")
      .order("created_at", { ascending: false });

    if (role !== "admin") {
      query = query.eq("user_id", user.id);
    }

    const { data, error } = await query;

    setLoading(false);

    if (error) {
      await Swal.fire(
        "Gagal membaca riwayat",
        error.message,
        "error"
      );
      return;
    }

    setOrders(data || []);
  }, [user?.id, role]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  // Tutup popup menggunakan tombol Escape.
  useEffect(() => {
    if (!selectedOrder) return;
    const handleEscape = (event) => {
      if (event.key === "Escape") setSelectedOrder(null);
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [selectedOrder]);

  // TOTAL TRANSAKSI
  const totalRevenue = useMemo(
    () =>
      orders.reduce(
        (total, order) =>
          total + Number(order.price_total || 0),
        0
      ),
    [orders]
  );

  const totalProducts = useMemo(
    () =>
      orders.reduce(
        (total, order) => total + getQuantity(order),
        0
      ),
    [orders]
  );

  // PENCARIAN
  const filteredOrders = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    if (!keyword) return orders;

    return orders.filter((order) => {
      const productName = getProductNames(order).toLowerCase();
      const username = (order.username || "").toLowerCase();
      const id = String(order.id);

      return (
        productName.includes(keyword) ||
        username.includes(keyword) ||
        id.includes(keyword)
      );
    });
  }, [orders, search]);

  // HAPUS RIWAYAT KHUSUS ADMIN
  async function deleteOrder(orderId) {
    if (!isAdmin || deletingId !== null) return;

    const { isConfirmed } = await Swal.fire({
      title: "Hapus riwayat transaksi?",
      text: "Transaksi yang dihapus tidak dapat dikembalikan.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Ya, hapus",
      cancelButtonText: "Batal",
      confirmButtonColor: "#a85646",
    });

    if (!isConfirmed) return;

    setDeletingId(orderId);

    try {
      const { error } = await supabase
        .from("coffeecheckout")
        .delete()
        .eq("id", orderId);

      if (error) throw error;

      setOrders((old) =>
        old.filter((order) => order.id !== orderId)
      );
      setSelectedOrder((old) => old?.id === orderId ? null : old);

      await Swal.fire({
        icon: "success",
        title: "Terhapus",
        text: "Riwayat transaksi berhasil dihapus.",
        confirmButtonColor: "#c9aa84",
      });
    } catch (error) {
      await Swal.fire(
        "Gagal menghapus",
        error.message,
        "error"
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <main className="min-h-screen bg-[#F3F4F6] dark:bg-[#211f1f] text-gray-900 dark:text-white px-4 sm:px-6 py-10 transition-colors duration-300 ease-in-out">
      <div className="max-w-6xl mx-auto">

        {/* HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5 mb-8">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-[#967047] dark:text-[#c9aa84] font-semibold mb-3">
              Kopi Habitat / Transactions
            </p>

            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Transaction History
            </h1>

            <p className="text-sm text-gray-600 dark:text-gray-400 mt-3">
              {isAdmin
                ? "Kelola dan pantau seluruh transaksi pelanggan."
                : "Lihat riwayat pembelian kopi kamu."}
            </p>
          </div>

          <Link
            to="/profile"
            className="inline-flex items-center justify-center h-11 px-6 border border-gray-300 dark:border-white/20 rounded-xl text-sm font-semibold hover:bg-gray-200 dark:hover:bg-white/10 transition-colors duration-300"
          >
            ← Kembali ke Profil
          </Link>
        </div>

        {/* RINGKASAN */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 mb-8">

          <div className="bg-white dark:bg-[#111111] border border-gray-200 dark:border-white/10 rounded-xl p-4 sm:p-5 shadow-sm transition-colors duration-300 ease-in-out">
            <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mb-3">
              Total Transaksi
            </p>

            <h2 className="text-2xl sm:text-3xl font-bold">
              {orders.length}
            </h2>
          </div>

          <div className="bg-white dark:bg-[#111111] border border-gray-200 dark:border-white/10 rounded-xl p-4 sm:p-5 shadow-sm transition-colors duration-300 ease-in-out">
            <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mb-3">
              Produk Terjual
            </p>

            <h2 className="text-2xl sm:text-3xl font-bold">
              {totalProducts}
            </h2>
          </div>

          <div className="bg-white dark:bg-[#111111] border border-gray-200 dark:border-white/10 rounded-xl p-4 sm:p-5 shadow-sm transition-colors duration-300 ease-in-out col-span-2 sm:col-span-1">
            <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mb-3">
              {isAdmin
                ? "Total Pendapatan"
                : "Total Pembelian"}
            </p>

            <h2 className="text-xl sm:text-2xl font-bold text-[#80603D] dark:text-[#e0c4a2]">
              {toRupiah(totalRevenue)}
            </h2>
          </div>
        </div>

        {/* TABEL TRANSAKSI */}
        <div className="bg-white dark:bg-[#111111] border border-gray-200 dark:border-white/10 rounded-2xl overflow-hidden shadow-xl transition-colors duration-300 ease-in-out">

          {/* HEADER TABEL */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-5 sm:p-6 border-b border-gray-200 dark:border-white/10">

            <div>
              <h2 className="text-lg font-bold">
                Daftar Transaksi
              </h2>

              <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                {filteredOrders.length} dari {orders.length} transaksi
              </p>
            </div>

            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari produk, pelanggan, atau ID..."
              className="w-full sm:w-72 h-11 px-4 bg-[#F9FAFB] dark:bg-[#211f1f] border border-gray-300 dark:border-white/15 rounded-xl text-sm text-gray-900 dark:text-white placeholder:text-gray-500 focus:outline-none focus:border-[#c9aa84]"
            />
          </div>

          {/* LOADING */}
          {loading && (
            <p className="text-center text-gray-600 dark:text-gray-400 py-16">
              Memuat riwayat transaksi...
            </p>
          )}

          {/* DATA KOSONG */}
          {!loading && filteredOrders.length === 0 && (
            <div className="text-center py-16 px-6">
              <p className="text-4xl mb-4">☕</p>

              <h3 className="text-lg font-semibold">
                {search
                  ? "Transaksi tidak ditemukan"
                  : "Belum ada transaksi"}
              </h3>

              <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                {search
                  ? "Coba gunakan kata kunci lainnya."
                  : "Riwayat pembelian akan muncul di sini."}
              </p>
            </div>
          )}

          {/* DESKTOP TABLE */}
          {!loading && filteredOrders.length > 0 && (
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F5F1EA] dark:bg-[#1a1919] text-gray-600 dark:text-gray-400">
                  <tr>
                    <th className="px-5 py-4 font-semibold">
                      No
                    </th>

                    {isAdmin && (
                      <th className="px-5 py-4 font-semibold">
                        Pelanggan
                      </th>
                    )}

                    <th className="px-5 py-4 font-semibold">
                      Produk
                    </th>

                    <th className="px-5 py-4 font-semibold text-center">
                      Jumlah
                    </th>

                    <th className="px-5 py-4 font-semibold">
                      Total
                    </th>

                    <th className="px-5 py-4 font-semibold">
                      Waktu Checkout (WIB)
                    </th>

                    <th className="px-5 py-4 font-semibold text-center">
                      Aksi
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {filteredOrders.map((order, index) => (
                    <tr
                      key={order.id}
                      className="border-t border-gray-200 dark:border-white/10 hover:bg-gray-50 dark:hover:bg-white/[0.04] transition-colors duration-300"
                    >
                      <td className="px-5 py-4 text-gray-600 dark:text-gray-400">
                        {index + 1}
                      </td>

                      {isAdmin && (
                        <td className="px-5 py-4 font-medium">
                          {order.username || "-"}
                        </td>
                      )}

                      <td className="px-5 py-4 font-medium max-w-[240px]">
                        <span className="line-clamp-2">
                          {getProductNames(order)}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-center">
                        <span className="inline-flex items-center justify-center min-w-8 h-8 px-2 rounded-lg bg-gray-100 dark:bg-white/10">
                          {getQuantity(order) || "-"}
                        </span>
                      </td>

                      <td className="px-5 py-4 font-bold text-[#80603D] dark:text-[#e0c4a2] whitespace-nowrap">
                        {toRupiah(order.price_total)}
                      </td>

                      <td className="px-5 py-4 text-gray-700 dark:text-gray-300 whitespace-nowrap">
                        {formatDate(order.created_at)}
                      </td>

                      <td className="px-5 py-4 text-center">
                        <div className="flex justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(order)}
                            className="px-4 py-2 rounded-lg bg-[#c9aa84] text-[#21190f] text-xs font-semibold hover:bg-[#e0c4a2] transition-colors"
                          >
                            Detail
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              disabled={deletingId !== null}
                              onClick={() => void deleteOrder(order.id)}
                              className="px-4 py-2 rounded-lg bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 text-xs font-semibold hover:bg-red-100 dark:hover:bg-red-500/20 disabled:opacity-50 transition"
                            >
                              Hapus
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* MOBILE CARDS */}
          {!loading && filteredOrders.length > 0 && (
            <div className="md:hidden p-4 space-y-3">
              {filteredOrders.map((order, index) => (
                <article
                  key={order.id}
                  className="bg-[#F9FAFB] dark:bg-[#211f1f] border border-gray-200 dark:border-white/10 rounded-xl p-4 transition-colors duration-300"
                >
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                        Transaksi #{index + 1}
                      </p>

                      <h3 className="font-bold text-sm">
                        {getProductNames(order)}
                      </h3>
                    </div>

                    <span className="text-xs text-gray-600 dark:text-gray-400 whitespace-nowrap">
                      {getQuantity(order)} item
                    </span>
                  </div>

                  {isAdmin && (
                    <div className="flex justify-between gap-4 text-sm mb-3">
                      <span className="text-gray-600 dark:text-gray-400">
                        Pelanggan
                      </span>

                      <span className="font-medium">
                        {order.username || "-"}
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between gap-4 text-sm mb-3">
                    <span className="text-gray-600 dark:text-gray-400">
                      Checkout
                    </span>

                    <span className="text-xs text-right">
                      {formatDate(order.created_at)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-3 border-t border-gray-200 dark:border-white/10">
                    <div>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">
                        Total
                      </p>

                      <p className="font-bold text-[#80603D] dark:text-[#e0c4a2]">
                        {toRupiah(order.price_total)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(order)}
                        className="px-4 py-2 rounded-lg bg-[#c9aa84] text-[#21190f] text-xs font-semibold hover:bg-[#e0c4a2] transition-colors"
                      >
                        Detail
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          disabled={deletingId !== null}
                          onClick={() => void deleteOrder(order.id)}
                          className="px-4 py-2 rounded-lg bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 text-xs font-semibold hover:bg-red-100 dark:hover:bg-red-500/20 disabled:opacity-50"
                        >
                          Hapus
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>


        {/* DETAIL PESANAN — berlaku untuk user dan admin */}
        {selectedOrder && (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 p-4"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setSelectedOrder(null);
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="order-detail-title"
              className="w-full max-w-xl max-h-[90dvh] overflow-y-auto rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#171717] text-gray-900 dark:text-white shadow-2xl transition-colors duration-300 ease-in-out"
            >
              <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-gray-200 dark:border-white/10 bg-white dark:bg-[#171717] px-5 py-4 transition-colors duration-300">
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Kopi Habitat / Pesanan #{selectedOrder.id}
                  </p>
                  <h2 id="order-detail-title" className="text-xl font-bold">
                    Detail Pesanan
                  </h2>
                </div>
                <button
                  type="button"
                  aria-label="Tutup detail pesanan"
                  onClick={() => setSelectedOrder(null)}
                  className="rounded-lg px-3 py-2 hover:bg-gray-100 dark:hover:bg-white/10"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-5 p-5">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  {[
                    ["Pelanggan", selectedOrder.username || "-"],
                    ["Checkout (WIB)", formatDate(selectedOrder.created_at)],
                    ["Metode pembayaran", paymentLabel(selectedOrder.payment_method)],
                    ["Status pembayaran", statusLabel(selectedOrder.payment_status)],
                    ["Metode pengambilan", fulfillmentLabel(selectedOrder.fulfillment_method)],
                    ["Status pesanan", statusLabel(selectedOrder.order_status)],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <p className="text-gray-500 dark:text-gray-400">{label}</p>
                      <p className="mt-1 font-semibold break-words">{value}</p>
                    </div>
                  ))}
                </div>

                <div className="border-t border-gray-200 dark:border-white/10 pt-4">
                  <h3 className="mb-3 font-bold">Menu yang dipesan</h3>
                  <div className="space-y-3">
                    {getOrderItems(selectedOrder).map((item, index) => (
                      <div key={index} className="flex justify-between gap-3 text-sm">
                        <div className="min-w-0">
                          <p className="font-semibold break-words">
                            {item.name || item.coffee_name || "Produk"}
                          </p>
                          <p className="text-gray-500 dark:text-gray-400">
                            {item.quantity != null
                              ? `${item.quantity} × ${item.unit_price == null ? "Harga tidak tercatat" : toRupiah(item.unit_price)}`
                              : "Rincian transaksi lama tidak tersedia"}
                          </p>
                        </div>
                        <p className="font-semibold whitespace-nowrap">
                          {item.subtotal != null
                            ? toRupiah(item.subtotal)
                            : item.unit_price != null && item.quantity != null
                            ? toRupiah(Number(item.unit_price) * Number(item.quantity))
                            : "-"}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {selectedOrder.fulfillment_method === "delivery" ? (
                  <div className="rounded-xl border border-[#e5d6c1] dark:border-[#6d5540] bg-[#f7f2eb] dark:bg-[#29231d] p-4 transition-colors duration-300">
                    <h3 className="mb-2 font-bold">Alamat pengantaran</h3>
                    {selectedOrder.delivery_address && typeof selectedOrder.delivery_address === "object" ? (
                      <div className="space-y-1 text-sm">
                        <p className="font-semibold">
                          {selectedOrder.delivery_address.recipient_name || "Penerima tidak tercatat"}
                          {selectedOrder.delivery_address.phone ? ` · ${selectedOrder.delivery_address.phone}` : ""}
                        </p>
                        <p>
                          {[
                            selectedOrder.delivery_address.address_line,
                            selectedOrder.delivery_address.district,
                            selectedOrder.delivery_address.city,
                            selectedOrder.delivery_address.postal_code,
                          ].filter(Boolean).join(", ") || "Alamat tidak lengkap"}
                        </p>
                        {selectedOrder.delivery_address.label && (
                          <p className="text-gray-600 dark:text-gray-400">Label: {selectedOrder.delivery_address.label}</p>
                        )}
                        {selectedOrder.delivery_address.notes && (
                          <p className="text-gray-600 dark:text-gray-400">Patokan: {selectedOrder.delivery_address.notes}</p>
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Alamat tidak tercatat dalam pesanan ini.
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {selectedOrder.fulfillment_method === "pickup"
                      ? "Pesanan diambil langsung di toko."
                      : "Metode pengambilan belum tercatat."}
                  </p>
                )}

                {selectedOrder.order_notes && (
                  <div>
                    <h3 className="font-bold text-sm">Catatan pesanan</h3>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-gray-600 dark:text-gray-400">
                      {selectedOrder.order_notes}
                    </p>
                  </div>
                )}

                <div className="space-y-2 border-t border-gray-200 dark:border-white/10 pt-4 text-sm">
                  <div className="flex justify-between gap-3">
                    <span className="text-gray-600 dark:text-gray-400">Subtotal produk</span>
                    <span>{selectedOrder.delivery_fee == null
                      ? "Belum bisa dipisahkan"
                      : toRupiah(Math.max(0, Number(selectedOrder.price_total || 0) - Number(selectedOrder.delivery_fee || 0)))}</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-gray-600 dark:text-gray-400">Ongkos kirim</span>
                    <span>{selectedOrder.delivery_fee == null
                      ? "Belum tercatat"
                      : toRupiah(selectedOrder.delivery_fee)}</span>
                  </div>
                  <div className="flex justify-between gap-3 border-t border-gray-200 dark:border-white/10 pt-3 text-lg font-bold">
                    <span>Total pembayaran</span>
                    <span className="text-[#80603D] dark:text-[#e0c4a2]">
                      {toRupiah(selectedOrder.price_total)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="border-t border-gray-200 dark:border-white/10 p-5">
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="w-full rounded-xl bg-[#c9aa84] py-3 font-bold text-[#21190f] hover:bg-[#e0c4a2] transition-colors"
                >
                  Tutup
                </button>
              </div>
            </section>
          </div>
        )}

        <p className="text-center text-xs text-gray-500 dark:text-gray-400 mt-7">
          Kopi Habitat — Transaction Records
        </p>
      </div>
    </main>
  );
}
