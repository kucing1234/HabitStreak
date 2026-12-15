export const C = {
  primer: "#4f46e5",
  primerGelap: "#3730a3",
  primerMuda: "#eef2ff",
  teks: "#0f172a",
  teksLembut: "#475569",
  latar: "#f8fafc",
  kartu: "#ffffff",
  garis: "#e2e8f0",
  hijau: "#15803d",
  hijauMuda: "#dcfce7",
  kuning: "#fbbf24",
  placeholder: "#64748b", // kontras >= 4.5:1 di atas putih
  ikonPasif: "#64748b", // kontras >= 3:1 untuk komponen UI
  merah: "#b91c1c",
  merahMuda: "#fee2e2",
};

export const C_GELAP = {
  primer: "#a5b4fc",
  primerGelap: "#c7d2fe",
  primerMuda: "#312e81",
  teks: "#f1f5f9",
  teksLembut: "#cbd5e1",
  latar: "#0f172a",
  kartu: "#1e293b",
  garis: "#334155",
  hijau: "#4ade80",
  hijauMuda: "#14532d",
  kuning: "#fbbf24",
  placeholder: "#94a3b8",
  ikonPasif: "#94a3b8",
  merah: "#f87171",
  merahMuda: "#7f1d1d",
} as const;

export type TemaWarna = typeof C | typeof C_GELAP;

export const MIN_TOUCH = 48;

export const bayangan = {
  shadowColor: "#0f172a",
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.08,
  shadowRadius: 12,
  elevation: 3,
} as const;