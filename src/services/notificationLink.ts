// WEEK 11 / TASK 03 — Deep linking dari notifikasi.
//
// Membaca data payload notifikasi lalu memetakan `screen` ke tab aplikasi.
// Payload contoh: { "screen": "habit", "id": "3" }  ->  tab "Kebiasaan".
export type NotificationTarget = {
  tab: string;
  screen: string;
  /** Id habit yang disorot (hanya bila screen menunjuk ke kebiasaan). */
  habitId?: string;
  /** Penanda unik agar handler tahu intent baru (walau isi sama). */
  nonce: number;
};

/** Pemetaan nilai `screen` di payload -> nama tab di HomeScreen. */
const PETA_TAB: Record<string, string> = {
  beranda: "Beranda",
  home: "Beranda",
  habit: "Kebiasaan",
  habits: "Kebiasaan",
  kebiasaan: "Kebiasaan",
  statistik: "Statistik",
  stats: "Statistik",
  todo: "Todo",
  todos: "Todo",
  sensor: "Sensor",
  lokasi: "Lokasi",
  location: "Lokasi",
  profil: "Profil",
  profile: "Profil",
};

/**
 * Baca data payload notifikasi menjadi tujuan navigasi.
 * Selalu mengembalikan target (fallback ke Beranda) agar aplikasi tidak crash
 * saat payload tidak dikenal / kosong.
 */
export function bacaTargetNotifikasi(data: unknown): NotificationTarget {
  const o =
    typeof data === "object" && data !== null
      ? (data as Record<string, unknown>)
      : {};

  const screen =
    typeof o.screen === "string" && o.screen.trim()
      ? o.screen.trim().toLowerCase()
      : "beranda";
  const tab = PETA_TAB[screen] ?? "Beranda";

  const id =
    typeof o.id === "string"
      ? o.id
      : typeof o.id === "number"
        ? String(o.id)
        : undefined;

  return {
    tab,
    screen,
    habitId: tab === "Kebiasaan" ? id : undefined,
    nonce: Date.now(),
  };
}
