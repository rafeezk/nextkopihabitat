
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import { supabase } from "../createClient";
import { useAuth } from "../auth/AuthProvider";
import {
  addCoffeeToCart,
  getImageUrl,
  toRupiah,
} from "../lib/coffee";
import Swal from "sweetalert2";

export default function CoffeeDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [coffee, setCoffee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showFull, setShowFull] = useState(false);
  const [busy, setBusy] = useState(false);

  // MENGAMBIL DETAIL KOPI DARI SUPABASE
  useEffect(() => {
    let active = true;

    setLoading(true);
    setShowFull(false);
    setError("");
    setCoffee(null);

    async function fetchCoffee() {
      const { data, error: queryError } = await supabase
        .from("coffees")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (active) {
        setCoffee(data);
        setError(queryError?.message || "");
        setLoading(false);
      }
    }

    void fetchCoffee();

    return () => {
      active = false;
    };
  }, [id]);

  // TAMBAH KE KERANJANG / BUY NOW
  async function addCart(buyNow = false) {
    if (busy || !coffee) return;

    if (!user) {
      navigate("/login", {
        state: { path: `/coffee-detail/${id}` },
      });
      return;
    }

    setBusy(true);

    try {
      await addCoffeeToCart(coffee.id, user);

      window.dispatchEvent(
        new Event("coffeecart:updated")
      );

      if (buyNow) {
        navigate("/cart");
      } else {
        await Swal.fire({
          icon: "success",
          title: "Berhasil!",
          text: "Kopi ditambahkan ke keranjang.",
          confirmButtonColor: "#c4a889",
        });
      }
    } catch (err) {
      await Swal.fire({
        icon: "error",
        title: "Gagal menambahkan kopi",
        text: err.message || "Terjadi kesalahan.",
      });
    } finally {
      setBusy(false);
    }
  }

  const description = coffee?.coffee_description || "";

  return (
    <>
      <Navbar />

      <main
        className="
          min-h-[calc(100dvh-72px)]
          bg-[#F3F4F6]
          dark:bg-[#221f1f]
          px-4 py-6
          sm:px-6
          lg:h-[calc(100dvh-72px)]
          lg:min-h-0
          lg:overflow-hidden
          lg:px-8 lg:py-6
          flex items-center justify-center
          transition-colors duration-300
        "
      >
        {/* LOADING */}
        {loading && (
          <p className="text-gray-600 dark:text-gray-300 text-center">
            Memuat detail kopi...
          </p>
        )}

        {/* ERROR */}
        {!loading && !coffee && (
          <p className="text-red-500 text-center">
            {error || "Kopi tidak ditemukan."}
          </p>
        )}

        {/* CARD DETAIL */}
        {!loading && coffee && (
          <article
            className="
              w-full max-w-6xl
              bg-white
              dark:bg-[#0b0b0b]
              text-gray-900
              dark:text-white
              rounded-2xl
              overflow-hidden
              shadow-xl
              border border-gray-200
              dark:border-white/10
              flex flex-col
              lg:flex-row
              lg:h-full
              lg:max-h-[690px]
              transition-colors duration-300
            "
          >
            {/* GAMBAR KOPI */}
            <div
              className="
                w-full lg:w-[48%]
                h-[300px]
                sm:h-[380px]
                lg:h-full
                bg-[#f5f5f5]
                flex items-center justify-center
                overflow-hidden
              "
            >
              <img
                src={getImageUrl(coffee.images)}
                alt={coffee.coffee_name}
                className="w-full h-full object-contain"
              />
            </div>

            {/* INFORMASI KOPI */}
            <div
              className="
                w-full lg:w-[52%]
                min-h-0
                flex flex-col
                px-6 py-7
                sm:px-9 sm:py-8
                lg:px-12 lg:py-10
              "
            >
              {/* KONTEN */}
              <div className="flex-1 min-h-0 overflow-y-auto pr-1">

                {/* KATEGORI */}
                <p
                  className="
                    text-xs uppercase
                    tracking-[0.25em]
                    text-[#a47c4c]
                    dark:text-[#c4a889]
                    font-semibold mb-3
                  "
                >
                  Kopi Habitat / Coffee
                </p>

                {/* NAMA KOPI */}
                <h1
                  className="
                    text-3xl lg:text-4xl
                    font-bold
                    leading-tight
                    tracking-tight
                    text-gray-900
                    dark:text-white
                  "
                >
                  {coffee.coffee_name}
                </h1>

                <div
                  className="
                    w-12 h-[3px]
                    bg-[#c4a889]
                    rounded-full
                    mt-5 mb-6
                  "
                />

                {/* DESKRIPSI */}
                <div>
                  <h2
                    className="
                      text-sm font-semibold
                      text-gray-800
                      dark:text-gray-300
                      mb-2
                    "
                  >
                    Deskripsi
                  </h2>

                  <p
                    className="
                      text-sm sm:text-base
                      text-gray-600
                      dark:text-gray-300
                      leading-7
                    "
                  >
                    {showFull || description.length <= 180
                      ? description
                      : `${description.slice(0, 180)}...`}
                  </p>

                  {description.length > 180 && (
                    <button
                      type="button"
                      onClick={() => setShowFull(!showFull)}
                      className="
                        mt-2 text-sm
                        text-[#a47c4c]
                        dark:text-[#d4b996]
                        hover:underline
                      "
                    >
                      {showFull
                        ? "Lebih sedikit"
                        : "Selengkapnya"}
                    </button>
                  )}
                </div>

                {/* KOMPOSISI */}
                <div className="mt-6">
                  <h2
                    className="
                      text-sm font-semibold
                      text-gray-800
                      dark:text-gray-300
                      mb-2
                    "
                  >
                    Komposisi
                  </h2>

                  <p
                    className="
                      text-sm sm:text-base
                      text-gray-600
                      dark:text-gray-400
                      leading-6
                    "
                  >
                    {coffee.coffee_ingredients || "-"}
                  </p>
                </div>
              </div>

              {/* HARGA DAN TOMBOL */}
              <div
                className="
                  shrink-0
                  pt-6 mt-4
                  border-t border-gray-200
                  dark:border-white/10
                "
              >
                <p
                  className="
                    text-xs uppercase
                    tracking-widest
                    text-gray-500
                    dark:text-gray-400
                    mb-2
                  "
                >
                  Harga
                </p>

                <p
                  className="
                    text-3xl lg:text-4xl
                    font-bold
                    text-gray-900
                    dark:text-white
                  "
                >
                  {toRupiah(coffee.coffee_price)}
                </p>

                {/* TOMBOL */}
                <div className="grid grid-cols-2 gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => void addCart(true)}
                    disabled={busy}
                    className="
                      h-12 rounded-xl
                      bg-[#292524]
                      dark:bg-white
                      text-white
                      dark:text-black
                      font-semibold
                      hover:bg-[#44403c]
                      dark:hover:bg-[#e7d6c1]
                      transition-colors
                      disabled:opacity-50
                    "
                  >
                    {busy ? "Memproses..." : "Buy Now"}
                  </button>

                  <button
                    type="button"
                    onClick={() => void addCart(false)}
                    disabled={busy}
                    className="
                      h-12 rounded-xl
                      bg-[#c4a889]
                      text-[#17120e]
                      font-semibold
                      hover:bg-[#d9bea0]
                      transition-colors
                      disabled:opacity-50
                    "
                  >
                    + Add to Cart
                  </button>
                </div>

                <p
                  className="
                    text-xs
                    text-gray-500
                    text-center
                    mt-4
                  "
                >
                  Crafted with care, served with love.
                </p>
              </div>
            </div>
          </article>
        )}
      </main>
    </>
  );
}
