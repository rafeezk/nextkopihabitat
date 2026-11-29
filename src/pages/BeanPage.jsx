
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../createClient";
import { getImageUrl, toRupiah } from "../lib/coffee";

export default function BeanPage() {
  const [beans, setBeans] = useState([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const perPage = 4;

  // MENGAMBIL DATA BIJI KOPI DARI SUPABASE
  useEffect(() => {
    let active = true;

    async function fetchBeans() {
      setLoading(true);
      setError("");

      const { data, error: fetchError } = await supabase
        .from("beans")
        .select("*")
        .order("id", { ascending: true });

      if (active) {
        setBeans(data || []);
        setError(fetchError?.message || "");
        setLoading(false);
      }
    }

    void fetchBeans();

    return () => {
      active = false;
    };
  }, []);

  // PAGINATION
  const totalPages = Math.ceil(beans.length / perPage);

  const currentBeans = beans.slice(
    (page - 1) * perPage,
    page * perPage
  );

  return (
    <section
      id="product"
      className="
        min-h-[550px]
        bg-[#F3F4F6]
        dark:bg-[#221f1f]
        py-12 px-4 sm:px-6
      "
    >
      {/* HEADER */}
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-black dark:text-white">
          Special Roasted
        </h2>

        <p className="text-gray-500 dark:text-gray-400 mt-2 text-sm">
          Pilihan biji kopi terbaik dari berbagai daerah Indonesia.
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
        <div className="text-center py-16 text-gray-500 dark:text-gray-400">
          Memuat biji kopi...
        </div>
      )}

      {/* DAFTAR CARD BIJI KOPI */}
      {!loading && !error && (
        <div
          className="
            grid
            grid-cols-2
            lg:grid-cols-4
            gap-x-6 gap-y-6
            lg:gap-x-10
            max-w-5xl
            mx-auto
            justify-items-center
          "
        >
          {currentBeans.map((bean) => (
            <article
              key={bean.id}
              className="
                group
                flex flex-col
                w-full
                max-w-[230px]
                min-w-0
                bg-white dark:bg-[#292727]
                rounded-xl
                overflow-hidden
                border border-gray-200 dark:border-white/10
                shadow-sm
                hover:shadow-lg
                hover:-translate-y-1
                transition-all duration-300
              "
            >
              {/* GAMBAR PRODUK */}
              <Link
                to={`/detail/${bean.id}`}
                className="block bg-[#f5f2ee] overflow-hidden"
              >
                <img
                  src={getImageUrl(bean.images)}
                  alt={bean.name}
                  loading="lazy"
                  className="
                    w-full
                    h-[140px]
                    sm:h-[160px]
                    object-contain
                    group-hover:scale-105
                    transition-transform duration-300
                  "
                />
              </Link>

              {/* INFORMASI PRODUK */}
              <div className="flex flex-col flex-1 p-3 sm:p-4 text-black dark:text-white">

                {/* NAMA BIJI KOPI */}
                <h3
                  className="
                    text-sm sm:text-base
                    font-bold
                    leading-snug
                    line-clamp-2
                    min-h-[40px]
                  "
                >
                  {bean.name}
                </h3>

                {/* DESKRIPSI */}
                <p
                  className="
                    text-xs sm:text-sm
                    text-gray-500 dark:text-gray-400
                    mt-2 leading-relaxed
                    line-clamp-2
                    min-h-[34px]
                  "
                >
                  {bean.description ||
                    "Biji kopi pilihan dengan cita rasa khas Nusantara."}
                </p>

                {/* HARGA DAN BERAT */}
                <div className="mt-auto pt-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">
                      {toRupiah(bean.price)}
                    </p>

                    <span
                      className="
                        text-[11px] sm:text-xs
                        text-gray-600 dark:text-gray-300
                        bg-gray-100 dark:bg-white/10
                        px-2 py-1
                        rounded-md
                        whitespace-nowrap
                      "
                    >
                      {bean.weight}gr
                    </span>
                  </div>

                  {/* TOMBOL DETAIL */}
                  <Link
                    to={`/detail/${bean.id}`}
                    className="
                      mt-3
                      h-9
                      w-full
                      flex items-center justify-center
                      rounded-lg
                      border border-gray-300 dark:border-white/25
                      text-gray-900 dark:text-white
                      text-xs font-semibold
                      hover:bg-gray-100 dark:hover:bg-white/10
                      transition-colors
                    "
                  >
                    View Details
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* DATA KOSONG */}
      {!loading && !error && beans.length === 0 && (
        <p className="text-center text-gray-500 dark:text-gray-400 py-12">
          Belum ada data biji kopi.
        </p>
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
                  page === index + 1 ? "page" : undefined
                }
                className={`
                  w-9 h-9
                  rounded-lg
                  text-sm font-semibold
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
