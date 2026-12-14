// WEEK 11 / TASK 03 — Tangani interaksi notifikasi (tap -> navigasi).
//
// Menangani 3 kondisi lifecycle (SLIDE 9):
//   Foreground  : listener addNotificationResponseReceivedListener.
//   Background  : sistem menampilkan; tap membuka app -> listener.
//   Terminated  : app dibuka dari notifikasi -> getLastNotificationResponse().
import * as Notifications from "expo-notifications";
import { useEffect, useState } from "react";
import {
  NotificationTarget,
  bacaTargetNotifikasi,
} from "../services/notificationLink";

/**
 * Pasang listener tap notifikasi + baca response terakhir (cold start).
 * Mengembalikan intent navigasi terakhir & fungsi untuk membersihkannya.
 */
export function useNotifications() {
  const [intent, setIntent] = useState<NotificationTarget | null>(null);

  useEffect(() => {
    let batal = false;

    // (Terminated) App dibuka dari notifikasi: ambil response tersimpan.
    // Versi async dipakai agar update state tidak sinkron di body effect.
    Notifications.getLastNotificationResponseAsync().then((last) => {
      if (batal || !last) return;
      setIntent(bacaTargetNotifikasi(last.notification.request.content.data));
      Notifications.clearLastNotificationResponse();
    });

    // (Foreground / Background) Pengguna menekan notifikasi.
    const sub = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        setIntent(
          bacaTargetNotifikasi(response.notification.request.content.data),
        );
        Notifications.clearLastNotificationResponse();
      },
    );

    return () => {
      batal = true;
      sub.remove(); // cleanup listener
    };
  }, []);

  const clearIntent = () => setIntent(null);
  return { intent, clearIntent };
}
