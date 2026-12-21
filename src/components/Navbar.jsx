
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import { supabase } from "../createClient";

export default function Navbar({ transparent = false }) {
  const { user, username, role, logout } = useAuth();
  const navigate = useNavigate();

  const [cartCount, setCartCount] = useState(0);

  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem("theme") !== "light";
  });

  // ==========================================
  // LIGHT MODE DAN DARK MODE
  // ==========================================
  useEffect(() => {
    const theme = darkMode ? "dark" : "light";

    document.documentElement.setAttribute(
      "data-theme",
      theme
    );

    document.documentElement.classList.toggle(
      "dark",
      darkMode
    );

    document.body.removeAttribute("data-theme");

    localStorage.setItem("theme", theme);
  }, [darkMode]);

  function toggleTheme() {
    setDarkMode((previous) => !previous);
  }

  // ==========================================
  // MENGHITUNG CART COFFEE + FOOD
  // ==========================================
  useEffect(() => {
    if (!user?.id) {
      setCartCount(0);
      return;
    }

    let active = true;
    let requestId = 0;

    async function refreshCart() {
      const currentRequest = ++requestId;

      const [coffeeResult, foodResult] = await Promise.all([
        // Jumlah produk Coffee
        supabase
          .from("coffeecart")
          .select("id", {
            count: "exact",
            head: true,
          })
          .eq("id_user", user.id),

        // Jumlah produk Food
        supabase
          .from("foodcart")
          .select("id", {
            count: "exact",
            head: true,
          })
          .eq("id_user", user.id),
      ]);

      if (!active || currentRequest !== requestId) {
        return;
      }

      if (coffeeResult.error || foodResult.error) {
        console.error(
          "Gagal mengambil jumlah keranjang:",
          coffeeResult.error || foodResult.error
        );

        return;
      }

      const coffeeCount = coffeeResult.count || 0;
      const foodCount = foodResult.count || 0;

      setCartCount(coffeeCount + foodCount);
    }

    function handleCartUpdate() {
      void refreshCart();
    }

    // Ambil jumlah produk saat Navbar muncul
    void refreshCart();

    // Perbarui saat Coffee berubah
    window.addEventListener(
      "coffeecart:updated",
      handleCartUpdate
    );

    // Perbarui saat Food berubah
    window.addEventListener(
      "foodcart:updated",
      handleCartUpdate
    );

    // Perbarui ketika pengguna kembali ke browser
    window.addEventListener(
      "focus",
      handleCartUpdate
    );

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        void refreshCart();
      }
    }

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    return () => {
      active = false;
      requestId++;

      window.removeEventListener(
        "coffeecart:updated",
        handleCartUpdate
      );

      window.removeEventListener(
        "foodcart:updated",
        handleCartUpdate
      );

      window.removeEventListener(
        "focus",
        handleCartUpdate
      );

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, [user?.id]);

  // ==========================================
  // LOGOUT
  // ==========================================
  async function handleLogout() {
    const { error } = await logout();

    if (error) {
      alert(error.message);
      return;
    }

    navigate("/", { replace: true });
  }

  return (
    <header
      className={`
        navbar z-20 w-full px-4 md:px-8
        ${
          transparent
            ? "absolute bg-transparent text-white"
            : "relative border-b border-gray-200 dark:border-white/10 bg-white dark:bg-black text-black dark:text-white"
        }
      `}
    >
      {/* LOGO */}
      <div className="navbar-start">
        <Link
          to="/"
          className="font-bold text-lg md:text-xl italic"
        >
          {/* kopihabitat. */}
          newlight.id
        </Link>
      </div>

      {/* NAVIGASI DESKTOP */}
      <div className="navbar-center hidden md:flex gap-6 font-medium">
        <Link to="/" className="hover:underline">
          Home
        </Link>

        <a href="/#product" className="hover:underline">
          Beans
        </a>

        <a href="/#coffee" className="hover:underline">
          Coffee
        </a>

        <a href="/#location" className="hover:underline">
          Location
        </a>
      </div>

      {/* MENU KANAN */}
      <div className="navbar-end gap-2">

        {/* TOMBOL TEMA */}
        <button
          type="button"
          onClick={toggleTheme}
          title={
            darkMode
              ? "Aktifkan Light Mode"
              : "Aktifkan Dark Mode"
          }
          aria-label="Ganti tema"
          className="btn btn-ghost btn-sm"
        >
          {darkMode ? "☀" : "☾"}
        </button>

        {user ? (
          <>
            {/* USERNAME */}
            <span className="hidden lg:inline text-sm">
              Hi, {username}!
            </span>

            {/* KERANJANG */}
            <Link
              to="/cart"
              title="Keranjang"
              aria-label={`Buka keranjang, ${cartCount} produk`}
              className="btn btn-ghost btn-circle relative"
            >
              <svg
                viewBox="0 0 24 24"
                width="22"
                height="22"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M3 3h2l2 12h12l2-9H6M8 21a1 1 0 1 0 0-2 1 1 0 0 0 0 2m10 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2" />
              </svg>

              <span className="badge badge-sm absolute -top-1 -right-1">
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            </Link>

            {/* DROPDOWN AKUN */}
            <div className="dropdown dropdown-end">
              <button
                type="button"
                tabIndex={0}
                className="btn btn-sm btn-ghost"
              >
                Akun ▾
              </button>

              <ul
                tabIndex={0}
                className="
                  dropdown-content menu
                  p-2 shadow
                  bg-white dark:bg-[#222]
                  text-black dark:text-white
                  rounded-box w-44
                  z-50
                "
              >
                <li>
                  <Link to="/profile">
                    Profil
                  </Link>
                </li>

                <li>
                  <Link to="/history">
                    Riwayat
                  </Link>
                </li>

                {role === "admin" && (
                  <li>
                    <Link to="/admin">
                      Admin
                    </Link>
                  </li>
                )}

                <li>
                  <button
                    type="button"
                    onClick={() => void handleLogout()}
                  >
                    Logout
                  </button>
                </li>
              </ul>
            </div>
          </>
        ) : (
          <Link
            to="/login"
            className="
              btn btn-sm
              bg-white text-black
              border border-black
            "
          >
            Login
          </Link>
        )}
      </div>
    </header>
  );
}
