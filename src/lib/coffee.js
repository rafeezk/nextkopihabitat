
import { supabase } from "../createClient";

// ========================================
// FORMAT HARGA RUPIAH
// ========================================
export const toRupiah = (amount = 0) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);
};

// ========================================
// MENGAMBIL URL GAMBAR
// COFFEE, BEANS, DAN FOOD
// ========================================
export function getImageUrl(imagePath) {
  // Gambar default jika tidak ada gambar
  if (!imagePath) {
    return "/images/homebg.png";
  }

  let path = String(imagePath).trim();

  if (!path) {
    return "/images/homebg.png";
  }

  // Jika sudah berupa URL lengkap
  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  // Jika gambar berasal dari folder public
  if (path.startsWith("/images/")) {
    return path;
  }

  // Menghilangkan prefix yang tidak diperlukan
  path = path
    .replace(/^\/+/, "")
    .replace(
      /^storage\/v1\/object\/public\/coffee_images\//,
      ""
    )
    .replace(/^coffee_images\//, "");

  // Mendukung gambar lama yang hanya menyimpan nama file
  // Contoh: americano.jpg -> images/americano.jpg
  if (!path.includes("/")) {
    path = `images/${path}`;
  }

  // Generate public URL gambar Supabase
  const { data } = supabase.storage
    .from("coffee_images")
    .getPublicUrl(path);

  return data.publicUrl;
}

// ========================================
// TAMBAH KOPI KE KERANJANG
// ========================================
export async function addCoffeeToCart(coffeeId, user) {
  if (!user) {
    throw new Error(
      "Silakan login untuk menambahkan produk ke keranjang."
    );
  }

  if (!coffeeId) {
    throw new Error("ID kopi tidak valid.");
  }

  // Memanggil fungsi RPC Supabase
  const { error } = await supabase.rpc(
    "kopi_add_to_cart",
    {
      p_coffee_id: Number(coffeeId),
    }
  );

  if (error) {
    throw error;
  }

  // Memperbarui jumlah produk pada Navbar
  window.dispatchEvent(
    new Event("coffeecart:updated")
  );
}
