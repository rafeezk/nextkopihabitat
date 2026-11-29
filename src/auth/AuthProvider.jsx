
import {
  createContext,
  useContext,
  useEffect,
  useCallback,
  useRef,
  useState,
} from "react";
import { supabase } from "../createClient";

const AuthContext = createContext(null);

export function useAuth() {
  return useContext(AuthContext);
}

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [username, setUsername] = useState("");
  const [role, setRole] = useState("user");
  const [phone, setPhone] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [loading, setLoading] = useState(true);

  const mountedRef = useRef(false);
  const revisionRef = useRef(0);

  // MEMUAT USER DAN PROFIL DARI SUPABASE
  const applyUser = useCallback(async (currentUser) => {
    const revision = ++revisionRef.current;

    if (!mountedRef.current) return;

    if (!currentUser) {
      setUser(null);
      setUsername("");
      setRole("user");
      setPhone("");
      setAvatarUrl("");
      setLoading(false);
      return;
    }

    setUser(currentUser);

    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("username, role, phone, avatar_url")
        .eq("id", currentUser.id)
        .maybeSingle();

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

      console.error("Kesalahan memuat profil:", error);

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

  // MENYINKRONKAN DATA SETELAH EDIT PROFILE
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

  // MENDETEKSI PERUBAHAN AUTENTIKASI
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
            // Query profil dijalankan di luar callback auth.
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

  // LOGOUT
  async function logout() {
    return await supabase.auth.signOut();
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        username,
        role,
        phone,
        avatarUrl,
        loading,
        auth: Boolean(user),
        refreshProfile,
        logout,
      }}
    >
      {loading ? (
        <div
          className="
            min-h-screen
            flex items-center justify-center
            bg-[#F3F4F6]
            dark:bg-[#221f1f]
            text-gray-900
            dark:text-white
            transition-colors duration-300
          "
        >
          <p>Memuat akun Kopi Habitat...</p>
        </div>
      ) : (
        children
      )}
    </AuthContext.Provider>
  );
}
