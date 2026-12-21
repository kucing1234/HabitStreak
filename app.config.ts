import type { ConfigContext, ExpoConfig } from "expo/config";

export default ({ config }: ConfigContext): ExpoConfig => {
  const googleMapsApiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY?.trim();
  const appEnvironment =
    process.env.APP_ENV?.trim() === "production" ? "production" : "development";
  // EAS project ID untuk Push Notification (Expo Push Token).
  // Diisi lewat env EXPO_PUBLIC_EAS_PROJECT_ID, atau otomatis setelah `eas init`
  // (yang menulisnya ke app.json -> extra.eas.projectId).
  const easProjectId = process.env.EXPO_PUBLIC_EAS_PROJECT_ID?.trim();

  return {
    ...config,
    name: config.name ?? "HabitStreak",
    slug: config.slug ?? "HabitStreak",
    ios: {
      ...config.ios,
      bundleIdentifier:
        config.ios?.bundleIdentifier ?? "com.hafidzru.habitstreak",
      buildNumber: config.ios?.buildNumber ?? "1",
      deploymentTarget: "17.0",
    },
    android: {
      ...config.android,
      package: config.android?.package ?? "com.hafidzru.HabitStreak",
      ...(googleMapsApiKey
        ? {
            config: {
              ...config.android?.config,
              googleMaps: {
                ...config.android?.config?.googleMaps,
                apiKey: googleMapsApiKey,
              },
            },
          }
        : {}),
    },
    extra: {
      ...config.extra,
      appEnvironment,
      debugMode: appEnvironment !== "production",
      mapsAndroidConfigured: Boolean(googleMapsApiKey),
      ...(easProjectId
        ? { eas: { ...(config.extra?.eas as object), projectId: easProjectId } }
        : {}),
    },
  };
};
