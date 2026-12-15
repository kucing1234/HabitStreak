import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import {
  Profiler,
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
} from "react";
import {
  Alert,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { User } from "../auth";
import StateView from "../components/StateView";
import { useHabits } from "../hooks/useHabits";
import { PushActions } from "../hooks/usePushRegistration";
import LocationScreen from "../location/LocationScreen";
import NotificationsScreen from "../notifications/NotificationsScreen";
import type { Habit } from "../models/habit";
import PerformanceScreen from "../performance/PerformanceScreen";
import {
  recordProfilerSample,
  recordRenderCommit,
} from "../performance/renderMetrics";
import SensorScreen from "../sensor/SensorScreen";
import { NotificationTarget } from "../services/notificationLink";
import TodoScreen from "../todos/TodoScreen";
import { useAppStateContext } from "../state/AppContext";
import { MIN_TOUCH, bayangan, type TemaWarna } from "../theme";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

type NavItem = { label: string; icon: IconName; iconAktif: IconName };

const NAV: NavItem[] = [
  { label: "Beranda", icon: "home-outline", iconAktif: "home" },
  {
    label: "Kebiasaan",
    icon: "checkmark-done-outline",
    iconAktif: "checkmark-done",
  },
  { label: "Statistik", icon: "stats-chart-outline", iconAktif: "stats-chart" },
  { label: "Sensor", icon: "pulse-outline", iconAktif: "pulse" }, // week 7
  { label: "Lokasi", icon: "location-outline", iconAktif: "location" }, // week 10
  { label: "Todo", icon: "list-outline", iconAktif: "list" }, // week 9
  { label: "Notifikasi", icon: "notifications-outline", iconAktif: "notifications" }, // week 11
  { label: "Profil", icon: "person-outline", iconAktif: "person" },
];

type Props = {
  user: User;
  onLogout: () => void;
  /** State registrasi push (week 11) — dipakai tab Notifikasi. */
  push?: PushActions;
  /** Tujuan navigasi dari notifikasi yang ditekan (deep linking). */
  navIntent?: NotificationTarget | null;
  /** Dipanggil setelah navIntent diproses. */
  onNavIntent?: () => void;
};

export default function HomeScreen({
  user,
  onLogout,
  push,
  navIntent,
  onNavIntent,
}: Props) {
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;
  const isSmall = width < 360;
  const isLarge = width >= 600;
  const isWide = isLandscape || isLarge;
  const scale = isSmall ? 0.9 : isLarge ? 1.15 : 1;
  const fs = useCallback((n: number) => Math.round(n * scale), [scale]);
  const pad = isLarge ? 32 : 20;

  // Ukuran gambar dihitung eksplisit agar selalu pas di layar (tidak terpotong)
  const lebarKonten = Math.min(width, 900);
  const kolom = lebarKonten - pad * 2;
  const heroW = isWide ? Math.floor((kolom - 20) / 2) : kolom;
  const heroH = Math.round((heroW * 560) / 1000);

  const [selesai, setSelesai] = useState<string[]>([]);
  const [tab, setTab] = useState("Beranda");
  const [sorot, setSorot] = useState<string | null>(null); // habit yang disorot
  const [namaDraft, setNamaDraft] = useState<string | null>(null);
  const [pesanProfil, setPesanProfil] = useState("");
  const {
    displayName,
    theme,
    colors,
    appState,
    hydrated,
    preferenceError,
    updateDisplayName,
    updateTheme,
  } = useAppStateContext();
  const styles = useMemo(() => createStyles(colors), [colors]);

  // WEEK 11 / TASK 03: notifikasi ditekan -> pindah ke tab tujuan (deep link).
  useEffect(() => {
    if (!navIntent) return;
    // Dijadwalkan agar setState tidak sinkron di body effect.
    const id = setTimeout(() => {
      setTab(navIntent.tab);
      setSorot(navIntent.habitId ?? null);
      onNavIntent?.();
    }, 0);
    return () => clearTimeout(id);
  }, [navIntent, onNavIntent]);

  // Data kebiasaan diambil dari REST API (bukan data statis lagi)
  const { habits, loading, mencobaLagi, refreshing, masalah, muatUlang, refresh } =
    useHabits();

  const total = habits.length;
  const jumlah = useMemo(
    () => habits.filter((h) => selesai.includes(h.id)).length,
    [habits, selesai],
  );
  const persen = total ? Math.round((jumlah / total) * 100) : 0;
  const maxStreak = useMemo(
    () => Math.max(1, ...habits.map((h) => h.streak)),
    [habits],
  );

  // Sprint 05: satu pintu untuk semua kondisi request API
  //   loading / retry -> error (4xx, 5xx, timeout, jaringan) / offline -> empty
  //   success         -> status = null, lalu daftar data ditampilkan
  const status = loading ? (
    <StateView jenis={mencobaLagi ? "retry" : "loading"} fs={fs} />
  ) : masalah ? (
    <StateView
      jenis={masalah.jenis}
      judul={masalah.judul}
      pesan={masalah.pesan}
      onCobaLagi={muatUlang}
      fs={fs}
    />
  ) : habits.length === 0 ? (
    <StateView jenis="empty" fs={fs} />
  ) : null;

  const toggleHabit = useCallback(
    (id: string) =>
      setSelesai((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
      ),
    [],
  );
  const clearHighlight = useCallback(() => setSorot(null), []);

  const konfirmasiLogout = () =>
    Alert.alert("Logout", "Apakah Anda yakin ingin keluar?", [
      { text: "Batal", style: "cancel" },
      { text: "Logout", style: "destructive", onPress: onLogout },
    ]);

  const simpanProfil = async () => {
    const berhasil = await updateDisplayName(namaDraft ?? displayName);
    setPesanProfil(
      berhasil ? "Nama berhasil disimpan." : preferenceError ?? "Nama belum dapat disimpan.",
    );
    if (berhasil) setNamaDraft(null);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style={theme === "gelap" ? "light" : "dark"} />

      {/* HEADER */}
      <View style={[styles.header, { paddingHorizontal: pad }]}>
        <View style={styles.headerKiri}>
          <Text style={[styles.sapaan, { fontSize: fs(13) }]}>
            Halo, {displayName} 👋
          </Text>
          <Text
            accessibilityRole="header"
            style={[styles.logo, { fontSize: fs(22) }]}
          >
            HabitStreak
          </Text>
        </View>
        <View
          accessible
          accessibilityLabel="Streak saat ini 6 hari"
          style={styles.badge}
        >
          <Ionicons name="flame" size={fs(18)} color="#b45309" />
          <Text style={[styles.badgeText, { fontSize: fs(14) }]}>6 hari</Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          tab === "Sensor" ||
          tab === "Todo" ||
          tab === "Lokasi" ||
          tab === "Performa" ? undefined : (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refresh}
              colors={[colors.primer]}
              tintColor={colors.primer}
            />
          )
        }
      >
        {tab === "Performa" ? (
          <View
            style={[
              styles.content,
              { width: lebarKonten, paddingHorizontal: pad },
            ]}
          >
            <PerformanceScreen fs={fs} onKembali={() => setTab("Profil")} />
          </View>
        ) : (
        <Profiler id="main-content" onRender={recordProfilerSample}>
        <ContentRenderProbe>
        {tab === "Sensor" ? (
          // WEEK 7: dipasang hanya saat tab aktif -> sensor berhenti saat pindah tab
          <View
            style={[
              styles.content,
              { width: lebarKonten, paddingHorizontal: pad },
            ]}
          >
            <SensorScreen
              lebar={kolom}
              fs={fs}
              onKembali={() => setTab("Beranda")}
            />
          </View>
        ) : tab === "Todo" ? (
          // WEEK 9: Todo List Async (GET / POST / PATCH). Punya tombol Refresh sendiri.
          <View
            style={[
              styles.content,
              { width: lebarKonten, paddingHorizontal: pad },
            ]}
          >
            <TodoScreen fs={fs} />
          </View>
        ) : tab === "Lokasi" ? (
          // WEEK 10: GPS, peta, reverse geocoding, dan geofence foreground.
          <View
            style={[
              styles.content,
              { width: lebarKonten, paddingHorizontal: pad },
            ]}
          >
            <LocationScreen fs={fs} />
          </View>
        ) : tab === "Notifikasi" && push ? (
          // WEEK 11: registrasi perangkat + Expo Push Token + uji kirim.
          <View
            style={[
              styles.content,
              { width: lebarKonten, paddingHorizontal: pad },
            ]}
          >
            <NotificationsScreen fs={fs} push={push} onKembali={() => setTab("Beranda")} />
          </View>
        ) : tab === "Profil" ? (
          <View
            style={[
              styles.content,
              { width: lebarKonten, paddingHorizontal: pad },
            ]}
          >
            <View style={styles.profilKartu}>
              <View style={styles.avatar}>
                <Ionicons name="person" size={fs(36)} color={colors.primer} />
              </View>
              <Text
                accessibilityRole="header"
                style={[styles.profilNama, { fontSize: fs(20) }]}
              >
                {displayName}
              </Text>
              <Text style={[styles.profilEmail, { fontSize: fs(14) }]}>
                {user.email}
              </Text>
            </View>

            <View style={styles.preferensiKartu}>
              <Text style={[styles.preferensiJudul, { fontSize: fs(16) }]}>
                State & preferensi
              </Text>

              <Text style={[styles.fieldLabel, { fontSize: fs(13) }]}>
                Nama tampilan
              </Text>
              <TextInput
                value={namaDraft ?? displayName}
                onChangeText={setNamaDraft}
                editable={hydrated}
                maxLength={40}
                style={[styles.fieldNama, { fontSize: fs(15) }]}
                placeholder="Nama Anda"
                placeholderTextColor={colors.placeholder}
              />
              <Pressable
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.tombolSimpan,
                  pressed && styles.tombolSimpanDitekan,
                ]}
                onPress={() => void simpanProfil()}
              >
                <Ionicons name="save-outline" size={fs(18)} color="#ffffff" />
                <Text style={[styles.tombolSimpanText, { fontSize: fs(14) }]}>
                  Simpan nama
                </Text>
              </Pressable>

              <Text style={[styles.fieldLabel, { fontSize: fs(13), marginTop: 16 }]}>
                Tema
              </Text>
              <View style={styles.pilihanTema}>
                {(["terang", "gelap"] as const).map((pilihan) => (
                  <Pressable
                    key={pilihan}
                    accessibilityRole="button"
                    accessibilityState={{ selected: theme === pilihan }}
                    style={[
                      styles.tombolTema,
                      theme === pilihan && styles.tombolTemaAktif,
                    ]}
                    onPress={() => void updateTheme(pilihan)}
                  >
                    <Ionicons
                      name={pilihan === "terang" ? "sunny-outline" : "moon-outline"}
                      size={fs(18)}
                      color={theme === pilihan ? "#ffffff" : colors.teksLembut}
                    />
                    <Text
                      style={[
                        styles.tombolTemaText,
                        theme === pilihan && styles.tombolTemaTextAktif,
                        { fontSize: fs(13) },
                      ]}
                    >
                      {pilihan === "terang" ? "Terang" : "Gelap"}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <View style={styles.lifecycleRow}>
                <Ionicons
                  name={appState === "active" ? "radio-button-on" : "pause-circle"}
                  size={fs(18)}
                  color={appState === "active" ? colors.hijau : colors.teksLembut}
                />
                <Text style={[styles.lifecycleText, { fontSize: fs(13) }]}>
                  App lifecycle: {appState}
                </Text>
              </View>

              {(pesanProfil || preferenceError) ? (
                <Text style={[styles.pesanPreferensi, { fontSize: fs(12) }]}>
                  {pesanProfil || preferenceError}
                </Text>
              ) : null}
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Buka monitor performa"
              style={({ pressed }) => [
                styles.tombolPerforma,
                pressed && styles.tombolPerformaDitekan,
              ]}
              onPress={() => setTab("Performa")}
            >
              <Ionicons name="speedometer-outline" size={fs(19)} color={colors.primer} />
              <Text style={[styles.tombolPerformaText, { fontSize: fs(14) }]}>
                Performa & Memori
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Logout"
              accessibilityHint="Keluar dari akun dan menghapus session"
              style={({ pressed }) => [
                styles.tombolLogout,
                pressed && styles.tombolLogoutDitekan,
              ]}
              onPress={konfirmasiLogout}
            >
              <Ionicons name="log-out-outline" size={fs(20)} color={colors.merah} />
              <Text style={[styles.tombolLogoutText, { fontSize: fs(16) }]}>
                Logout
              </Text>
            </Pressable>
          </View>
        ) : tab === "Statistik" ? (
          <View
            style={[
              styles.content,
              { width: lebarKonten, paddingHorizontal: pad },
            ]}
          >
            <Text
              accessibilityRole="header"
              style={[styles.sectionJudul, { fontSize: fs(18), marginTop: 16 }]}
            >
              Statistik Streak
            </Text>
            {status ?? habits.map((h) => (
              <View
                key={h.id}
                accessible
                accessibilityLabel={`${h.nama}, streak ${h.streak} hari`}
                style={styles.statKartu}
              >
                <View style={styles.progresAtas}>
                  <Text style={[styles.itemNama, { fontSize: fs(16) }]}>
                    {h.nama}
                  </Text>
                  <Text style={[styles.progresAngka, { fontSize: fs(15) }]}>
                    {h.streak} hari
                  </Text>
                </View>
                <View style={styles.track}>
                  <View
                    style={[
                      styles.fill,
                      {
                        width: `${Math.round((h.streak / maxStreak) * 100)}%`,
                        backgroundColor: h.warna,
                      },
                    ]}
                  />
                </View>
              </View>
            ))}
          </View>
        ) : (
          <View
            style={[
              styles.content,
              { width: lebarKonten, paddingHorizontal: pad },
            ]}
          >
            {/* HERO (hanya Beranda) */}
            {tab === "Beranda" && (
            <View style={[styles.atas, isWide && styles.atasWide]}>
              <Image
                source={require("../../assets/hero.png")}
                style={[styles.hero, { width: heroW, height: heroH }]}
                resizeMode="cover"
                accessible
                accessibilityRole="image"
                accessibilityLabel="Ilustrasi api streak dan tujuh hari kebiasaan, enam hari sudah selesai"
              />

              <View style={[styles.teks, isWide && styles.teksWide]}>
                <Text
                  accessibilityRole="header"
                  style={[styles.judul, { fontSize: fs(28) }]}
                >
                  Bangun Kebiasaan,{"\n"}Jaga Streak-mu
                </Text>
                <Text
                  style={[
                    styles.deskripsi,
                    { fontSize: fs(15), lineHeight: fs(22) },
                  ]}
                >
                  Catat kebiasaan harian, lihat progres streak, dan tetap
                  konsisten setiap hari.
                </Text>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Mulai Sekarang"
                  accessibilityHint="Membuka daftar kebiasaan"
                  style={({ pressed }) => [
                    styles.tombol,
                    pressed && styles.tombolDitekan,
                  ]}
                  onPress={() => setTab("Kebiasaan")}
                >
                  <Text style={[styles.tombolText, { fontSize: fs(16) }]}>
                    Mulai Sekarang
                  </Text>
                  <Ionicons
                    name="arrow-forward"
                    size={fs(20)}
                    color="#ffffff"
                  />
                </Pressable>
              </View>
            </View>

            )}

            {/* PROGRES HARI INI + DAFTAR (data dari API) */}
            {status ?? (
            <>
            <View
              accessible
              accessibilityRole="progressbar"
              accessibilityLabel={`Progres hari ini, ${jumlah} dari ${total} kebiasaan selesai`}
              accessibilityValue={{ min: 0, max: total, now: jumlah }}
              style={styles.progresKartu}
            >
              <View style={styles.progresAtas}>
                <Text style={[styles.progresJudul, { fontSize: fs(15) }]}>
                  Progres Hari Ini
                </Text>
                <Text style={[styles.progresAngka, { fontSize: fs(15) }]}>
                  {jumlah}/{total} selesai
                </Text>
              </View>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${persen}%` }]} />
              </View>
            </View>

            {/* DAFTAR KEBIASAAN */}
            <View style={styles.sectionHeader}>
              <Text
                accessibilityRole="header"
                style={[styles.sectionJudul, { fontSize: fs(18) }]}
              >
                Kebiasaan Hari Ini
              </Text>
              {tab === "Beranda" && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Lihat semua kebiasaan"
                accessibilityHint="Membuka daftar lengkap kebiasaan"
                style={styles.lihatSemuaWrap}
                onPress={() => setTab("Kebiasaan")}
              >
                <Text style={[styles.lihatSemua, { fontSize: fs(14) }]}>
                  Lihat Semua
                </Text>
                <Ionicons
                  name="chevron-forward"
                  size={fs(16)}
                  color={colors.primer}
                />
              </Pressable>
              )}
            </View>

            <View style={styles.daftar}>
              {habits.map((h) => (
                <HabitRow
                  key={h.id}
                  habit={h}
                  done={selesai.includes(h.id)}
                  highlighted={sorot === h.id}
                  wide={isWide}
                  fs={fs}
                  colors={colors}
                  styles={styles}
                  onToggle={toggleHabit}
                  onClearHighlight={clearHighlight}
                />
              ))}
            </View>
            </>
            )}
          </View>
        )}
        </ContentRenderProbe>
        </Profiler>
        )}
      </ScrollView>

      {/* NAVIGASI */}
      <View accessibilityRole="tablist" style={styles.nav}>
        {NAV.map((n) => {
          const aktif = tab === n.label;
          return (
            <Pressable
              key={n.label}
              accessibilityRole="tab"
              accessibilityLabel={n.label}
              accessibilityState={{ selected: aktif }}
              style={styles.navItem}
              onPress={() => setTab(n.label)}
            >
              <View style={[styles.navPil, aktif && styles.navPilAktif]}>
                <Ionicons
                  name={aktif ? n.iconAktif : n.icon}
                  size={22}
                  color={aktif ? colors.primer : colors.teksLembut}
                />
              </View>
              <Text
                maxFontSizeMultiplier={1.3}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                style={[styles.navLabel, aktif && styles.navLabelAktif]}
              >
                {n.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

function ContentRenderProbe({ children }: { children: React.ReactNode }) {
  useLayoutEffect(() => {
    recordRenderCommit();
  });

  return children;
}

const HabitRow = memo(function HabitRow({
  habit,
  done,
  highlighted,
  wide,
  fs,
  colors,
  styles,
  onToggle,
  onClearHighlight,
}: {
  habit: Habit;
  done: boolean;
  highlighted: boolean;
  wide: boolean;
  fs: (n: number) => number;
  colors: TemaWarna;
  styles: ReturnType<typeof createStyles>;
  onToggle: (id: string) => void;
  onClearHighlight: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={`${habit.nama}, streak ${habit.streak} hari`}
      accessibilityHint="Menandai kebiasaan ini selesai atau belum selesai"
      accessibilityState={{ checked: done }}
      style={[
        styles.item,
        { flexBasis: wide ? "48%" : "100%" },
        done && styles.itemSelesai,
        highlighted && styles.itemSorot,
      ]}
      onPress={() => {
        onClearHighlight();
        onToggle(habit.id);
      }}
    >
      <View style={[styles.ikonBulat, { backgroundColor: habit.latar }]}>
        <Ionicons name={habit.icon} size={fs(22)} color={habit.warna} />
      </View>

      <View style={styles.itemTeks}>
        <Text style={[styles.itemNama, { fontSize: fs(16) }]}>{habit.nama}</Text>
        {!!habit.deskripsi && (
          <Text numberOfLines={2} style={[styles.itemInfo, { fontSize: fs(13) }]}>
            {habit.deskripsi}
          </Text>
        )}
        <Text style={[styles.itemInfo, { fontSize: fs(13) }]}>
          {habit.streak} hari streak · {done ? "Selesai ✓" : "Belum selesai"}
        </Text>
      </View>

      <Ionicons
        name={done ? "checkmark-circle" : "ellipse-outline"}
        size={fs(28)}
        color={done ? colors.hijau : colors.ikonPasif}
      />
    </Pressable>
  );
});

function createStyles(C: TemaWarna) {
  return StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.latar },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    minHeight: 64,
    paddingVertical: 10,
  },
  headerKiri: { flexShrink: 1 },
  sapaan: { color: C.teksLembut },
  logo: { fontWeight: "800", color: C.primerGelap, letterSpacing: -0.3 },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#fef3c7",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  badgeText: { fontWeight: "800", color: "#92400e" },

  content: { alignSelf: "center", paddingBottom: 24 },

  atas: { flexDirection: "column" },
  atasWide: { flexDirection: "row", alignItems: "center", gap: 20 },
  hero: { borderRadius: 24 },
  teks: { marginTop: 20 },
  teksWide: { flex: 1, marginTop: 0 },

  judul: { fontWeight: "800", color: C.teks, letterSpacing: -0.5 },
  deskripsi: { color: C.teksLembut, marginTop: 8 },

  tombol: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: C.primer,
    minHeight: 54,
    paddingHorizontal: 20,
    borderRadius: 16,
    marginTop: 18,
    ...bayangan,
  },
  tombolDitekan: { backgroundColor: C.primerGelap },
  tombolText: { fontWeight: "700", color: "#ffffff" },

  progresKartu: {
    backgroundColor: C.kartu,
    borderRadius: 20,
    padding: 16,
    marginTop: 24,
    ...bayangan,
  },
  progresAtas: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  progresJudul: { fontWeight: "700", color: C.teks },
  progresAngka: { fontWeight: "700", color: C.primer },
  track: {
    height: 10,
    borderRadius: 999,
    backgroundColor: C.primerMuda,
    marginTop: 12,
    overflow: "hidden",
  },
  fill: { height: "100%", borderRadius: 999, backgroundColor: C.primer },

  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 20,
    marginBottom: 4,
  },
  sectionJudul: { fontWeight: "800", color: C.teks, flexShrink: 1 },
  lihatSemuaWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    minHeight: MIN_TOUCH,
    paddingLeft: 12,
  },
  lihatSemua: { fontWeight: "700", color: C.primer },

  daftar: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  item: {
    flexGrow: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 72,
    backgroundColor: C.kartu,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: "transparent",
    padding: 14,
    ...bayangan,
  },
  itemSelesai: { backgroundColor: C.hijauMuda, borderColor: C.hijau },
  itemSorot: { borderColor: C.primer, backgroundColor: C.primerMuda },
  ikonBulat: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
  },
  itemTeks: { flex: 1 },
  itemNama: { fontWeight: "700", color: C.teks },
  itemInfo: { color: C.teksLembut, marginTop: 2 },

  statusKotak: { paddingVertical: 32, alignItems: "stretch", gap: 12 },
  statusTeks: { color: C.teksLembut, textAlign: "center", marginTop: 8 },
  alert: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: C.merahMuda,
    borderRadius: 12,
    padding: 12,
  },
  alertTeks: { flex: 1, color: C.merah, fontWeight: "600" },

  statKartu: {
    backgroundColor: C.kartu,
    borderRadius: 18,
    padding: 16,
    marginTop: 12,
    ...bayangan,
  },

  profilKartu: {
    alignItems: "center",
    backgroundColor: C.kartu,
    borderRadius: 20,
    padding: 24,
    marginTop: 16,
    ...bayangan,
  },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: C.primerMuda,
    alignItems: "center",
    justifyContent: "center",
  },
  profilNama: { fontWeight: "800", color: C.teks, marginTop: 12 },
  profilEmail: { color: C.teksLembut, marginTop: 2 },
  preferensiKartu: {
    width: "100%",
    marginTop: 16,
    padding: 16,
    borderRadius: 16,
    backgroundColor: C.kartu,
    borderWidth: 1,
    borderColor: C.garis,
  },
  preferensiJudul: { fontWeight: "800", color: C.teks, marginBottom: 14 },
  fieldLabel: { color: C.teksLembut, fontWeight: "700", marginBottom: 6 },
  fieldNama: {
    minHeight: MIN_TOUCH,
    borderWidth: 1,
    borderColor: C.garis,
    borderRadius: 10,
    paddingHorizontal: 12,
    color: C.teks,
    backgroundColor: C.latar,
  },
  tombolSimpan: {
    minHeight: MIN_TOUCH,
    marginTop: 10,
    borderRadius: 10,
    backgroundColor: C.primer,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  tombolSimpanDitekan: { opacity: 0.85 },
  tombolSimpanText: { color: "#ffffff", fontWeight: "800" },
  pilihanTema: { flexDirection: "row", gap: 10 },
  tombolTema: {
    flex: 1,
    minHeight: MIN_TOUCH,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.garis,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  tombolTemaAktif: { backgroundColor: C.primer, borderColor: C.primer },
  tombolTemaText: { color: C.teksLembut, fontWeight: "700" },
  tombolTemaTextAktif: { color: "#ffffff" },
  tombolPerforma: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: MIN_TOUCH,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.primer,
    backgroundColor: C.kartu,
    marginTop: 16,
  },
  tombolPerformaDitekan: { backgroundColor: C.primerMuda },
  tombolPerformaText: { fontWeight: "700", color: C.primer },
  lifecycleRow: {
    minHeight: MIN_TOUCH,
    marginTop: 14,
    borderRadius: 10,
    backgroundColor: C.latar,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
  },
  lifecycleText: { color: C.teksLembut, fontWeight: "700" },
  pesanPreferensi: { color: C.teksLembut, marginTop: 8 },
  tombolLogout: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 54,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: C.merah,
    backgroundColor: C.kartu,
    marginTop: 20,
  },
  tombolLogoutDitekan: { backgroundColor: C.merahMuda },
  tombolLogoutText: { fontWeight: "700", color: C.merah },

  nav: {
    flexDirection: "row",
    backgroundColor: C.kartu,
    borderTopWidth: 1,
    borderTopColor: C.garis,
    paddingTop: 6,
    paddingBottom: 4,
  },
  navItem: {
    flex: 1,
    minHeight: 56,
    alignItems: "center",
    justifyContent: "center",
  },
  navPil: {
    width: 56,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  navPilAktif: { backgroundColor: C.primerMuda },
  navLabel: { fontSize: 12, color: C.teksLembut, marginTop: 2 },
  navLabelAktif: { color: C.primer, fontWeight: "700" },
  });
}