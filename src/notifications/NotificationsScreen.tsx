// WEEK 11 — Layar Notifikasi.
//   Task 01: tampilkan status izin + Expo Push Token (Device Registered).
//   Task 02: tombol "Kirim Notifikasi Uji" memanggil server untuk mengirim push.
//   Task 03: payload uji memakai { screen, id } agar tap membuka tab tujuan.
import * as Clipboard from "expo-clipboard";
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { PushActions, PushState } from "../hooks/usePushRegistration";
import { kirimNotifikasi } from "../services/pushTokenApi";
import { C, MIN_TOUCH, bayangan } from "../theme";

type Props = {
  fs: (n: number) => number;
  push: PushActions;
  onKembali: () => void;
};

export default function NotificationsScreen({ fs, push, onKembali }: Props) {
  const [salin, setSalin] = useState(false);
  const [kirim, setKirim] = useState<"idle" | "mengirim">("idle");
  const [hasil, setHasil] = useState<string>("");

  const salinToken = async () => {
    if (!push.token) return;
    await Clipboard.setStringAsync(push.token);
    setSalin(true);
    setTimeout(() => setSalin(false), 1500);
  };

  const kirimUji = async () => {
    setKirim("mengirim");
    setHasil("");
    try {
      // Payload demo: buka tab "Kebiasaan" dan sorot habit id "2".
      const r = await kirimNotifikasi(
        "Pengingat Kebiasaan",
        "Waktunya menyelesaikan kebiasaanmu hari ini.",
        { screen: "habit", id: "2" },
      );
      setHasil(
        `Terkirim ke ${r.sent} perangkat${r.failed ? `, gagal ${r.failed}` : ""}.`,
      );
    } catch {
      setHasil("Gagal mengirim. Pastikan server berjalan & token tersimpan.");
    } finally {
      setKirim("idle");
    }
  };

  return (
    <View style={styles.wadah}>
      {/* JUDUL */}
      <View style={styles.baris}>
        <View style={styles.ikonKotak}>
          <Ionicons name="notifications" size={fs(26)} color="#ffffff" />
        </View>
        <View style={{ flex: 1 }}>
          <Text accessibilityRole="header" style={[styles.judul, { fontSize: fs(20) }]}>
            Push Notification
          </Text>
          <Text style={[styles.sub, { fontSize: fs(13) }]}>
            Daftarkan perangkat & terima notifikasi dari server.
          </Text>
        </View>
      </View>

      <Chip status={push.status} fs={fs} />

      {/* SEDANG MENDAFTAR */}
      {push.status === "registering" && (
        <View style={styles.memuat}>
          <ActivityIndicator size="large" color={C.primer} />
          <Text style={[styles.memuatTeks, { fontSize: fs(14) }]}>
            Mendaftarkan perangkat…
          </Text>
        </View>
      )}

      {/* TERDAFTAR (Task 01 sukses) */}
      {push.status === "registered" && push.token && (
        <View style={[styles.panel, styles.panelSukses]}>
          <View style={styles.panelHeader}>
            <Ionicons name="checkmark-circle" size={fs(24)} color={C.hijau} />
            <Text style={[styles.panelJudul, { fontSize: fs(17), color: C.hijau }]}>
              Perangkat Terdaftar
            </Text>
          </View>

          <Text style={[styles.label, { fontSize: fs(13) }]}>Expo Push Token</Text>
          <View style={styles.tokenKotak}>
            <Text selectable style={[styles.token, { fontSize: fs(12) }]}>
              {push.token}
            </Text>
          </View>
          <Tombol
            label={salin ? "Tersalin ✓" : "Salin Token"}
            ikon="copy-outline"
            onPress={salinToken}
            fs={fs}
          />

          <Text
            accessibilityLiveRegion="polite"
            style={[
              styles.sync,
              { fontSize: fs(13), color: push.sync === "gagal" ? C.merah : C.teksLembut },
            ]}
          >
            {push.sync === "tersimpan"
              ? "Token tersimpan di server (terkait akunmu)."
              : push.sync === "gagal"
                ? "Token didapat, tapi gagal disimpan ke server. Coba lagi."
                : "Menyimpan token ke server…"}
          </Text>

          {/* Task 02: uji kirim dari server */}
          <View style={styles.garis} />
          <Text style={[styles.label, { fontSize: fs(13) }]}>Uji Pengiriman (Task 02)</Text>
          <Tombol
            label={kirim === "mengirim" ? "Mengirim…" : "Kirim Notifikasi Uji"}
            ikon="paper-plane-outline"
            onPress={kirimUji}
            disabled={kirim === "mengirim" || push.sync !== "tersimpan"}
            fs={fs}
          />
          {!!hasil && (
            <Text
              accessibilityLiveRegion="polite"
              style={[styles.sync, { fontSize: fs(13), color: C.teksLembut }]}
            >
              {hasil}
            </Text>
          )}
        </View>
      )}

      {/* IZIN DITOLAK */}
      {push.status === "denied" && (
        <Panel
          ikon="close-circle"
          judul="Izin Notifikasi Ditolak"
          pesan={push.pesan}
          bahaya
          fs={fs}
        >
          {push.bisaMinta ? (
            <Tombol label="Izinkan Lagi" ikon="shield-checkmark" onPress={push.daftar} fs={fs} />
          ) : (
            <Tombol label="Buka Pengaturan" ikon="settings-outline" onPress={push.bukaPengaturan} fs={fs} />
          )}
          <Tombol label="Kembali" ikon="arrow-back" onPress={onKembali} sekunder fs={fs} />
        </Panel>
      )}

      {/* TIDAK DIDUKUNG / GAGAL (emulator, web, projectId hilang) */}
      {(push.status === "unsupported" || push.status === "error") && (
        <Panel
          ikon="alert-circle"
          judul="Belum Bisa Terdaftar"
          pesan={push.pesan}
          bahaya
          fs={fs}
        >
          <Tombol label="Coba Lagi" ikon="refresh" onPress={push.daftar} fs={fs} />
          <Tombol label="Kembali" ikon="arrow-back" onPress={onKembali} sekunder fs={fs} />
        </Panel>
      )}

      {push.status === "idle" && (
        <Panel
          ikon="notifications-off"
          judul="Daftarkan Perangkat"
          pesan="Tekan tombol untuk meminta izin dan mengambil Expo Push Token."
          fs={fs}
        >
          <Tombol label="Daftarkan Sekarang" ikon="notifications" onPress={push.daftar} fs={fs} />
          <Tombol label="Kembali" ikon="arrow-back" onPress={onKembali} sekunder fs={fs} />
        </Panel>
      )}
    </View>
  );
}

