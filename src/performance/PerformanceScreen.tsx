import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTemaWarna } from "../state/ThemeContext";
import { MIN_TOUCH, bayangan } from "../theme";
import { getRenderMetrics, resetRenderMetrics } from "./renderMetrics";
import type { RenderMetrics } from "./renderMetrics";

type Props = {
  fs: (n: number) => number;
  onKembali: () => void;
};

export default function PerformanceScreen({ fs, onKembali }: Props) {
  const colors = useTemaWarna();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [fps, setFps] = useState<number | null>(null);
  const [metrics, setMetrics] = useState<RenderMetrics>(getRenderMetrics);

  useEffect(() => {
    let frameId = 0;
    let frameStart = 0;
    let frameCount = 0;

    const sampleFrame = (timestamp: number) => {
      if (frameStart === 0) frameStart = timestamp;
      frameCount += 1;

      const elapsed = timestamp - frameStart;
      if (elapsed >= 1000) {
        setFps(Math.round((frameCount * 1000) / elapsed));
        setMetrics(getRenderMetrics());
        frameStart = timestamp;
        frameCount = 0;
      }

      frameId = requestAnimationFrame(sampleFrame);
    };

    frameId = requestAnimationFrame(sampleFrame);
    return () => cancelAnimationFrame(frameId);
  }, []);

  const reset = () => {
    resetRenderMetrics();
    setMetrics(getRenderMetrics());
    setFps(null);
  };
  const averageActual = metrics.profilerSamples
    ? metrics.totalActualMs / metrics.profilerSamples
    : null;
  const averageBase = metrics.profilerSamples
    ? metrics.totalBaseMs / metrics.profilerSamples
    : null;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.iconBox}>
          <Ionicons name="speedometer" size={fs(25)} color="#ffffff" />
        </View>
        <View style={styles.headerText}>
          <Text accessibilityRole="header" style={[styles.title, { fontSize: fs(20) }]}>
            Performa & Memori
          </Text>
          <Text style={[styles.subtitle, { fontSize: fs(13) }]}>
            Monitor rendering dan kelola resource aplikasi.
          </Text>
        </View>
      </View>

      <View style={styles.metrics}>
        <Metric
          label="FPS JavaScript"
          value={fps === null ? "—" : `${fps}`}
          detail="Perkiraan dari frame callback JS"
          fs={fs}
          styles={styles}
        />
        <Metric
          label="Render commits"
          value={`${metrics.commits}`}
          detail="Konten utama sejak reset"
          fs={fs}
          styles={styles}
        />
        <Metric
          label="React Profiler rata-rata"
          value={
            averageActual === null ? "—" : `${averageActual.toFixed(2)} ms`
          }
          detail={
            metrics.profilerSamples
              ? `Terpanjang ${metrics.maxActualMs.toFixed(2)} ms`
              : "Profiler duration tidak tersedia di sesi ini"
          }
          fs={fs}
          styles={styles}
        />
        <Metric
          label="Estimasi tanpa bailout"
          value={
            averageBase === null ? "—" : `${averageBase.toFixed(2)} ms`
          }
          detail="baseDuration React Profiler"
          fs={fs}
          styles={styles}
        />
      </View>

      <View style={styles.note}>
        <Text style={[styles.noteTitle, { fontSize: fs(15) }]}>
          CPU & RAM perangkat
        </Text>
        <Text style={[styles.noteText, { fontSize: fs(13) }]}>
          Expo Go tidak menyediakan pembacaan CPU dan RAM native yang akurat dari
          JavaScript. Untuk data perangkat gunakan React Native DevTools, Android
          Studio Profiler, atau Xcode Instruments. FPS di atas hanya perkiraan
          JavaScript, bukan FPS native/UI.
        </Text>
      </View>

      <Text style={[styles.hint, { fontSize: fs(12) }]}>
        Jumlah commit dihitung setiap kali konten utama selesai dirender. Durasi
        hanya tersedia jika React Profiler aktif di runtime ini. Buka
        Beranda/Kebiasaan dan lakukan interaksi untuk mengumpulkan sampel.
      </Text>

      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
          onPress={reset}
        >
          <Ionicons name="refresh" size={fs(18)} color={colors.primer} />
          <Text style={[styles.buttonText, { fontSize: fs(14) }]}>Reset pengukuran</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.button,
            styles.buttonPrimary,
            pressed && styles.buttonPrimaryPressed,
          ]}
          onPress={onKembali}
        >
          <Ionicons name="arrow-back" size={fs(18)} color="#ffffff" />
          <Text style={[styles.buttonText, styles.buttonPrimaryText, { fontSize: fs(14) }]}>
            Kembali ke Profil
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

function Metric({
  label,
  value,
  detail,
  fs,
  styles,
}: {
  label: string;
  value: string;
  detail: string;
  fs: (n: number) => number;
  styles: ReturnType<typeof createStyles>;
}) {
  return (
    <View style={styles.metric}>
      <Text style={[styles.metricLabel, { fontSize: fs(12) }]}>{label}</Text>
      <Text style={[styles.metricValue, { fontSize: fs(20) }]}>{value}</Text>
      <Text style={[styles.metricDetail, { fontSize: fs(11) }]}>{detail}</Text>
    </View>
  );
}

function createStyles(C: ReturnType<typeof useTemaWarna>) {
  return StyleSheet.create({
    container: { paddingTop: 16, paddingBottom: 24, gap: 14 },
    header: { flexDirection: "row", alignItems: "center", gap: 12 },
    iconBox: {
      width: 52,
      height: 52,
      borderRadius: 16,
      backgroundColor: C.primer,
      alignItems: "center",
      justifyContent: "center",
    },
    headerText: { flex: 1 },
    title: { fontWeight: "800", color: C.teks },
    subtitle: { color: C.teksLembut, marginTop: 2 },
    metrics: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
    metric: {
      flexBasis: "48%",
      flexGrow: 1,
      minHeight: 112,
      padding: 14,
      borderRadius: 16,
      backgroundColor: C.kartu,
      borderWidth: 1,
      borderColor: C.garis,
      ...bayangan,
    },
    metricLabel: { color: C.teksLembut, fontWeight: "700" },
    metricValue: { color: C.primer, fontWeight: "800", marginTop: 8 },
    metricDetail: { color: C.teksLembut, marginTop: 4, lineHeight: 16 },
    note: {
      padding: 14,
      borderRadius: 16,
      backgroundColor: C.kartu,
      borderWidth: 1,
      borderColor: C.garis,
      gap: 6,
    },
    noteTitle: { color: C.teks, fontWeight: "800" },
    noteText: { color: C.teksLembut, lineHeight: 19 },
    hint: { color: C.teksLembut, lineHeight: 18 },
    actions: { gap: 10 },
    button: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      minHeight: MIN_TOUCH,
      paddingHorizontal: 14,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: C.primer,
      backgroundColor: C.kartu,
    },
    buttonPressed: { backgroundColor: C.primerMuda },
    buttonPrimary: { backgroundColor: C.primer, borderColor: C.primer },
    buttonPrimaryPressed: { opacity: 0.85 },
    buttonText: { fontWeight: "700", color: C.primer },
    buttonPrimaryText: { color: "#ffffff" },
  });
}
