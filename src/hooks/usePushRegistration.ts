// WEEK 11 / TASK 01 — Register Device for Notification.
//
// Otomatis dijalankan saat pengguna login (App.tsx) dan bisa diulang manual
// dari layar Notifikasi. Urutan logika (SLIDE 12):
//   1. pastikan perangkat fisik  2. kanal Android  3. minta izin
//   4. ambil Expo Push Token     5. kirim token ke backend (terkait akun).
import * as Notifications from "expo-notifications";
import { useCallback, useEffect, useRef, useState } from "react";
import { Platform } from "react-native";
import { simpanPushToken } from "../services/pushTokenApi";
import {
  adalahPerangkatFisik,
  ambilExpoPushToken,
  bukaPengaturanNotifikasi,
  mintaIzinNotifikasi,
  pesanErrorToken,
  siapkanKanalAndroid,
} from "../services/notifications";

export type PushStatus =
  | "idle"
  | "registering"
  | "registered"
  | "denied"
  | "unsupported"
  | "error";

export type PushSync = "belum" | "tersimpan" | "gagal";

export type PushState = {
  status: PushStatus;
  token: string | null;
  sync: PushSync;
  pesan: string;
  bisaMinta: boolean;
};

const AWAL: PushState = {
  status: "idle",
  token: null,
  sync: "belum",
  pesan: "",
  bisaMinta: true,
};

export type PushActions = PushState & {
  /** Jalankan ulang registrasi perangkat (retry manual). */
  daftar: () => Promise<void>;
  bukaPengaturan: () => Promise<void>;
};

export function usePushRegistration(enabled: boolean): PushActions {
  const [state, setState] = useState<PushState>(AWAL);
  const inFlight = useRef(false);

  const daftar = useCallback(async () => {
    if (inFlight.current) return; // hindari registrasi ganda bersamaan
    inFlight.current = true;
    setState((s) => ({ ...s, status: "registering", pesan: "" }));
    try {
      if (Platform.OS === "web") {
        setState({
          status: "unsupported",
          token: null,
          sync: "belum",
          pesan: "Push Notification tidak tersedia di web. Jalankan di perangkat fisik.",
          bisaMinta: false,
        });
        return;
      }

      // 1. Perangkat fisik
      if (!adalahPerangkatFisik()) {
        setState({
          status: "unsupported",
          token: null,
          sync: "belum",
          pesan:
            "Butuh perangkat fisik (bukan emulator/simulator) untuk mendapatkan push token.",
          bisaMinta: false,
        });
        return;
      }

      // 2. Kanal Android (harus sebelum minta izin/token)
      await siapkanKanalAndroid();

      // 3. Runtime permission
      const izin = await mintaIzinNotifikasi();
      if (!izin.granted) {
        setState({
          status: "denied",
          token: null,
          sync: "belum",
          pesan:
            "Izin notifikasi ditolak. Aktifkan di pengaturan perangkat agar notifikasi diterima.",
          bisaMinta: izin.bisaMinta,
        });
        return;
      }

      // 4. Expo Push Token
      const token = await ambilExpoPushToken();

      // 5. Simpan token di backend, terkait akun pengguna
      setState({
        status: "registered",
        token,
        sync: "belum",
        pesan: "Perangkat terdaftar.",
        bisaMinta: false,
      });
      try {
        await simpanPushToken(token, Platform.OS);
        setState((s) => ({ ...s, sync: "tersimpan" }));
      } catch {
        setState((s) => ({ ...s, sync: "gagal" }));
      }
    } catch (e) {
      setState({
        status: "unsupported",
        token: null,
        sync: "belum",
        pesan: pesanErrorToken(e),
        bisaMinta: true,
      });
    } finally {
      inFlight.current = false;
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    // Dijadwalkan (bukan sinkron di body effect) agar setState di daftar()
    // tidak memicu cascading render.
    const id = setTimeout(() => void daftar(), 0);
    return () => clearTimeout(id);
  }, [enabled, daftar]);

  // Token bisa di-roll oleh layanan push: daftarkan token baru ke backend.
  useEffect(() => {
    if (!enabled) return;
    const sub = Notifications.addPushTokenListener((deviceToken) => {
      const baru =
        typeof deviceToken.data === "string" ? deviceToken.data : null;
      if (baru) simpanPushToken(baru, Platform.OS).catch(() => {});
    });
    return () => sub.remove();
  }, [enabled]);

  return { ...state, daftar, bukaPengaturan: bukaPengaturanNotifikasi };
}
