import { useEffect } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";

// ========================================
// VALUES NewLight
// ========================================
const values = [
  {
    number: "01",
    title: "Quality in Every Cup",
    description:
      "Kami percaya bahwa secangkir kopi yang baik dimulai dari perhatian terhadap setiap detail. Dari pemilihan biji kopi, proses penyajian, hingga rasa yang sampai kepada pelanggan.",
  },
  {
    number: "02",
    title: "A Place to Connect",
    description:
      "NewLight ingin menjadi ruang yang mempertemukan cerita, ide, dan kebersamaan. Tempat di mana percakapan sederhana dapat berubah menjadi momen yang berarti.",
  },
  {
    number: "03",
    title: "Beyond the Ordinary",
    description:
      "Kami ingin menghadirkan pengalaman yang melampaui kebiasaan menikmati kopi. Bukan hanya tentang apa yang diminum, tetapi juga suasana dan kenangan yang dibawa pulang.",
  },
];

// ========================================
// ABOUT US PAGE
// ========================================

    
    export default function AboutUs() {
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
          min-h-screen
          bg-[#F3F4F6] dark:bg-[#221f1f]
          text-gray-900 dark:text-white
          transition-colors duration-300
          overflow-hidden
        "
      >
        {/* ========================================
            HERO SECTION
        ======================================== */}
        <section
          className="
            relative min-h-[440px] sm:min-h-[530px]
            flex items-center justify-center
            bg-[#17130f]
          "
        >
          {/* BACKGROUND IMAGE */}
          <div
            className="
              absolute inset-0
              bg-cover bg-center
            "
            style={{
              backgroundImage: "url('/images/coffeebg.jpg')",
            }}
          />

          {/* OVERLAY */}
          <div className="absolute inset-0 bg-black/65" />

          {/* HERO CONTENT */}
          <div
            className="
              relative z-10
              max-w-4xl mx-auto
              px-5 py-20
              text-center text-white
            "
          >
            <p
              className="
                text-xs sm:text-sm
                font-semibold uppercase
                tracking-[0.35em]
                text-[#d7b993]
                mb-6
              "
            >
              Discover Our Story
            </p>

            <h1
              className="
                text-4xl sm:text-5xl lg:text-6xl
                font-bold leading-tight tracking-tight
              "
            >
              More Than Just
              <br />
              <span className="text-[#d4b38b]">
                Coffee.
              </span>
            </h1>

            <p
              className="
                mt-6 max-w-2xl mx-auto
                text-sm sm:text-base
                text-gray-200 leading-8
              "
            >
              Sebuah ruang untuk menikmati rasa,
              menemukan kenyamanan, dan menciptakan
              pengalaman yang lebih dari sekadar
              secangkir kopi.
            </p>

            <div
              className="
                w-20 h-[3px]
                bg-[#c9aa84]
                mx-auto mt-9 rounded-full
              "
            />
          </div>
        </section>

        {/* ========================================
            OUR STORY
        ======================================== */}
        <section
          className="
            max-w-6xl mx-auto
            px-5 sm:px-6
            py-20 lg:py-28
          "
        >
          <div
            className="
              grid grid-cols-1 lg:grid-cols-2
              gap-12 lg:gap-20 items-center
            "
          >
            {/* IMAGE */}
            <div
              className="
                relative overflow-hidden rounded-2xl
                bg-[#e8dfd4] dark:bg-[#332e29]
                min-h-[330px] sm:min-h-[460px]
              "
            >
              <img
                src="/images/locationbg.png"
                alt="Suasana NewLight"
                className="
                  w-full h-[330px] sm:h-[460px]
                  object-cover
                  hover:scale-105
                  transition-transform duration-700
                "
              />

              <div
                className="
                  absolute bottom-5 left-5
                  bg-white/95 dark:bg-[#171717]/95
                  rounded-xl px-5 py-4 shadow-lg
                "
              >
                <p
                  className="
                    text-xs uppercase tracking-[0.2em]
                    text-[#a47c4c] font-bold
                  "
                >
                  Our Philosophy
                </p>

                <p
                  className="
                    text-sm font-semibold mt-1
                    text-gray-900 dark:text-white
                  "
                >
                  Coffee. Comfort. Connection.
                </p>
              </div>
            </div>

            {/* STORY CONTENT */}
            <div>
              <p
                className="
                  text-xs font-bold uppercase
                  tracking-[0.3em]
                  text-[#a47c4c] dark:text-[#d4b996]
                  mb-5
                "
              >
                The Story Behind NewLight
              </p>

              <h2
                className="
                  text-3xl sm:text-4xl
                  font-bold leading-tight
                "
              >
                Every Cup
                <br />
                Has a Story.
              </h2>

              <div
                className="
                  w-14 h-[3px]
                  bg-[#c9aa84]
                  rounded-full my-7
                "
              />

              <div
                className="
                  space-y-5
                  text-sm sm:text-base
                  leading-8
                  text-gray-600 dark:text-gray-300
                  text-justify
                "
              >
                <p>
                  NewLight hadir dengan sebuah
                  gagasan sederhana: kopi bukan hanya
                  tentang minuman, tetapi juga tentang
                  pengalaman, suasana, dan cerita
                  yang tercipta di dalamnya.
                </p>

                <p>
                  Di tengah aktivitas yang terus
                  berjalan, kami percaya bahwa setiap
                  orang membutuhkan ruang untuk
                  berhenti sejenak, menikmati waktu,
                  dan menemukan kenyamanan dalam
                  hal-hal sederhana.
                </p>

                <p>
                  Berangkat dari pemikiran tersebut,
                  NewLight ingin menjadi lebih
                  dari sekadar tempat menikmati kopi.
                  Kami ingin menghadirkan ruang yang
                  terasa dekat, hangat, dan dapat
                  menjadi bagian dari keseharian
                  setiap pengunjung.
                </p>

                <p>
                  Bagi kami, kopi adalah awal dari
                  sebuah pengalaman. Sementara
                  percakapan, kebersamaan, dan
                  momen-momen kecil yang tercipta
                  adalah bagian yang membuatnya
                  lebih berarti.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================
            QUOTE SECTION
        ======================================== */}
        <section
          className="
            bg-[#29231e] dark:bg-[#151311]
            px-5 py-20 sm:py-24
            text-center
          "
        >
          <div className="max-w-3xl mx-auto">
            <p
              className="
                text-xs uppercase font-bold
                tracking-[0.3em]
                text-[#d4b38b] mb-7
              "
            >
              What We Believe
            </p>

            
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-semibold leading-relaxed text-white">
            &ldquo;Great coffee is not only about how it tastes,
            but also about{" "}
            <span className="text-[#d4b38b]">
                how it makes you feel.
            </span>
            &rdquo;
            </h2>


            <div
              className="
                w-12 h-[2px]
                bg-[#c9aa84]
                mx-auto mt-9
              "
            />

            <p
              className="
                text-sm text-gray-400
                mt-5 tracking-widest uppercase
              "
            >
              NewLight Philosophy
            </p>
          </div>
        </section>

        {/* ========================================
            EXPERIENCE SECTION
        ======================================== */}
        <section
          className="
            max-w-6xl mx-auto
            px-5 sm:px-6
            py-20 lg:py-28
          "
        >
          <div className="text-center max-w-3xl mx-auto">
            <p
              className="
                text-xs font-bold uppercase
                tracking-[0.3em]
                text-[#a47c4c] dark:text-[#d4b996]
                mb-5
              "
            >
              The NewLight Experience
            </p>

            <h2
              className="
                text-3xl sm:text-4xl
                font-bold
              "
            >
              More Than a Coffee Experience
            </h2>

            <p
              className="
                text-sm sm:text-base
                text-gray-600 dark:text-gray-300
                leading-8 mt-6
              "
            >
              Kami ingin setiap kunjungan memberikan
              sesuatu yang lebih dari sekadar
              menikmati menu favorit. Mulai dari
              kualitas sajian, kenyamanan suasana,
              hingga pengalaman yang membuat
              pengunjung ingin kembali.
            </p>
          </div>

          {/* VALUE CARDS */}
          <div
            className="
              grid grid-cols-1 md:grid-cols-3
              gap-6 mt-14
            "
          >
            {values.map((value) => (
              <article
                key={value.number}
                className="
                  group p-7 sm:p-8
                  rounded-2xl
                  bg-white dark:bg-[#111111]
                  border border-gray-200 dark:border-white/10
                  hover:border-[#c9aa84]
                  shadow-sm hover:shadow-xl
                  hover:-translate-y-1
                  transition-all duration-300
                "
              >
                <span
                  className="
                    text-4xl font-bold
                    text-[#d2b18b]
                    opacity-70
                  "
                >
                  {value.number}
                </span>

                <div
                  className="
                    w-10 h-[3px]
                    bg-[#c9aa84]
                    rounded-full mt-7 mb-6
                  "
                />

                <h3 className="text-xl font-bold mb-4">
                  {value.title}
                </h3>

                <p
                  className="
                    text-sm leading-7
                    text-gray-600 dark:text-gray-400
                  "
                >
                  {value.description}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* ========================================
            OUR VISION
        ======================================== */}
        <section
          className="
            bg-[#eae3da] dark:bg-[#2b2622]
            px-5 sm:px-6 py-20
            transition-colors duration-300
          "
        >
          <div className="max-w-4xl mx-auto text-center">
            <p
              className="
                text-xs font-bold uppercase
                tracking-[0.3em]
                text-[#a47c4c] dark:text-[#d4b996]
                mb-5
              "
            >
              Our Vision
            </p>

            <h2
              className="
                text-3xl sm:text-4xl
                font-bold mb-7
              "
            >
              Creating Moments,
              <br />
              Building Connections.
            </h2>

            <p
              className="
                max-w-3xl mx-auto
                text-sm sm:text-base leading-8
                text-gray-700 dark:text-gray-300
              "
            >
              Visi NewLight adalah menjadi
              ruang yang menghadirkan pengalaman
              menikmati kopi secara lebih personal
              dan berkesan. Kami ingin membangun
              hubungan yang lebih dekat dengan
              pelanggan melalui kualitas,
              kenyamanan, dan pelayanan yang
              memberikan kesan positif dalam
              setiap kunjungan.
            </p>
          </div>
        </section>

        {/* ========================================
            CALL TO ACTION
        ======================================== */}
        <section className="px-5 py-20 sm:py-24 text-center">
          <div className="max-w-3xl mx-auto">
            <p
              className="
                text-xs uppercase font-bold
                tracking-[0.3em]
                text-[#a47c4c] dark:text-[#d4b996]
                mb-5
              "
            >
              Be Part of Our Story
            </p>

            <h2
              className="
                text-3xl sm:text-4xl
                font-bold
              "
            >
              Your Next Coffee Moment
              <br />
              Starts Here.
            </h2>

            <p
              className="
                text-sm sm:text-base
                leading-8 mt-6
                text-gray-600 dark:text-gray-300
              "
            >
              Setiap kunjungan membawa cerita baru.
              Kami mengundangmu untuk mengenal
              NewLight lebih dekat, menikmati
              pilihan menu kami, dan menciptakan
              pengalaman yang berkesan.
            </p>

            <div
              className="
                flex flex-col sm:flex-row
                justify-center gap-3 mt-9
              "
            >
              <Link
                to="/"
                className="
                  inline-flex items-center justify-center
                  px-8 py-3 rounded-xl
                  bg-[#c9aa84] text-[#17120e]
                  font-semibold text-sm
                  hover:bg-[#e0c4a2]
                  transition-colors duration-300
                "
              >
                Explore Our Menu
              </Link>

              <Link
                to="/location"
                className="
                  inline-flex items-center justify-center
                  px-8 py-3 rounded-xl
                  border border-gray-300 dark:border-white/20
                  font-semibold text-sm
                  hover:bg-gray-200 dark:hover:bg-white/10
                  transition-colors duration-300
                "
              >
                Visit Our Location
              </Link>
            </div>
          </div>
        </section>

        {/* ========================================
            FOOTER
        ======================================== */}
        <footer
          className="
            border-t border-gray-200
            dark:border-white/10
            py-8 px-5 text-center
          "
        >
          <p className="font-bold italic text-lg">
            NewLight
            {/* kopihabitat. */}
          </p>

          <p
            className="
              text-xs mt-2
              text-gray-500 dark:text-gray-400
            "
          >
            More Than Just Coffee.
            Its an Experience.
          </p>
        </footer>
      </main>
    </>
  );
}
