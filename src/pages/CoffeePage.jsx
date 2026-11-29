
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../createClient";
import { useAuth } from "../auth/AuthProvider";
import {
  addCoffeeToCart,
  getImageUrl,
  toRupiah,
} from "../lib/coffee";
import Swal from "sweetalert2";

export default function CoffeePage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [coffees, setCoffees] = useState([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [addingId, setAddingId] = useState(null);

  const perPage = 4;

  // MENGAMBIL DATA KOPI DARI SUPABASE
  useEffect(() => {
    let active = true;

    async function fetchCoffees() {
      setLoading(true);
      setError("");

      const { data, error: queryError } = await supabase
        .from("coffees")
        .select("*")
        .order("id", { ascending: true });

      if (active) {
        setCoffees(data || []);
        setError(queryError?.message || "");
        setLoading(false);
      }
    }

    void fetchCoffees();

    return () => {
      active = false;
    };
  }, []);

  // MENAMBAHKAN PRODUK KE KERANJANG
  async function addCart(coffeeId) {
    if (!user) {
      navigate("/login", {
        state: { path: "/" },
      });
      return;
    }

    if (addingId !== null) return;

    setAddingId(coffeeId);

    try {
      await addCoffeeToCart(coffeeId, user);

      window.dispatchEvent(
        new Event("coffeecart:updated")
      );

      await Swal.fire({
        icon: "success",
        title: "Berhasil!",
        text: "Kopi berhasil ditambahkan ke keranjang.",
        confirmButtonColor: "#c9aa84",
      });
    } catch (err) {
      await Swal.fire({
        icon: "error",
        title: "Gagal menambahkan kopi",
        text: err.message || "Terjadi kesalahan.",
      });
    } finally {
      setAddingId(null);
    }
  }

  // PAGINATION
  const totalPages = Math.ceil(coffees.length / perPage);

  const currentCoffees = coffees.slice(
    (page - 1) * perPage,
    page * perPage
  );

  return (
    <section
      id="coffee"
      className="
        min-h-[550px]
        bg-[#F3F4F6]
        dark:bg-[#221f1f]
        py-12
        px-4 sm:px-6
      "
    >
      {/* HEADER */}
      <div className="text-center mb-8">
        <h2
          className="
            text-3xl
            font-bold
            text-black
            dark:text-white
          "
        >
          Special Coffee
        </h2>

        <p
          className="
            text-gray-500
            dark:text-gray-400
            mt-2
            text-sm
          "
        >
          Temukan menu kopi favoritmu.
        </p>
      </div>

      {/* ERROR */}
      {error && (
        <p className="text-center text-red-500 mb-6">
          {error}
        </p>
      )}

      {/* LOADING */}
      {loading && (
        <div className="text-center py-16 text-gray-500">
          Memuat menu kopi...
        </div>
      )}

      {/* DAFTAR CARD KOPI */}
      {!loading && !error && (
        <div
            className="
              grid
              grid-cols-2
              lg:grid-cols-4
              gap-6 lg:gap-10
              max-w-5xl
              mx-auto
              justify-items-center
            "
          >
          {currentCoffees.map((coffee) => (
            <article
              key={coffee.id}
              className="
                group
                flex flex-col
                w-full
                max-w-[230px]
                min-w-0
                bg-white
                dark:bg-[#292727]
                rounded-xl
                overflow-hidden
                border
                border-gray-200
                dark:border-white/10
                shadow-sm
                hover:shadow-lg
                hover:-translate-y-1
                transition-all
                duration-300
              "
            >
              {/* GAMBAR KOPI */}
              <Link
                to={`/coffee-detail/${coffee.id}`}
                className="
                  block
                  bg-[#f5f2ee]
                  overflow-hidden
                "
              >
                <img
                  src={getImageUrl(coffee.images)}
                  alt={coffee.coffee_name}
                  loading="lazy"
                  className="
                    w-full
                    h-[140px]
                    sm:h-[160px]
                    object-contain
                    group-hover:scale-105
                    transition-transform
                    duration-300
                  "
                />
              </Link>

              {/* INFORMASI PRODUK */}
              <div
                className="
                  flex
                  flex-col
                  flex-1
                  p-3 sm:p-4
                  text-black
                  dark:text-white
                "
              >
                {/* NAMA KOPI */}
                <h3
                  className="
                    text-sm sm:text-base
                    font-bold
                    leading-snug
                    line-clamp-2
                    min-h-[40px]
                  "
                >
                  {coffee.coffee_name}
                </h3>

                {/* DESKRIPSI KOPI */}
                <p
                  className="
                    text-xs sm:text-sm
                    text-gray-500
                    dark:text-gray-400
                    mt-2
                    leading-relaxed
                    line-clamp-2
                    min-h-[34px]
                  "
                >
                  {coffee.coffee_description ||
                    "Nikmati pilihan kopi spesial dari Kopi Habitat."}
                </p>

                {/* HARGA PRODUK */}
                <div className="mt-auto pt-3">
                  <p
                    className="
                      text-base sm:text-lg
                      font-bold
                      text-gray-900
                      dark:text-white
                    "
                  >
                    {toRupiah(coffee.coffee_price)}
                  </p>

                  {/* TOMBOL DETAIL DAN CART */}
                  <div
                    className="
                      grid
                      grid-cols-1
                      sm:grid-cols-2
                      gap-2
                      mt-3
                    "
                  >
                    <Link
                      to={`/coffee-detail/${coffee.id}`}
                      className="
                        h-9
                        flex
                        items-center
                        justify-center
                        rounded-lg
                        border
                        border-gray-300
                        dark:border-white/25
                        text-gray-900
                        dark:text-white
                        text-xs
                        font-semibold
                        hover:bg-gray-100
                        dark:hover:bg-white/10
                        transition-colors
                      "
                    >
                      Detail
                    </Link>

                    <button
                      type="button"
                      onClick={() =>
                        void addCart(coffee.id)
                      }
                      disabled={addingId !== null}
                      className="
                        h-9
                        px-2
                        rounded-lg
                        bg-[#c9aa84]
                        text-[#21190f]
                        text-xs
                        font-bold
                        hover:bg-[#e0c4a2]
                        transition-colors
                        disabled:opacity-50
                        disabled:cursor-not-allowed
                      "
                    >
                      {addingId === coffee.id
                        ? "Adding..."
                        : "+ Cart"}
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* JIKA PRODUK KOSONG */}
      {!loading && !error && coffees.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500 dark:text-gray-400">
            Belum ada minuman kopi yang tersedia.
          </p>
        </div>
      )}

      {/* PAGINATION */}
      {!loading && !error && totalPages > 1 && (
        <div className="flex justify-center gap-2 mt-8">
          {Array.from(
            { length: totalPages },
            (_, index) => (
              <button
                key={index}
                type="button"
                onClick={() => setPage(index + 1)}
                aria-label={`Halaman ${index + 1}`}
                aria-current={
                  page === index + 1
                    ? "page"
                    : undefined
                }
                className={`
                  w-9 h-9
                  rounded-lg
                  text-sm
                  font-semibold
                  transition-all
                  ${
                    page === index + 1
                      ? "bg-[#c9aa84] text-[#21190f]"
                      : "bg-white dark:bg-[#292727] text-gray-700 dark:text-white border border-gray-200 dark:border-white/10 hover:bg-[#c9aa84] hover:text-black"
                  }
                `}
              >
                {index + 1}
              </button>
            )
          )}
        </div>
      )}
    </section>
  );
}
