import { useEffect } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";


const LOCATION = {
  name: "NewLight",
  plusCode: "8MG6+MF",
  street: "Jl. Garuda No.8, Dukuh, Kebumen",
  district: "Kec. Kebumen, Kabupaten Kebumen",
  province: "Jawa Tengah 54311",
  fullAddress:
    "Jl. Garuda No.8, Dukuh, Kebumen, Kec. Kebumen, Kabupaten Kebumen, Jawa Tengah 54311, Indonesia",
};

// GOOGLE MAPS URL

const mapQuery = encodeURIComponent(LOCATION.fullAddress);

const mapEmbedUrl =
  `https://www.google.com/maps?q=${mapQuery}&output=embed`;

const mapDirectionsUrl =
  `https://www.google.com/maps/dir/?api=1&destination=${mapQuery}`;

const mapSearchUrl =
  `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;



  export default function PinLocation() {
    useEffect(() => {
      window.scrollTo({
        top: 0,
        left: 0,
        behavior: "instant",
      });
    }, []);

    return (

    <>
      <Navbar />

      <main
        className="
          min-h-[calc(100dvh-72px)]
          bg-[#F3F4F6] dark:bg-[#221f1f]
          text-gray-900 dark:text-white
          transition-colors duration-300 ease-in-out
        "
      >
        {/* ========================================
            HEADER
        ======================================== */}
        <section className="px-4 pt-12 sm:pt-16 pb-10 text-center">
          <p
            className="
              text-xs font-bold uppercase
              tracking-[0.3em]
              text-[#a47c4c] dark:text-[#d4b996]
              mb-4
            "
          >
            NewLight / Location
          </p>

          <h1
            className="
              text-3xl sm:text-4xl
              font-bold tracking-tight
            "
          >
            Find Our Location
          </h1>

          <p
            className="
              mt-4 text-sm sm:text-base
              text-gray-600 dark:text-gray-400
              max-w-xl mx-auto leading-relaxed
            "
          >
            Temukan lokasi NewLight dan kunjungi
            kami untuk menikmati berbagai pilihan
            kopi serta makanan favoritmu.
          </p>

          <div
            className="
              w-16 h-1 rounded-full
              bg-[#c9aa84] mx-auto mt-6
            "
          />
        </section>

        {/* ========================================
            PETA DAN INFORMASI LOKASI
        ======================================== */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16">
          <div
            className="
              grid grid-cols-1 lg:grid-cols-5
              rounded-2xl overflow-hidden
              bg-white dark:bg-[#111111]
              border border-gray-200 dark:border-white/10
              shadow-xl
              transition-colors duration-300
            "
          >
            {/* GOOGLE MAPS */}
            <div
              className="
                lg:col-span-3
                min-h-[350px] lg:min-h-[500px]
                bg-gray-200 dark:bg-[#292727]
              "
            >
              <iframe
                title="Lokasi NewLight di Google Maps"
                src={mapEmbedUrl}
                className="
                  w-full h-[350px]
                  lg:h-full lg:min-h-[500px]
                  border-0
                "
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>

            {/* INFORMASI LOKASI */}
            <div
              className="
                lg:col-span-2
                p-6 sm:p-9
                flex flex-col justify-center
              "
            >
              {/* LABEL */}
              <p
                className="
                  text-xs font-bold uppercase
                  tracking-[0.2em]
                  text-[#a47c4c] dark:text-[#d4b996]
                "
              >
                ● Visit Our Place
              </p>

              {/* NAMA TEMPAT */}
              <h2
                className="
                  mt-4 text-2xl sm:text-3xl
                  font-bold
                "
              >
                {LOCATION.name}
              </h2>

              {/* DESKRIPSI */}
              <p
                className="
                  text-gray-600 dark:text-gray-400
                  text-sm leading-7 mt-4
                "
              >
                Nikmati pengalaman ngopi yang nyaman
                bersama NewLight. Temukan berbagai
                pilihan coffee, beans, dan makanan
                untuk menemani waktu santaimu.
              </p>

              {/* GARIS PEMBATAS */}
              <div
                className="
                  mt-7 pt-6
                  border-t border-gray-200
                  dark:border-white/10
                "
              >
                <p
                  className="
                    text-xs font-semibold uppercase
                    tracking-widest
                    text-[#a47c4c] dark:text-[#d4b996]
                  "
                >
                  Alamat Kami
                </p>

                {/* ALAMAT LENGKAP */}
                <div className="mt-4 flex items-start gap-3">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="shrink-0 mt-1 text-[#a47c4c]"
                  >
                    <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
                    <circle cx="12" cy="10" r="2.5" />
                  </svg>

                  <div>
                    <p className="text-sm sm:text-base font-medium leading-7">
                      {LOCATION.street}
                      <br />
                      {LOCATION.district}
                      <br />
                      {LOCATION.province}
                    </p>

                    <p
                      className="
                        text-xs text-gray-500
                        dark:text-gray-400 mt-3
                      "
                    >
                      Plus Code: {LOCATION.plusCode}
                    </p>
                  </div>
                </div>
              </div>

              {/* TOMBOL GOOGLE MAPS */}
              <div className="mt-8 flex flex-col gap-3">
                <a
                  href={mapDirectionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="
                    w-full h-12 rounded-xl
                    bg-[#c9aa84] text-[#17120e]
                    flex items-center justify-center
                    gap-2 text-sm font-bold
                    hover:bg-[#e0c4a2]
                    transition-all duration-300
                  "
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m3 17 6-6 4 4 8-8" />
                    <path d="M15 7h6v6" />
                  </svg>

                  Petunjuk Arah
                </a>

                <a
                  href={mapSearchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="
                    w-full h-12 rounded-xl
                    border border-gray-300
                    dark:border-white/20
                    flex items-center justify-center
                    gap-2 text-sm font-semibold
                    hover:bg-gray-100
                    dark:hover:bg-white/10
                    transition-all duration-300
                  "
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="11" cy="11" r="8" />
                    <path d="m21 21-4.35-4.35" />
                  </svg>

                  Buka Google Maps
                </a>
              </div>

              <p
                className="
                  text-center text-xs mt-4
                  text-gray-500 dark:text-gray-400
                "
              >
                Google Maps akan terbuka di tab baru.
              </p>
            </div>
          </div>

          {/* ========================================
              BAGIAN BAWAH
          ======================================== */}
          <div className="text-center mt-12">
            <p
              className="
                text-xs uppercase tracking-[0.2em]
                font-bold text-[#a47c4c]
                dark:text-[#d4b996]
              "
            >
              Coffee • Food • Good Moments
            </p>

            <h3 className="text-xl sm:text-2xl font-bold mt-3">
              See You at NewLight!
            </h3>

            <p
              className="
                text-sm mt-3
                text-gray-500 dark:text-gray-400
              "
            >
              Kami menantikan kunjunganmu di NewLight.
            </p>

            <Link
              to="/"
              className="
                inline-flex items-center justify-center
                mt-6 px-7 py-3
                rounded-xl
                bg-[#292524] dark:bg-[#c9aa84]
                text-white dark:text-[#17120e]
                font-semibold text-sm
                hover:opacity-90
                transition-all duration-300
              "
            >
              ← Kembali ke Home
            </Link>
          </div>
        </section>
      </main>
    </>
  );
}
