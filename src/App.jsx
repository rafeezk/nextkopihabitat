
import { Route, Routes } from "react-router-dom";

// HALAMAN UTAMA
import HomePage from "./pages/HomePage";

// AUTHENTICATION
import Login from "./auth/Login";
import Register from "./auth/Register";
import AuthAdmin from "./auth/AuthAdmin";
import AuthRoute from "./auth/AuthRoute";

// HALAMAN PRODUK
import BeanDetail from "./pages/BeanDetail";
import CoffeeDetail from "./pages/CoffeeDetail";

// HALAMAN MAKANAN BARU
import FoodPage from "./pages/FoodPage";
import FoodDetail from "./pages/FoodDetail";

// HALAMAN USER
import CartPage from "./pages/CartPage";
import CheckoutPage from "./pages/CheckoutPage";
import ProfilePage from "./pages/ProfilePage";
import HistoryPage from "./pages/HistoryPage";
import SettingPage from "./pages/SettingPage";

// HALAMAN LAINNYA
import AboutPage from "./pages/AboutPage";
import ComingSoon from "./pages/ComingSoon";

// HALAMAN ADMIN
import ListData from "./admin/ListData";

export default function App() {
  return (
    <Routes>
      {/* HALAMAN PUBLIK */}
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* DETAIL BIJI KOPI */}
      <Route path="/detail/:id" element={<BeanDetail />} />

      {/* DETAIL MINUMAN KOPI */}
      <Route
        path="/coffee-detail/:id"
        element={<CoffeeDetail />}
      />

      {/* HALAMAN MAKANAN */}
      <Route path="/food" element={<FoodPage />} />
      <Route
        path="/food-detail/:id"
        element={<FoodDetail />}
      />

      {/* HALAMAN LAINNYA */}
      <Route path="/comingsoon" element={<ComingSoon />} />
      <Route path="/about" element={<AboutPage />} />

      {/* HALAMAN KHUSUS USER LOGIN */}
      <Route element={<AuthRoute />}>
        <Route path="/cart" element={<CartPage />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/setting" element={<SettingPage />} />
        <Route path="/history" element={<HistoryPage />} />
      </Route>

      {/* HALAMAN KHUSUS ADMIN */}
      <Route element={<AuthAdmin />}>
        <Route path="/admin" element={<ListData />} />
      </Route>
    </Routes>
  );
}
