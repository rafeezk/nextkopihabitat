
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import { supabase } from "../createClient";
import { getImageUrl, toRupiah } from "../lib/coffee";

export default function BeanDetail() {
  const { id } = useParams();

  const [bean, setBean] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // MENGAMBIL DATA BIJI KOPI DARI SUPABASE
  useEffect(() => {
    let active = true;

    setLoading(true);
    setError("");
    setBean(null);

    async function fetchBean() {
      const { data, error: queryError } = await supabase
        .from("beans")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (active) {
        setBean(data);
        setError(queryError?.message || "");
        setLoading(false);
      }
    }

    void fetchBean();

    return () => {
      active = false;
    };
  }, [id]);

  // SPESIFIKASI PRODUK
  const specifications = bean
    ? [
        { label: "Asal Daerah", value: bean.region },
        { label: "Profil Rasa", value: bean.flavor_profile },
        { label: "Roast Level", value: bean.roast_level },
        {
          label: "Opsi Giling",
          value: Array.isArray(bean.grind_option)
            ? bean.grind_option.join(", ")
            : bean.grind_option,
        },
        {
          label: "Berat Bersih",
          value: bean.weight ? `${bean.weight} gram` : "-",
        },
      ]
    : [];

  return (
    <>
      <Navbar />

      <main
        className="
          min-h-[calc(100dvh-72px)]
          bg-[#F3F4F6]
          dark:bg-[#221f1f]
          px-4 py-6 sm:px-6
          lg:h-[calc(100dvh-72px)]
          lg:min-h-0 lg:overflow-hidden
          lg:px-8 lg:py-6
          flex items-center justify-center
          transition-colors duration-300 ease-in-out
        "
      >
        {/* LOADING */}
        {loading && (
          <p className="text-center text-gray-600 dark:text-gray-300 transition-colors duration-300 ease-in-out">
            Memuat detail biji kopi...
          </p>
        )}

        {/* ERROR */}
        {!loading && !bean && (
          <div className="text-center">
            <p className="text-red-500 mb-5">
              {error || "Biji kopi tidak ditemukan."}
            </p>

            <Link
              to="/beans"
              className="text-[#a47c4c] dark:text-[#d4b996] hover:underline transition-colors duration-300 ease-in-out"
            >
              Kembali ke katalog
            </Link>
          </div>
        )}

        {/* CARD DETAIL */}
        {!loading && bean && (
          <article
            className="
              w-full max-w-6xl
              bg-white dark:bg-[#0b0b0b]
              text-gray-900 dark:text-white
              rounded-2xl overflow-hidden shadow-xl
              border border-gray-200 dark:border-white/10
              flex flex-col lg:flex-row
              lg:h-full lg:max-h-[690px]
              transition-colors duration-300 ease-in-out
            "
          >
            {/* GAMBAR BIJI KOPI */}
            <div
              className="
                w-full lg:w-[48%]
                h-[300px] sm:h-[380px] lg:h-full
                bg-[#eeeae5]
                flex items-center justify-center
                overflow-hidden
              "
            >
              <img
                src={getImageUrl(bean.images)}
                alt={bean.name}
                className="w-full h-full object-contain"
              />
            </div>

            {/* INFORMASI PRODUK */}
            <div
              className="
                w-full lg:w-[52%]
                min-h-0 flex flex-col
                px-6 py-7 sm:px-9 sm:py-8
                lg:px-12 lg:py-9
              "
            >
              {/* KONTEN SCROLL */}
              <div className="flex-1 min-h-0 overflow-y-auto pr-1">

                <p
                  className="
                    text-xs uppercase tracking-[0.25em]
                    text-[#a47c4c] dark:text-[#c9aa84]
                    font-semibold mb-3
                    transition-colors duration-300 ease-in-out
                  "
                >
                  Kopi Habitat / Coffee Beans
                </p>

                {/* NAMA PRODUK */}
                <h1 className="text-3xl lg:text-4xl font-bold tracking-tight leading-tight">
                  {bean.name}
                </h1>

                <div className="w-12 h-[3px] bg-[#c9aa84] rounded-full mt-5 mb-6" />

                {/* DESKRIPSI */}
                <div className="mb-6">
                  <h2 className="text-sm font-semibold mb-2">
                    Deskripsi Produk
                  </h2>

                  <p
                    className="
                      text-sm sm:text-base
                      text-gray-600 dark:text-gray-400
                      leading-7
                      transition-colors duration-300 ease-in-out
                    "
                  >
                    {bean.description || "Belum ada deskripsi."}
                  </p>
                </div>

                {/* SPESIFIKASI */}
                <div>
                  <h2 className="text-sm font-semibold mb-3">
                    Informasi Produk
                  </h2>

                  <div
                    className="
                      rounded-xl
                      border border-gray-200 dark:border-white/10
                      overflow-hidden
                      bg-gray-50 dark:bg-[#111111]
                      transition-colors duration-300 ease-in-out
                    "
                  >
                    {specifications.map((spec, index) => (
                      <div
                        key={spec.label}
                        className={`
                          grid grid-cols-[115px_1fr]
                          sm:grid-cols-[135px_1fr]
                          gap-3 px-4 py-3 text-sm
                          transition-colors duration-300 ease-in-out
                          ${
                            index !== specifications.length - 1
                              ? "border-b border-gray-200 dark:border-white/10"
                              : ""
                          }
                        `}
                      >
                        <span
                          className="
                            text-gray-500 dark:text-gray-400
                            transition-colors duration-300 ease-in-out
                          "
                        >
                          {spec.label}
                        </span>

                        <span
                          className="
                            font-medium
                            text-gray-900 dark:text-gray-100
                            break-words
                            transition-colors duration-300 ease-in-out
                          "
                        >
                          {spec.value || "-"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* HARGA DAN STATUS */}
              <div
                className="
                  shrink-0 pt-5 mt-5
                  border-t border-gray-200 dark:border-white/10
                  transition-colors duration-300 ease-in-out
                "
              >
                <p
                  className="
                    text-xs uppercase tracking-widest
                    text-gray-500 dark:text-gray-400 mb-2
                    transition-colors duration-300 ease-in-out
                  "
                >
                  Harga Produk
                </p>

                <p className="text-3xl lg:text-4xl font-bold">
                  {toRupiah(bean.price)}
                </p>

                {/* STATUS OFFLINE */}
                <div
                  className="
                    flex items-start gap-3 mt-5 p-3
                    bg-[#f5eee5] dark:bg-[#c9aa84]/10
                    border border-[#e4d3bc] dark:border-[#c9aa84]/20
                    rounded-xl
                    transition-colors duration-300 ease-in-out
                  "
                >
                  <span
                    className="
                      text-[#a47c4c] dark:text-[#c9aa84]
                      text-lg
                      transition-colors duration-300 ease-in-out
                    "
                  >
                    ☕
                  </span>

                  <div>
                    <p
                      className="
                        text-sm font-semibold
                        text-[#795735] dark:text-[#e3c7a5]
                        transition-colors duration-300 ease-in-out
                      "
                    >
                      Tersedia di Toko Offline
                    </p>

                    <p
                      className="
                        text-xs
                        text-gray-600 dark:text-gray-400
                        mt-1 leading-5
                        transition-colors duration-300 ease-in-out
                      "
                    >
                      Pembelian biji kopi dilakukan langsung
                      di outlet Kopi Habitat.
                    </p>
                  </div>
                </div>

                {/* TOMBOL KEMBALI */}
                <Link
                  to="/beans"
                  className="
                    mt-5 w-full h-12
                    flex items-center justify-center
                    gap-2 rounded-xl
                    bg-[#c9aa84] text-[#17120e]
                    font-bold
                    hover:bg-[#e0c4a2]
                    transition-colors duration-300 ease-in-out
                  "
                >
                  <span>←</span>
                  Kembali ke Katalog
                </Link>
              </div>
            </div>
          </article>
        )}
      </main>
    </>
  );
}
