// WEEK 11 / TASK 01 — Notification service (Expo Push Service).
//
// Tanggung jawab:
//   - Notification handler: notifikasi remote tetap tampil saat app di FOREGROUND.
//   - Android notification channel (harus dibuat SEBELUM minta izin/token).
//   - Runtime permission (getPermissionsAsync -> requestPermissionsAsync).
//   - Ambil Expo Push Token (getExpoPushTokenAsync) berformat ExponentPushToken[...].
//
// Token HANYA bisa didapat di perangkat fisik (bukan emulator/web). Remote push
// di Android tidak jalan di Expo Go (SDK 53+) dan butuh development build.
import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

// Enum ini diekspor oleh expo-notifications saat runtime, tetapi resolver
// eslint-plugin-import tidak membacanya dari namespace. Ambil lewat alias
// (type-safe) agar referensi ke namespace tetap lolos lint.
const { AndroidImportance, IosAuthorizationStatus } =
  Notifications as unknown as {
    AndroidImportance: typeof Notifications.AndroidImportance;
    IosAuthorizationStatus: typeof Notifications.IosAuthorizationStatus;
  };

/** Kanal Android (kategori notifikasi: prioritas, suara, getaran). */
export const KANAL = {
  umum: "default",
  habit: "habit-reminder",
} as const;

// Handler: dipanggil saat notifikasi diterima ketika app sedang terbuka.
// Tanpa ini, notifikasi TIDAK tampil saat app di foreground.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true, // tampilkan banner
    shouldShowList: true, // simpan di notification list
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/** Buat kanal notifikasi Android sebelum meminta izin / token. */
export async function siapkanKanalAndroid(): Promise<void> {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync(KANAL.umum, {
    name: "Umum",
    importance: AndroidImportance.DEFAULT,
  });
  await Notifications.setNotificationChannelAsync(KANAL.habit, {
    name: "Pengingat Kebiasaan",
    importance: AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: "#4f46e5",
  });
}

export type IzinNotifikasi = {
  granted: boolean;
  /** true = pengguna masih bisa dimintai izin lagi (belum "jangan tanya lagi"). */
  bisaMinta: boolean;
};

/**
 * Runtime permission: cek izin saat ini, minta jika belum granted.
 * Di iOS, izin "provisional" tetap dianggap granted.
 */
export async function mintaIzinNotifikasi(): Promise<IzinNotifikasi> {
  const awal = await Notifications.getPermissionsAsync();
  const grantedAwal =
    awal.granted ||
    awal.ios?.status === IosAuthorizationStatus.PROVISIONAL;
  if (grantedAwal) return { granted: true, bisaMinta: awal.canAskAgain };

  const minta = await Notifications.requestPermissionsAsync();
  const granted =
    minta.granted ||
    minta.ios?.status === IosAuthorizationStatus.PROVISIONAL;
  return { granted, bisaMinta: minta.canAskAgain };
}

/** Buka pengaturan perangkat (dipakai saat izin "denied" & tidak bisa diminta lagi). */
export async function bukaPengaturanNotifikasi(): Promise<void> {
  // expo-linking tidak dipakai; cukup arahkan ke pengaturan aplikasi.
  // import dinamis agar bundle web tidak error.
  const { Linking } = await import("react-native");
  await Linking.openSettings();
}

/** Project ID EAS untuk Expo Push Token (jangan dikarang — minta ke user bila kosong). */
export function ambilProjectId(): string | undefined {
  return (
    process.env.EXPO_PUBLIC_EAS_PROJECT_ID?.trim() ||
    Constants.expoConfig?.extra?.eas?.projectId ||
    Constants.easConfig?.projectId ||
    undefined
  );
}

/** Ambil Expo Push Token perangkat, format: ExponentPushToken[xxxxxxxx]. */
export async function ambilExpoPushToken(): Promise<string> {
  const projectId = ambilProjectId();
  // Bila projectId tidak ada, getExpoPushTokenAsync menolak dengan
  // ERR_NOTIFICATIONS_NO_EXPERIENCE_ID — kita biarkan error ini naik ke pemanggil.
  const hasil = await Notifications.getExpoPushTokenAsync(
    projectId ? { projectId } : undefined,
  );
  return hasil.data;
}

/** Validasi format Expo Push Token. */
export const isExpoPushToken = (t: string): boolean =>
  /^Expo(nent)?PushToken\[[^\]]+\]$/.test(t);

/** Ringkas error dari getExpoPushTokenAsync menjadi pesan yang bisa dibaca. */
export function pesanErrorToken(e: unknown): string {
  const m = e instanceof Error ? e.message : String(e);
  if (/NO_EXPERIENCE_ID|project ID/i.test(m))
    return "projectId EAS belum diatur. Isi EXPO_PUBLIC_EAS_PROJECT_ID atau jalankan `eas init`.";
  if (/network|timeout|offline/i.test(m))
    return "Tidak dapat menghubungi Expo Push Service. Periksa koneksi internet.";
  return "Gagal mendapatkan push token. Coba lagi.";
}

export const adalahPerangkatFisik = (): boolean => Device.isDevice;
