# Week 11 (Sprint 09) — From Silent App to Connected App: Push Notification

> Pekan sebelumnya: [week 9 — async todo](week-09-async-todo.md).
> Spesifikasi: `week11-push-notification-spec.md` (president → HabitStreak).

Aplikasi dapat menerima notifikasi dari server, menampilkannya, dan membuka
halaman tujuan ketika notifikasi ditekan.

## Task 01 — Register Device for Notification

Alur: `HabitStreak → REQUEST PERMISSION → REGISTER DEVICE → GET PUSH TOKEN → SEND TOKEN TO SERVER`

| Komponen | Lokasi |
|---|---|
| Integrasi `expo-notifications` + handler foreground | `src/services/notifications.ts` |
| Runtime permission (get/request) + kanal Android | `src/services/notifications.ts` |
| Expo Push Token (`getExpoPushTokenAsync`) | `src/services/notifications.ts` |
| Kirim token ke backend (terkait akun) | `src/services/pushTokenApi.ts`, `POST /notifications/register` |
| Hook registrasi otomatis + retry | `src/hooks/usePushRegistration.ts` |
| Layar status izin + token (copy) | `src/notifications/NotificationsScreen.tsx` |

- Kanal Android dibuat **sebelum** minta izin/token (syarat Android 13+).
- Push token hanya didapat di **perangkat fisik**; remote push Android butuh
  **development build** (tidak jalan di Expo Go).
- `projectId` EAS dibutuhkan. Isi `EXPO_PUBLIC_EAS_PROJECT_ID`, atau jalankan
  `eas init` (menulis `extra.eas.projectId`). Jangan dikarang.

## Task 02 — Send Push Notification

`Server → Expo Push Service → Device → Receive → Display`

- `POST /notifications/send` (protected) mengambil token milik pengguna dari
  store lalu memanggil Expo Push API (`https://exp.host/--/api/v2/push/send`).
- Payload: `{ to, title, body, data, sound }`.
- `setNotificationHandler` membuat notifikasi tetap tampil saat app di foreground.
- Tombol "Kirim Notifikasi Uji" di layar Notifikasi memicu endpoint ini.

## Task 03 — Handle Notification Response

`NOTIFICATION RECEIVED → USER TAPS → READ PAYLOAD → IDENTIFY SCREEN → NAVIGATE`

- Listener: `addNotificationResponseReceivedListener` (foreground/background).
- Cold start (terminated): `getLastNotificationResponseAsync()`.
- Payload `{ screen, id }` dipetakan ke tab aplikasi — `src/services/notificationLink.ts`
  (`screen: "habit"` → tab "Kebiasaan", habit `id` disorot).
- `data` tak dikenal / kosong → fallback ke Beranda, tidak crash.
- Listener dibersihkan saat unmount (`subscription.remove()`).

## Endpoint backend (week 11)

| Method | Path | Body | Hasil |
|---|---|---|---|
| POST | `/notifications/register` | `{ token, platform }` | `{ ok, tokens }` |
| GET | `/notifications/tokens` | — | `{ tokens: [...] }` |
| POST | `/notifications/send` | `{ title, body, data }` | `{ sent, failed, tickets }` |

Store token: `server/pushtokens.json` (`{ [userId]: [{ token, platform, at }] }`).

## Checklist demo (7 langkah)

1. Jalankan aplikasi di perangkat fisik.
2. Dialog izin muncul → Izinkan.
3. Perangkat terdaftar (tab **Notifikasi**).
4. Expo Push Token didapat (`ExponentPushToken[...]`).
5. Token tersimpan di backend (status "Tersimpan di server").
6. Kirim notifikasi dari server (tombol uji / Expo push tool / `curl`).
7. Tekan notifikasi → tab tujuan terbuka.

Uji juga tiga state: **foreground**, **background**, **terminated**; dan
skenario izin ditolak (aplikasi tidak crash).

## Cara menguji

```powershell
npm run server        # jalankan API (port 3000)
npm run test:api      # 29 tes (termasuk registrasi & pengiriman)
npx expo start        # jalankan aplikasi
```

Contoh kirim manual (ganti token & JWT):

```powershell
curl -X POST http://localhost:3000/notifications/send `
  -H "Authorization: Bearer <JWT>" -H "Content-Type: application/json" `
  -d '{"title":"Pengingat Kebiasaan","body":"Selesaikan kebiasaanmu hari ini.","data":{"screen":"habit","id":"2"}}'
```
