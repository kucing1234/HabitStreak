# Week 14 — Production Readiness & Release Engineering

## Tujuan

Menjadikan HabitStreak sebagai release candidate yang tervalidasi, aman, dan dapat dipasang sebagai production build.

## Identitas release

- Nama aplikasi: `HabitStreak`
- Versi: `1.0.0`
- Android package: `com.hafidzru.HabitStreak`
- iOS bundle identifier: `com.hafidzru.habitstreak`
- iOS build number: `1`
- Icon aplikasi: `assets/icon.png`

## Konfigurasi environment

Salin `.env.example` menjadi `.env`. Untuk pengujian lokal gunakan:

```env
EXPO_PUBLIC_API_URL=http://<IP-LAN-LAPTOP>:3000
APP_ENV=development
```

Untuk release production, API wajib memakai HTTPS:

```env
EXPO_PUBLIC_API_URL=https://api.domain-anda.id
APP_ENV=production
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=<public_restricted_key>
```

Nilai `EXPO_PUBLIC_*` dibundel ke aplikasi dan bukan tempat secret. API token, credential server, signing key, dan private key tidak boleh disimpan pada variabel tersebut.

## Security checklist

- [ ] Tidak ada API secret atau private key di source code.
- [ ] Production build memakai endpoint HTTPS.
- [ ] Debug mode dan diagnostic log dinonaktifkan pada production.
- [ ] SecureStore digunakan untuk access token.
- [ ] Permission hanya mencakup lokasi, sensor, notifikasi, dan fitur yang digunakan.
- [ ] Log tidak mencetak token, password, atau data sensitif.
- [ ] Google Maps key dibatasi dengan package/bundle identifier dan SHA-1/keystore.
- [ ] Konfigurasi EAS project dan signing diperiksa.

## Final QA

- Login dan register berhasil pada environment produksi.
- Session tetap aman setelah aplikasi ditutup/dibuka kembali.
- Habits, Todo, Sensor, Lokasi, dan Notifikasi menjalankan alur utama.
- Notifikasi dan deep link membuka tab HabitStreak yang benar.
- Loading, empty, offline, timeout, 401, dan API failure dapat dipulihkan.
- Smartphone kecil, smartphone besar, dan tablet diuji dalam portrait serta landscape.
- Tidak ada error kritis pada alur utama.

## Production build

Periksa dependency dan source sebelum build:

```bash
npm run check:release
```

Build Android AAB untuk distribusi:

```bash
npm run build:android:production
```

Build Android APK untuk instalasi/internal testing:

```bash
npm run build:android:apk
```

Build iOS:

```bash
npm run build:ios:production
```

Build iOS Simulator (tidak memerlukan Apple Developer signing):

```bash
npx eas-cli build --platform ios --profile ios-simulator
```

Setelah binary berhasil dibuat, instal pada perangkat fisik. Expo Go atau development build bukan pengganti pengujian release candidate.

## Bukti release

Untuk submission final, lampirkan:

1. Screenshot UI utama pada smartphone dan tablet.
2. Screenshot/loading, empty, offline, dan error recovery.
3. Catatan hasil final QA.
4. Build log EAS.
5. Link atau file APK/AAB/IPA yang dapat diinstal.

## Status pelaksanaan tugas

### Berhasil diuji pada iPhone melalui Expo Go

- Profil aplikasi berhasil dibuka.
- Lokasi, peta, dan sensor accelerometer berjalan.
- Endpoint habits merespons `GET /habits` dengan status `200`.
- Skenario offline dan pemulihan setelah server dinyalakan kembali berhasil.
- Pengiriman notifikasi uji berhasil dan pengguna mengonfirmasi pengujian notifikasi.

Pengujian ini adalah QA development melalui Expo Go, bukan pengujian production build.

### Build EAS yang tersedia

- Android production AAB berhasil dibuat: [unduh AAB](https://expo.dev/artifacts/eas/avEOFBeyZAnNX4PEtFKxCGFAWCQ7L2F8Sp4hyRYI_k0.aab) · [log build](https://expo.dev/accounts/hafidzrus-team/projects/HabitStreak/builds/5461ba95-625b-4706-8b3c-411c1f37c887).
- iOS Simulator build berhasil dibuat: [unduh simulator build](https://expo.dev/artifacts/eas/RbiKsHm9Kp5isIbL9UHYZSBDh6O4SRllIDEXhBhtysE.tar.gz) · [log build](https://expo.dev/accounts/hafidzrus-team/projects/HabitStreak/builds/6742a384-2cde-4b30-bc08-b8502b20c481).
- AAB ditujukan untuk distribusi Android; simulator archive tidak dapat dipasang pada iPhone.
- Kedua artifact terbaru dibuat setelah pembaruan dependency dan memuat URL API Quick Tunnel sementara.

### Belum terpenuhi untuk production release

- Environment EAS sudah memiliki `EXPO_PUBLIC_API_URL` dan `APP_ENV=production`, tetapi URL API mengarah ke Quick Tunnel sementara, bukan hosting permanen.
- API masih berjalan pada laptop melalui tunnel; `JWT_SECRET` hanya disetel pada sesi lokal. Untuk production, gunakan secret persisten di hosting backend dan penyimpanan data yang persisten.
- iOS IPA production belum dibuat karena Apple Developer signing belum tersedia.
- Build EAS belum dipasang dan diuji sebagai production release pada perangkat target.
- `npm run check:release` lulus (Expo Doctor 20/20, lint, dan TypeScript).
- Pembaruan dependency non-breaking sudah diterapkan. `npm audit --omit=dev` masih melaporkan 6 temuan moderate pada dependency transitif `css-what` dan `minimatch`; perbaikan otomatis yang tersisa berisiko menurunkan versi Expo/React Native secara breaking, jadi tidak dipaksakan.
