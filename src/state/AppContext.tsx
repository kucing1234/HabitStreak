import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { AppState, type AppStateStatus } from "react-native";
import { updateStoredUserName, type SessionUser } from "../api/token";
import { C, C_GELAP, type TemaWarna } from "../theme";
import { ThemeProvider } from "./ThemeContext";

const KEY_NAMA = "hs_profile_name";
const KEY_TEMA = "hs_theme";

export type TemaAplikasi = "terang" | "gelap";

type AppContextValue = {
  user: SessionUser;
  displayName: string;
  theme: TemaAplikasi;
  colors: TemaWarna;
  appState: AppStateStatus;
  hydrated: boolean;
  preferenceError: string | null;
  updateDisplayName: (nama: string) => Promise<boolean>;
  updateTheme: (tema: TemaAplikasi) => Promise<boolean>;
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({
  user,
  children,
}: {
  user: SessionUser;
  children: ReactNode;
}) {
  const [displayName, setDisplayName] = useState(user.nama);
  const [theme, setTheme] = useState<TemaAplikasi>("terang");
  const [appState, setAppState] = useState<AppStateStatus>(
    AppState.currentState === "active" ||
    AppState.currentState === "background" ||
    AppState.currentState === "inactive"
      ? AppState.currentState
      : "inactive",
  );
  const [hydrated, setHydrated] = useState(false);
  const [preferenceError, setPreferenceError] = useState<string | null>(null);

  useEffect(() => {
    let aktif = true;

    Promise.all([
      AsyncStorage.getItem(KEY_NAMA),
      AsyncStorage.getItem(KEY_TEMA),
    ])
      .then(([namaTersimpan, temaTersimpan]) => {
        if (!aktif) return;
        setDisplayName(namaTersimpan?.trim() || user.nama);
        setTheme(
          temaTersimpan === "gelap" || temaTersimpan === "terang"
            ? temaTersimpan
            : "terang",
        );
        setPreferenceError(null);
      })
      .catch(() => {
        if (aktif) {
          setPreferenceError("Preferensi belum dapat dimuat.");
        }
      })
      .finally(() => {
        if (aktif) setHydrated(true);
      });

    return () => {
      aktif = false;
    };
  }, [user.nama]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      setAppState(nextState);
    });

    return () => subscription.remove();
  }, []);

  const updateDisplayName = useCallback(
    async (nama: string): Promise<boolean> => {
      const namaBersih = nama.trim();
      if (!namaBersih) {
        setPreferenceError("Nama tidak boleh kosong.");
        return false;
      }

      try {
        await AsyncStorage.setItem(KEY_NAMA, namaBersih);
        await updateStoredUserName(namaBersih);
        setDisplayName(namaBersih);
        setPreferenceError(null);
        return true;
      } catch {
        setPreferenceError("Nama baru belum dapat disimpan.");
        return false;
      }
    },
    [],
  );

  const updateTheme = useCallback(
    async (tema: TemaAplikasi): Promise<boolean> => {
      try {
        await AsyncStorage.setItem(KEY_TEMA, tema);
        setTheme(tema);
        setPreferenceError(null);
        return true;
      } catch {
        setPreferenceError("Preferensi tema belum dapat disimpan.");
        return false;
      }
    },
    [],
  );

  return (
    <AppContext.Provider
      value={{
        user,
        displayName,
        theme,
        colors: theme === "gelap" ? C_GELAP : C,
        appState,
        hydrated,
        preferenceError,
        updateDisplayName,
        updateTheme,
      }}
    >
      <ThemeProvider colors={theme === "gelap" ? C_GELAP : C}>
        {children}
      </ThemeProvider>
    </AppContext.Provider>
  );
}

export function useAppStateContext() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useAppStateContext harus digunakan di dalam AppProvider.");
  }
  return context;
}
