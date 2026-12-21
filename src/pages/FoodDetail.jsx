import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import { supabase } from "../createClient";
import { useAuth } from "../auth/AuthProvider";
import { getImageUrl, toRupiah } from "../lib/coffee";
import Swal from "sweetalert2";

export default function FoodDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [food, setFood] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setFood(null);
    supabase.from("foods").select("*").eq("id", id).eq("is_available", true).maybeSingle()
      .then(({ data, error: e }) => {
        if (!active) return;
        setFood(data);
        setError(e?.message || "");
        setLoading(false);
      });
    return () => { active = false; };
  }, [id]);

  
async function addToCart() {
  if (!food || busy) return;

  if (!user) {
    navigate("/login", {
      state: { path: `/food-detail/${id}` },
    });
    return;
  }

  setBusy(true);

  try {
    const { error: dbError } = await supabase.rpc(
      "add_food_to_cart",
      {
        p_food_id: food.id,
      }
    );

    if (dbError) throw dbError;

    // Update jumlah keranjang di Navbar
    window.dispatchEvent(new Event("foodcart:updated"));

    // Alert berhasil
    const result = await Swal.fire({
      icon: "success",
      title: "Berhasil!",
      text: `${food.food_name} berhasil ditambahkan ke keranjang.`,
      showCancelButton: true,
      confirmButtonText: "Lihat Keranjang",
      cancelButtonText: "Lanjut Belanja",
      confirmButtonColor: "#c9aa84",
      cancelButtonColor: "#6b7280",
      reverseButtons: true,
    });

    // Jika memilih Lihat Keranjang
    if (result.isConfirmed) {
      navigate("/cart");
    }
  } catch (e) {
    await Swal.fire({
      icon: "error",
      title: "Gagal menambahkan makanan",
      text: e.message || "Terjadi kesalahan.",
      confirmButtonColor: "#c9aa84",
    });
  } finally {
    setBusy(false);
  }
}


  return (
    <>
      <Navbar />
      <main className="min-h-[calc(100dvh-72px)] bg-[#F3F4F6] dark:bg-[#221f1f] px-4 py-8 flex justify-center items-center transition-colors duration-300">
        {loading && <p className="text-gray-700 dark:text-gray-300">Memuat detail makanan...</p>}
        {!loading && !food && <p className="text-red-500">{error || "Makanan tidak ditemukan."}</p>}
        {!loading && food && (
          <article className="w-full max-w-6xl bg-white dark:bg-[#0b0b0b] text-gray-900 dark:text-white border border-gray-200 dark:border-white/10 rounded-2xl overflow-hidden shadow-xl flex flex-col lg:flex-row transition-colors duration-300">
            <div className="w-full lg:w-1/2 min-h-[300px] bg-[#f5f2ee] flex items-center justify-center">
              {food.images ? <img src={getImageUrl(food.images)} alt={food.food_name} className="w-full h-[320px] lg:h-[500px] object-contain" /> : <span className="text-7xl">🍽️</span>}
            </div>
            <div className="w-full lg:w-1/2 p-7 sm:p-10 flex flex-col gap-5">
              <p className="text-xs font-bold tracking-[0.25em] uppercase text-[#a47c4c] dark:text-[#d4b996]">NewLight / Food</p>
              <h1 className="text-3xl sm:text-4xl font-bold">{food.food_name}</h1>
              <div className="w-12 h-[3px] bg-[#c9aa84] rounded-full" />
              <div><h2 className="font-semibold mb-2">Deskripsi</h2><p className="text-sm leading-7 text-gray-600 dark:text-gray-300 whitespace-pre-line">{food.food_description || "-"}</p></div>
              <div><h2 className="font-semibold mb-2">Komposisi</h2><p className="text-sm text-gray-600 dark:text-gray-300">{food.food_ingredients || "-"}</p></div>
              <div className="mt-auto pt-5 border-t border-gray-200 dark:border-white/10">
                <p className="text-xs text-gray-500 dark:text-gray-400 uppercase">Harga</p>
                <p className="text-3xl font-bold mt-1 mb-5">{toRupiah(food.food_price)}</p>
                <button onClick={() => void addToCart()} disabled={busy} className="w-full h-12 rounded-xl bg-[#c9aa84] text-[#17120e] font-semibold hover:bg-[#e0c4a2] disabled:opacity-50 transition-colors">{busy ? "Memproses..." : "+ Add to Cart"}</button>
                <Link to="/food" className="block text-center mt-4 text-sm text-gray-500 dark:text-gray-400 hover:underline">← Kembali ke menu makanan</Link>
              </div>
            </div>
          </article>
        )}
      </main>
    </>
  );
}