/* ------------------------------- Sub komponen ------------------------------- */

function Chip({ status, fs }: { status: PushState["status"]; fs: (n: number) => number }) {
  const map: Record<PushState["status"], { teks: string; warna: string; latar: string }> = {
    idle: { teks: "Belum terdaftar", warna: C.teksLembut, latar: C.garis },
    registering: { teks: "Mendaftar…", warna: C.primer, latar: C.primerMuda },
    registered: { teks: "Terdaftar", warna: C.hijau, latar: C.hijauMuda },
    denied: { teks: "Izin ditolak", warna: C.merah, latar: C.merahMuda },
    unsupported: { teks: "Tidak didukung", warna: C.kuning, latar: "#fef3c7" },
    error: { teks: "Gagal", warna: C.merah, latar: C.merahMuda },
  };
  const s = map[status];
  return (
    <View accessible accessibilityLabel={`Status: ${s.teks}`} style={[styles.chip, { backgroundColor: s.latar }]}>
      <View style={[styles.titik, { backgroundColor: s.warna }]} />
      <Text style={[styles.chipTeks, { fontSize: fs(13), color: s.warna }]}>{s.teks}</Text>
    </View>
  );
}

function Panel({
  ikon,
  judul,
  pesan,
  bahaya,
  fs,
  children,
}: {
  ikon: React.ComponentProps<typeof Ionicons>["name"];
  judul: string;
  pesan: string;
  bahaya?: boolean;
  fs: (n: number) => number;
  children: React.ReactNode;
}) {
  return (
    <View style={[styles.panel, bahaya && styles.panelBahaya]}>
      <View style={styles.panelHeader}>
        <Ionicons name={ikon} size={fs(24)} color={bahaya ? C.merah : C.primer} />
        <Text
          style={[styles.panelJudul, { fontSize: fs(17), color: bahaya ? C.merah : C.teks }]}
        >
          {judul}
        </Text>
      </View>
      <Text style={[styles.panelPesan, { fontSize: fs(14) }]}>{pesan}</Text>
      <View style={{ gap: 10 }}>{children}</View>
    </View>
  );
}

