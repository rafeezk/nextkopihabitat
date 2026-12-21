
import {
  createContext,
  useContext,
  useEffect,
  useCallback,
  useRef,
  useState,
} from "react";

import { supabase } from "../createClient";
import LoadingScreen from "../components/LoadingScreen";

// ========================================
// AUTH CONTEXT
// ========================================
const AuthContext = createContext(null);

// Durasi minimal loading dalam milidetik
const MIN_LOADING_TIME = 2000;

// ========================================
// CUSTOM HOOK AUTH
// ========================================
export function useAuth() {
  return useContext(AuthContext);
}

// ========================================
// AUTH PROVIDER
// ========================================
export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [username, setUsername] = useState("");
  const [role, setRole] = useState("user");
  const [phone, setPhone] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [loading, setLoading] = useState(true);

  // Mengontrol durasi minimal loading
  const [minLoadingDone, setMinLoadingDone] = useState(false);

  const mountedRef = useRef(false);
  const revisionRef = useRef(0);

  // ========================================
  // DURASI MINIMAL LOADING
  // ========================================
  useEffect(() => {
    const timer = setTimeout(() => {
      setMinLoadingDone(true);
    }, MIN_LOADING_TIME);

    return () => clearTimeout(timer);
  }, []);

  // ========================================
  // MEMUAT USER DAN PROFIL DARI SUPABASE
  // ========================================
  const applyUser = useCallback(async (currentUser) => {
    const revision = ++revisionRef.current;

    if (!mountedRef.current) return;

    // Jika user belum login
    if (!currentUser) {
      setUser(null);
      setUsername("");
      setRole("user");
      setPhone("");
      setAvatarUrl("");
      setLoading(false);
      return;
    }

    // Simpan user yang sedang login
    setUser(currentUser);

    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("username, role, phone, avatar_url")
        .eq("id", currentUser.id)
        .maybeSingle();

      // Hindari request lama mengubah state terbaru
      if (
        !mountedRef.current ||
        revision !== revisionRef.current
      ) {
        return;
      }

      if (error) {
        console.error(
          "Gagal memuat profil:",
          error.message
        );
      }

      setUsername(
        data?.username ||
          currentUser.user_metadata?.username ||
          currentUser.email?.split("@")[0] ||
          "User"
      );

      setRole(data?.role || "user");
      setPhone(data?.phone || "");
      setAvatarUrl(data?.avatar_url || "");

    } catch (error) {
      if (
        !mountedRef.current ||
        revision !== revisionRef.current
      ) {
        return;
      }

      console.error(
        "Kesalahan memuat profil:",
        error
      );

      setUsername(
        currentUser.user_metadata?.username ||
          currentUser.email?.split("@")[0] ||
          "User"
      );

      setRole("user");
      setPhone("");
      setAvatarUrl("");

    } finally {
      if (
        mountedRef.current &&
        revision === revisionRef.current
      ) {
        setLoading(false);
      }
    }
  }, []);

  // ========================================
  // REFRESH PROFILE SETELAH EDIT
  // ========================================
  const refreshProfile = useCallback(async () => {
    const { data, error } = await supabase.auth.getUser();

    if (error) {
      console.error(
        "Gagal memperbarui sesi user:",
        error.message
      );

      return { error };
    }

    await applyUser(data.user || null);

    return { error: null };
  }, [applyUser]);

  // ========================================
  // MENDETEKSI PERUBAHAN AUTENTIKASI
  // ========================================
  useEffect(() => {
    mountedRef.current = true;

    const { data: authListener } =
      supabase.auth.onAuthStateChange(
        (event, session) => {
          if (
            event === "INITIAL_SESSION" ||
            event === "SIGNED_IN" ||
            event === "SIGNED_OUT" ||
            event === "USER_UPDATED"
          ) {
            // Mengambil profil di luar callback auth
            setTimeout(() => {
              if (mountedRef.current) {
                void applyUser(session?.user || null);
              }
            }, 0);
          }

          if (
            event === "TOKEN_REFRESHED" &&
            session?.user
          ) {
            setUser(session.user);
          }
        }
      );

    return () => {
      mountedRef.current = false;
      revisionRef.current++;

      authListener.subscription.unsubscribe();
    };
  }, [applyUser]);

  // ========================================
  // LOGOUT
  // ========================================
  async function logout() {
    return await supabase.auth.signOut();
  }

  // ========================================
  // AUTH CONTEXT
  // ========================================
  const authValue = {
    user,
    username,
    role,
    phone,
    avatarUrl,
    loading,
    auth: Boolean(user),
    refreshProfile,
    logout,
  };

  // ========================================
  // LOADING SCREEN + PROVIDER
  // ========================================
  return (
    <AuthContext.Provider value={authValue}>
      {loading || !minLoadingDone
        ? <LoadingScreen />
        : children}
    </AuthContext.Provider>
  );
}
