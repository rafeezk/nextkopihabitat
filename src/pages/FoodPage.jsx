import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../createClient";
import { useAuth } from "../auth/AuthProvider";
import { getImageUrl, toRupiah } from "../lib/coffee";
import Swal from "sweetalert2";

const PER_PAGE = 4;

export default function FoodPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [foods, setFoods] = useState([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [addingId, setAddingId] = useState(null);

  useEffect(() => {
    let active = true;
    async function fetchFoods() {
      setLoading(true);
      const { data, error: dbError } = await supabase
        .from("foods")
        .select("id, food_name, food_description, food_price, images")
        .eq("is_available", true)
        .order("id", { ascending: true });
      if (!active) return;
      setFoods(data || []);
      setError(dbError?.message || "");
      setLoading(false);
    }
    void fetchFoods();
    return () => { active = false; };
  }, []);

  async function addCart(foodId) {
    if (!user) {
      navigate("/login", { state: { path: "/food" } });
      return;
    }
    if (addingId !== null) return;
    setAddingId(foodId);
    try {
      const { error: dbError } = await supabase.rpc("add_food_to_cart", {
        p_food_id: foodId,
      });
      if (dbError) throw dbError;
      window.dispatchEvent(new Event("foodcart:updated"));
        await Swal.fire({
          icon: "success",
          title: "Berhasil!",
          text: "Makanan berhasil ditambahkan ke keranjang.",
          confirmButtonText: "OK",
          confirmButtonColor: "#c9aa84",
          timer: 1800,
          timerProgressBar: true,
        });
    } catch (err) {
      await Swal.fire({
        icon: "error",
        title: "Gagal menambahkan makanan",
        text: err.message || "Terjadi kesalahan.",
      });
    } finally {
      setAddingId(null);
    }
  }

  const totalPages = Math.ceil(foods.length / PER_PAGE);
  const currentFoods = foods.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  return (
    <section id="food" className="min-h-[550px] bg-[#F3F4F6] dark:bg-[#221f1f] py-12 px-4 sm:px-6 transition-colors duration-300">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-black dark:text-white transition-colors duration-300">Special Food</h2>
        <p className="text-gray-500 dark:text-gray-400 mt-2 text-sm">Temukan menu makanan favoritmu.</p>
      </div>

      {error && <p className="text-center text-red-500 mb-6">{error}</p>}
      {loading && <p className="text-center py-16 text-gray-500 dark:text-gray-400">Memuat menu makanan...</p>}

      {!loading && !error && foods.length === 0 && (
        <p className="text-center py-12 text-gray-500 dark:text-gray-400">Belum ada makanan yang tersedia.</p>
      )}

      {!loading && !error && currentFoods.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-10 max-w-5xl mx-auto justify-items-center">
          {currentFoods.map((food) => (
            <article key={food.id} className="group flex flex-col w-full max-w-[230px] min-w-0 bg-white dark:bg-[#292727] rounded-xl overflow-hidden border border-gray-200 dark:border-white/10 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
              <Link to={`/food-detail/${food.id}`} className="block bg-[#f5f2ee] overflow-hidden">
                {food.images ? (
                  <img src={getImageUrl(food.images)} alt={food.food_name} loading="lazy" className="w-full h-[140px] sm:h-[160px] object-contain group-hover:scale-105 transition-transform duration-300" />
                ) : (
                  <div className="w-full h-[140px] sm:h-[160px] flex items-center justify-center text-5xl" aria-label="Foto makanan belum tersedia">🍽️</div>
                )}
              </Link>
              <div className="flex flex-col flex-1 p-3 sm:p-4 text-black dark:text-white transition-colors duration-300">
                <h3 className="text-sm sm:text-base font-bold leading-snug line-clamp-2 min-h-[40px]">{food.food_name}</h3>
                <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-2 leading-relaxed line-clamp-2 min-h-[34px]">{food.food_description || "Menu makanan pilihan NewLight"}</p>
                <div className="mt-auto pt-3">
                  <p className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">{toRupiah(food.food_price)}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3">
                    <Link to={`/food-detail/${food.id}`} className="h-9 flex items-center justify-center rounded-lg border border-gray-300 dark:border-white/25 text-gray-900 dark:text-white text-xs font-semibold hover:bg-gray-100 dark:hover:bg-white/10 transition-colors">Detail</Link>
                    <button type="button" onClick={() => void addCart(food.id)} disabled={addingId !== null} className="h-9 px-2 rounded-lg bg-[#c9aa84] text-[#21190f] text-xs font-bold hover:bg-[#e0c4a2] transition-colors disabled:opacity-50">
                      {addingId === food.id ? "Adding..." : "+ Cart"}
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {!loading && !error && totalPages > 1 && (
        <div className="flex justify-center gap-2 mt-8">
          {Array.from({ length: totalPages }, (_, index) => (
            <button key={index} type="button" onClick={() => setPage(index + 1)} aria-label={`Halaman ${index + 1}`} aria-current={page === index + 1 ? "page" : undefined}
              className={`w-9 h-9 rounded-lg text-sm font-semibold transition-all ${page === index + 1 ? "bg-[#c9aa84] text-[#21190f]" : "bg-white dark:bg-[#292727] text-gray-700 dark:text-white border border-gray-200 dark:border-white/10 hover:bg-[#c9aa84] hover:text-black"}`}>
              {index + 1}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