function Tombol({
  label,
  ikon,
  onPress,
  disabled,
  sekunder,
  fs,
}: {
  label: string;
  ikon: React.ComponentProps<typeof Ionicons>["name"];
  onPress: () => void | Promise<void>;
  disabled?: boolean;
  sekunder?: boolean;
  fs: (n: number) => number;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.tombol,
        sekunder && styles.tombolSekunder,
        disabled && styles.tombolNonaktif,
        pressed && !disabled && (sekunder ? styles.tombolSekunderDitekan : styles.tombolDitekan),
      ]}
    >
      <Ionicons
        name={ikon}
        size={fs(18)}
        color={sekunder ? C.primer : "#ffffff"}
      />
      <Text
        style={[
          styles.tombolTeks,
          { fontSize: fs(15), color: sekunder ? C.primer : "#ffffff" },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wadah: { paddingTop: 8, gap: 14 },

  baris: { flexDirection: "row", alignItems: "center", gap: 12 },
  ikonKotak: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: C.primer,
    alignItems: "center",
    justifyContent: "center",
  },
  judul: { fontWeight: "800", color: C.teks },
  sub: { color: C.teksLembut, marginTop: 2 },

  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  titik: { width: 10, height: 10, borderRadius: 5 },
  chipTeks: { fontWeight: "700" },

  memuat: { alignItems: "center", paddingVertical: 40, gap: 12 },
  memuatTeks: { color: C.teksLembut },

  panel: {
    backgroundColor: C.kartu,
    borderRadius: 20,
    padding: 18,
    gap: 12,
    ...bayangan,
  },
  panelSukses: { borderWidth: 2, borderColor: C.hijau },
  panelBahaya: { backgroundColor: C.merahMuda },
  panelHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  panelJudul: { fontWeight: "800" },
  panelPesan: { color: C.teksLembut, lineHeight: 20 },

  label: { fontWeight: "700", color: C.teks },
  tokenKotak: {
    backgroundColor: C.latar,
    borderWidth: 1,
    borderColor: C.garis,
    borderRadius: 12,
    padding: 12,
  },
  token: { color: C.teks, fontFamily: "monospace" },
  sync: { fontWeight: "600" },
  garis: { height: 1, backgroundColor: C.garis, marginVertical: 4 },

  tombol: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: MIN_TOUCH,
    paddingHorizontal: 18,
    borderRadius: 14,
    backgroundColor: C.primer,
  },
  tombolDitekan: { backgroundColor: C.primerGelap },
  tombolSekunder: {
    backgroundColor: C.kartu,
    borderWidth: 2,
    borderColor: C.primer,
  },
  tombolSekunderDitekan: { backgroundColor: C.primerMuda },
  tombolNonaktif: { opacity: 0.5 },
  tombolTeks: { fontWeight: "700" },
});
