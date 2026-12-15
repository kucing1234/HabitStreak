import { Ionicons } from "@expo/vector-icons";
import { useMemo } from "react";
import { Pressable, Platform, StyleSheet, Text, View } from "react-native";
import { MIN_TOUCH, bayangan, type TemaWarna } from "../theme";
import { useTemaWarna } from "../state/ThemeContext";
import LocationMap from "./LocationMap";
import { RADIUS_ZONA_METERS, useLocation } from "./useLocation";

type Props = { fs: (n: number) => number };

export default function LocationScreen({ fs }: Props) {
  const s = useLocation();
  const colors = useTemaWarna();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={styles.wadah}>
      <View style={styles.judulBaris}>
        <View style={styles.ikonJudul}>
          <Ionicons name="location" size={26} color="#ffffff" />
        </View>
        <View style={styles.judulIsi}>
          <Text accessibilityRole="header" style={[styles.judul, { fontSize: fs(20) }]}>
            Lokasi & Zona Rutinitas
          </Text>
          <Text style={[styles.subjudul, { fontSize: fs(13) }]}>
            Lihat posisi dan buat pengingat berbasis lokasi.
          </Text>
        </View>
      </View>

      <View style={styles.privasi}>
        <Ionicons name="shield-checkmark-outline" size={18} color={colors.primer} />
        <Text style={[styles.privasiTeks, { fontSize: fs(12) }]}>
          Lokasi dibaca saat Anda memintanya atau memantau zona. Data lokasi tidak dikirim ke server HabitStreak.
        </Text>
      </View>

      <View style={styles.kartu}>
        <Text style={[styles.kartuJudul, { fontSize: fs(16) }]}>Lokasi Saat Ini</Text>
        {s.lokasi ? (
          <View style={styles.koordinatBaris}>
            <Koordinat label="Latitude" nilai={s.lokasi.coords.latitude.toFixed(6)} fs={fs} />
            <Koordinat label="Longitude" nilai={s.lokasi.coords.longitude.toFixed(6)} fs={fs} />
            <Koordinat
              label="Akurasi"
              nilai={
                s.lokasi.coords.accuracy === null
                  ? "Tidak tersedia"
                  : `±${s.lokasi.coords.accuracy.toFixed(1)} m`
              }
              fs={fs}
            />
          </View>
        ) : (
          <Text style={[styles.bantuan, { fontSize: fs(14) }]}>
            Tekan tombol untuk meminta izin dan membaca koordinat perangkat.
          </Text>
        )}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={s.memuat ? "Sedang mengambil lokasi" : "Ambil lokasi"}
          accessibilityHint="Meminta izin lokasi saat aplikasi digunakan, lalu membaca koordinat"
          accessibilityState={{ disabled: s.memuat }}
          disabled={s.memuat}
          onPress={() => void s.ambilLokasi()}
          style={({ pressed }) => [
            styles.tombol,
            s.memuat && styles.tombolNonaktif,
            pressed && !s.memuat && styles.tombolDitekan,
          ]}
        >
          <Ionicons
            name={s.memuat ? "hourglass-outline" : "navigate-outline"}
            size={20}
            color="#ffffff"
          />
          <Text style={[styles.tombolTeks, { fontSize: fs(15) }]}>
            {s.memuat ? "Mengambil Lokasi..." : "Ambil Lokasi"}
          </Text>
        </Pressable>

        {s.izinDitolak && (
          <View accessibilityRole="alert" style={styles.pesanBahaya}>
            <Text style={[styles.pesanBahayaTeks, { fontSize: fs(13) }]}>
              Izin lokasi ditolak. Aktifkan izin lokasi saat aplikasi digunakan untuk memakai fitur ini.
            </Text>
            {!s.bisaMintaLagi && Platform.OS !== "web" && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Buka pengaturan aplikasi"
                onPress={() => void s.bukaPengaturan()}
                style={styles.tombolSekunder}
              >
                <Text style={[styles.tombolSekunderTeks, { fontSize: fs(14) }]}>
                  Buka Pengaturan
                </Text>
              </Pressable>
            )}
          </View>
        )}
        {s.masalahLokasi && (
          <Text accessibilityRole="alert" style={[styles.pesanError, { fontSize: fs(13) }]}>
            {s.masalahLokasi}
          </Text>
        )}
        {s.masalahPengaturan && (
          <Text accessibilityRole="alert" style={[styles.pesanError, { fontSize: fs(13) }]}>
            {s.masalahPengaturan}
          </Text>
        )}
      </View>

      <View style={styles.kartu}>
        <Text style={[styles.kartuJudul, { fontSize: fs(16) }]}>Alamat Saat Ini</Text>
        <Text style={[styles.alamat, { fontSize: fs(14) }]}>
          {s.alamat ?? (s.lokasi ? "Alamat belum tersedia." : "Ambil lokasi untuk melihat alamat.")}
        </Text>
        {s.masalahAlamat && (
          <Text style={[styles.pesanInfo, { fontSize: fs(12) }]}>{s.masalahAlamat}</Text>
        )}
      </View>

      <View style={styles.kartu}>
        <Text style={[styles.kartuJudul, { fontSize: fs(16) }]}>Peta Lokasi</Text>
        <LocationMap
          pusat={s.pusatPeta}
          lokasi={
            s.lokasi
              ? {
                  latitude: s.lokasi.coords.latitude,
                  longitude: s.lokasi.coords.longitude,
                }
              : null
          }
          zona={s.zona}
          fs={fs}
        />
      </View>

      <View style={styles.kartu}>
        <View style={styles.judulKartuBaris}>
          <Text style={[styles.kartuJudul, { fontSize: fs(16) }]}>Zona Rutinitas</Text>
          <View style={styles.radius}>
            <Text style={[styles.radiusTeks, { fontSize: fs(12) }]}>
              {RADIUS_ZONA_METERS} m
            </Text>
          </View>
        </View>
        <Text style={[styles.bantuan, { fontSize: fs(13) }]}>
          Gunakan lokasi saat ini sebagai pusat zona. Pemantauan aktif hanya selama tab Lokasi terbuka.
        </Text>
        {s.zona ? (
          <>
            <View
              accessible
              accessibilityLabel={
                s.diDalamZona
                  ? "Status zona: berada di dalam Zona Rutinitas"
                  : "Status zona: berada di luar Zona Rutinitas"
              }
              style={[styles.statusZona, s.diDalamZona ? styles.statusDalam : styles.statusLuar]}
            >
              <Ionicons
                name={s.diDalamZona ? "checkmark-circle" : "walk"}
                size={20}
                color={s.diDalamZona ? colors.hijau : "#92400e"}
              />
              <Text
                style={[
                  styles.statusZonaTeks,
                  { fontSize: fs(14), color: s.diDalamZona ? colors.hijau : "#92400e" },
                ]}
              >
                {s.diDalamZona ? "Anda berada di dalam zona" : "Anda berada di luar zona"}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Hapus Zona Rutinitas"
              onPress={s.hapusZona}
              style={({ pressed }) => [styles.tombolHapus, pressed && styles.tombolHapusDitekan]}
            >
              <Ionicons name="close-circle-outline" size={20} color={colors.merah} />
              <Text style={[styles.tombolHapusTeks, { fontSize: fs(14) }]}>Hapus Zona</Text>
            </Pressable>
          </>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Jadikan lokasi saat ini sebagai Zona Rutinitas"
            accessibilityHint="Membuat zona dengan radius 150 meter dan mulai memantau saat tab Lokasi aktif"
            accessibilityState={{ disabled: !s.lokasi }}
            disabled={!s.lokasi}
            onPress={s.buatZona}
            style={({ pressed }) => [
              styles.tombol,
              !s.lokasi && styles.tombolNonaktif,
              pressed && s.lokasi && styles.tombolDitekan,
            ]}
          >
            <Ionicons name="radio-button-on-outline" size={20} color="#ffffff" />
            <Text style={[styles.tombolTeks, { fontSize: fs(15) }]}>
              Jadikan Zona Rutinitas
            </Text>
          </Pressable>
        )}
        {s.masalahPemantauan && (
          <Text accessibilityRole="alert" style={[styles.pesanError, { fontSize: fs(13) }]}>
            {s.masalahPemantauan}
          </Text>
        )}
      </View>
    </View>
  );
}

