import { Ionicons } from "@expo/vector-icons";
import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { type TemaWarna } from "../theme";
import { useTemaWarna } from "../state/ThemeContext";
import type { Props } from "./LocationMap.native";

export default function LocationMap({ pusat, fs }: Props) {
  const C = useTemaWarna();
  const styles = useMemo(() => createStyles(C), [C]);

  return (
    <View accessibilityRole="text" style={styles.petaInfo}>
      <Ionicons name="map-outline" size={30} color={C.primer} />
      <Text style={[styles.petaInfoTeks, { fontSize: fs(13) }]}>
        {pusat
          ? "Peta interaktif tersedia di aplikasi Android dan iOS."
          : "Peta akan menampilkan posisi setelah lokasi berhasil diambil."}
      </Text>
    </View>
  );
}

function createStyles(C: TemaWarna) {
  return StyleSheet.create({
  petaInfo: {
    minHeight: 120,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 16,
    borderRadius: 14,
    backgroundColor: C.primerMuda,
  },
  petaInfoTeks: { color: C.teksLembut, textAlign: "center", lineHeight: 19 },
  });
}
