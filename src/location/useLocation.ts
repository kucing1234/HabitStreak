import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Linking, Platform } from "react-native";
import * as Location from "expo-location";

export const RADIUS_ZONA_METERS = 150;

type Koordinat = {
  latitude: number;
  longitude: number;
};

function pesanError(error: unknown) {
  return error instanceof Error ? error.message : "Terjadi kesalahan yang tidak diketahui.";
}

function formatAlamat(alamat: Location.LocationGeocodedAddress) {
  const bagian = [
    alamat.streetNumber,
    alamat.street,
    alamat.district,
    alamat.subregion,
    alamat.city,
    alamat.region,
    alamat.postalCode,
    alamat.country,
  ].filter((bagian): bagian is string => Boolean(bagian?.trim()));

  const unik = bagian.filter(
    (nilai, indeks) =>
      bagian.findIndex((lain) => lain.toLocaleLowerCase() === nilai.toLocaleLowerCase()) === indeks,
  );

  return unik.join(", ") || alamat.name || null;
}

function jarakMeter(a: Koordinat, b: Koordinat) {
  const radian = (derajat: number) => (derajat * Math.PI) / 180;
  const deltaLintang = radian(b.latitude - a.latitude);
  const deltaBujur = radian(b.longitude - a.longitude);
  const nilai =
    Math.sin(deltaLintang / 2) ** 2 +
    Math.cos(radian(a.latitude)) *
      Math.cos(radian(b.latitude)) *
      Math.sin(deltaBujur / 2) ** 2;
  const nilaiTerbatas = Math.min(1, Math.max(0, nilai));

  return 6_371_000 * 2 * Math.atan2(Math.sqrt(nilaiTerbatas), Math.sqrt(1 - nilaiTerbatas));
}

export function useLocation() {
  const [lokasi, setLokasi] = useState<Location.LocationObject | null>(null);
  const [pusatPeta, setPusatPeta] = useState<Koordinat | null>(null);
  const [alamat, setAlamat] = useState<string | null>(null);
  const [memuat, setMemuat] = useState(false);
  const [izinDitolak, setIzinDitolak] = useState(false);
  const [bisaMintaLagi, setBisaMintaLagi] = useState(true);
  const [masalahLokasi, setMasalahLokasi] = useState<string | null>(null);
  const [masalahAlamat, setMasalahAlamat] = useState<string | null>(null);
  const [masalahPengaturan, setMasalahPengaturan] = useState<string | null>(null);
  const [zona, setZona] = useState<Koordinat | null>(null);
  const [diDalamZona, setDiDalamZona] = useState<boolean | null>(null);
  const [masalahPemantauan, setMasalahPemantauan] = useState<string | null>(null);
  const requestId = useRef(0);

  useEffect(
    () => () => {
      requestId.current += 1;
    },
    [],
  );

  const ambilLokasi = useCallback(async () => {
    const id = requestId.current + 1;
    requestId.current = id;
    setMemuat(true);
    setMasalahLokasi(null);
    setMasalahAlamat(null);
    setMasalahPengaturan(null);
    setAlamat(null);

    try {
      const izin = await Location.requestForegroundPermissionsAsync();
      if (requestId.current !== id) return;

      setBisaMintaLagi(izin.canAskAgain);
      if (izin.status !== "granted") {
        setIzinDitolak(true);
        return;
      }

      setIzinDitolak(false);
      const hasil = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      if (requestId.current !== id) return;

      setLokasi(hasil);
      setPusatPeta({
        latitude: hasil.coords.latitude,
        longitude: hasil.coords.longitude,
      });

      if (Platform.OS === "web") {
        setMasalahAlamat("Alamat tersedia melalui layanan lokasi di Android dan iOS.");
        return;
      }

      try {
        const [hasilAlamat] = await Location.reverseGeocodeAsync({
          latitude: hasil.coords.latitude,
          longitude: hasil.coords.longitude,
        });
        if (requestId.current !== id) return;
        const teksAlamat = hasilAlamat ? formatAlamat(hasilAlamat) : null;
        setAlamat(teksAlamat);
        if (!teksAlamat) {
          setMasalahAlamat("Alamat tidak ditemukan untuk koordinat ini.");
        }
      } catch (error) {
        if (requestId.current === id) {
          setMasalahAlamat(`Gagal mendapatkan alamat: ${pesanError(error)}`);
        }
      }
    } catch (error) {
      if (requestId.current === id) {
        setMasalahLokasi(`Gagal mengambil lokasi: ${pesanError(error)}`);
      }
    } finally {
      if (requestId.current === id) setMemuat(false);
    }
  }, []);

  const bukaPengaturan = useCallback(async () => {
    setMasalahPengaturan(null);
    try {
      await Linking.openSettings();
    } catch (error) {
      setMasalahPengaturan(`Pengaturan tidak dapat dibuka: ${pesanError(error)}`);
    }
  }, []);

  const buatZona = useCallback(() => {
    if (!lokasi) return;

    setZona({
      latitude: lokasi.coords.latitude,
      longitude: lokasi.coords.longitude,
    });
    setDiDalamZona(true);
    setMasalahPemantauan(null);
  }, [lokasi]);

  const hapusZona = useCallback(() => {
    setZona(null);
    setDiDalamZona(null);
    setMasalahPemantauan(null);
  }, []);

  useEffect(() => {
    if (!zona) return;

    let masihAktif = true;
    let sebelumnyaDiDalam = true;
    let subscription: Location.LocationSubscription | null = null;

    const mulaiMemantau = async () => {
      const izin = await Location.getForegroundPermissionsAsync();
      if (izin.status !== "granted") {
        if (masihAktif) {
          setMasalahPemantauan("Izin lokasi tidak lagi tersedia. Ambil lokasi dan buat zona kembali.");
          setZona(null);
        }
        return;
      }

      const langganan = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Balanced,
          distanceInterval: 25,
          timeInterval: 10_000,
        },
        (hasil) => {
          if (!masihAktif) return;

          setLokasi(hasil);
          const sekarangDiDalam =
            jarakMeter(
              zona,
              {
                latitude: hasil.coords.latitude,
                longitude: hasil.coords.longitude,
              },
            ) <= RADIUS_ZONA_METERS;
          setDiDalamZona(sekarangDiDalam);

          if (!sebelumnyaDiDalam && sekarangDiDalam) {
            Alert.alert(
              "Zona Rutinitas",
              "Anda masuk kembali ke Zona Rutinitas. Saatnya lanjutkan kebiasaanmu!",
            );
          }
          sebelumnyaDiDalam = sekarangDiDalam;
        },
        (error) => {
          if (!masihAktif) return;
          setMasalahPemantauan(`Pemantauan lokasi berhenti: ${pesanError(error)}`);
          setZona(null);
        },
      );

      if (!masihAktif) {
        langganan.remove();
      } else {
        subscription = langganan;
      }
    };

    void mulaiMemantau().catch((error: unknown) => {
      if (!masihAktif) return;
      setMasalahPemantauan(`Pemantauan lokasi gagal: ${pesanError(error)}`);
      setZona(null);
    });

    return () => {
      masihAktif = false;
      subscription?.remove();
    };
  }, [zona]);

  return {
    lokasi,
    pusatPeta,
    alamat,
    memuat,
    izinDitolak,
    bisaMintaLagi,
    masalahLokasi,
    masalahAlamat,
    masalahPengaturan,
    zona,
    diDalamZona,
    masalahPemantauan,
    ambilLokasi,
    bukaPengaturan,
    buatZona,
    hapusZona,
  };
}