function Koordinat({
  label,
  nilai,
  fs,
}: {
  label: string;
  nilai: string;
  fs: (n: number) => number;
}) {
  const colors = useTemaWarna();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={styles.koordinat}>
      <Text style={[styles.koordinatLabel, { fontSize: fs(12) }]}>{label}</Text>
      <Text style={[styles.koordinatNilai, { fontSize: fs(15) }]}>{nilai}</Text>
    </View>
  );
}

function createStyles(C: TemaWarna) {
  return StyleSheet.create({
  wadah: { paddingTop: 16, paddingBottom: 24, gap: 14 },
  judulBaris: { flexDirection: "row", alignItems: "center", gap: 12 },
  ikonJudul: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: C.primer,
    alignItems: "center",
    justifyContent: "center",
  },
  judulIsi: { flex: 1 },
  judul: { fontWeight: "800", color: C.teks },
  subjudul: { color: C.teksLembut, marginTop: 2 },
  privasi: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: C.primerMuda,
    padding: 12,
    borderRadius: 14,
  },
  privasiTeks: { flex: 1, color: C.teksLembut, lineHeight: 18 },
  kartu: {
    backgroundColor: C.kartu,
    borderRadius: 18,
    padding: 16,
    gap: 12,
    ...bayangan,
  },
  kartuJudul: { fontWeight: "800", color: C.teks },
  koordinatBaris: { gap: 10 },
  koordinat: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    minHeight: 32,
  },
  koordinatLabel: { color: C.teksLembut },
  koordinatNilai: { color: C.teks, fontWeight: "700", textAlign: "right" },
  bantuan: { color: C.teksLembut, lineHeight: 20 },
  alamat: { color: C.teks, lineHeight: 21 },
  pesanInfo: { color: C.teksLembut, lineHeight: 18 },
  pesanError: { color: C.merah, lineHeight: 19, fontWeight: "600" },
  pesanBahaya: {
    gap: 10,
    backgroundColor: C.merahMuda,
    padding: 12,
    borderRadius: 12,
  },
  pesanBahayaTeks: { color: C.merah, lineHeight: 19 },
  tombol: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: MIN_TOUCH,
    backgroundColor: C.primer,
    paddingHorizontal: 16,
    borderRadius: 14,
  },
  tombolDitekan: { backgroundColor: C.primerGelap },
  tombolNonaktif: { opacity: 0.55 },
  tombolTeks: { color: "#ffffff", fontWeight: "700" },
  tombolSekunder: {
    alignSelf: "flex-start",
    minHeight: MIN_TOUCH,
    justifyContent: "center",
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: C.kartu,
  },
  tombolSekunderTeks: { color: C.merah, fontWeight: "700" },
  judulKartuBaris: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  radius: {
    backgroundColor: C.primerMuda,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  radiusTeks: { color: C.primer, fontWeight: "700" },
  statusZona: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: MIN_TOUCH,
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  statusDalam: { backgroundColor: C.hijauMuda },
  statusLuar: { backgroundColor: "#fef3c7" },
  statusZonaTeks: { fontWeight: "700" },
  tombolHapus: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: MIN_TOUCH,
    borderWidth: 1,
    borderColor: C.merah,
    borderRadius: 14,
  },
  tombolHapusDitekan: { backgroundColor: C.merahMuda },
  tombolHapusTeks: { color: C.merah, fontWeight: "700" },
  });
}
