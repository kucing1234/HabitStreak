// WEEK 11 / TASK 01 (backend) — kirim & simpan Expo Push Token ke server,
// dihubungkan dengan akun pengguna (lewat Bearer token yang dipasang apiFetch).
import { apiFetch } from "../api/client";

export type RegisterTokenResponse = { ok: boolean; tokens?: number };

/** Simpan push token perangkat di backend, terkait akun pengguna. */
export async function simpanPushToken(
  token: string,
  platform: string,
): Promise<RegisterTokenResponse> {
  return apiFetch<RegisterTokenResponse>("/notifications/register", {
    method: "POST",
    body: { token, platform },
  });
}

export type SendResponse = {
  sent: number;
  failed: number;
  tickets?: unknown;
};

/** Minta server mengirim notifikasi (title/body/data) ke token pengguna ini. */
export async function kirimNotifikasi(
  title: string,
  body: string,
  data: Record<string, unknown> = {},
): Promise<SendResponse> {
  return apiFetch<SendResponse>("/notifications/send", {
    method: "POST",
    body: { title, body, data },
  });
}
