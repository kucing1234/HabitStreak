import Constants from "expo-constants";
import { AppleMaps, GoogleMaps } from "expo-maps";
import { useMemo } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import { type TemaWarna } from "../theme";
import { useTemaWarna } from "../state/ThemeContext";
import { RADIUS_ZONA_METERS } from "./useLocation";

export type Props = {
  pusat: { latitude: number; longitude: number } | null;
  lokasi: { latitude: number; longitude: number } | null;
  zona: { latitude: number; longitude: number } | null;
  fs: (n: number) => number;
};

export default function LocationMap({ pusat, lokasi, zona, fs }: Props) {
  const colors = useTemaWarna();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const mapsAndroidConfigured =
    Constants.expoConfig?.extra?.mapsAndroidConfigured === true;

  if (!pusat) {
    return (
      <PetaTidakTersedia fs={fs}>
        Peta akan menampilkan posisi setelah lokasi berhasil diambil.
      </PetaTidakTersedia>
    );
  }
  if (Platform.OS === "android" && !mapsAndroidConfigured) {
    return (
      <PetaTidakTersedia fs={fs}>
        Tambahkan EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ke .env, lalu buat development build untuk mengaktifkan peta Android.
      </PetaTidakTersedia>
    );
  }

  const markers = lokasi
    ? [{ coordinates: lokasi, title: "Posisi Anda", showCallout: true }]
    : [];
  const circles = zona
    ? [
        {
          center: zona,
          radius: RADIUS_ZONA_METERS,
          color: "rgba(79, 70, 229, 0.12)",
          lineColor: colors.primer,
          lineWidth: 2,
        },
      ]
    : [];
  const cameraPosition = { coordinates: pusat, zoom: 15 };

  if (Platform.OS === "ios") {
    return (
      <View accessible accessibilityLabel="Peta posisi dan Zona Rutinitas" style={styles.peta}>
        <AppleMaps.View
          style={styles.petaIsi}
          cameraPosition={cameraPosition}
          markers={markers}
          circles={circles}
        />
      </View>
    );
  }

  return (
    <View accessible accessibilityLabel="Peta posisi dan Zona Rutinitas" style={styles.peta}>
      <GoogleMaps.View
        style={styles.petaIsi}
        cameraPosition={cameraPosition}
        markers={markers}
        circles={circles}
      />
    </View>
  );
}

function PetaTidakTersedia({ children, fs }: { children: string; fs: (n: number) => number }) {
  const C = useTemaWarna();
  const styles = createStyles(C);

  return (
    <View accessibilityRole="text" style={styles.petaInfo}>
      <Text style={[styles.petaInfoTeks, { fontSize: fs(13) }]}>{children}</Text>
    </View>
  );
}

function createStyles(C: TemaWarna) {
  return StyleSheet.create({
  peta: { height: 250, width: "100%", borderRadius: 14, overflow: "hidden" },
  petaIsi: { flex: 1 },
  petaInfo: {
    minHeight: 120,
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    borderRadius: 14,
    backgroundColor: C.primerMuda,
  },
  petaInfoTeks: { color: C.teksLembut, textAlign: "center", lineHeight: 19 },
  });
}
