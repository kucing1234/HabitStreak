import type { ConfigContext, ExpoConfig } from "expo/config";

export default ({ config }: ConfigContext): ExpoConfig => {
  const googleMapsApiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY?.trim();

  return {
    ...config,
    name: config.name ?? "HabitStreak",
    slug: config.slug ?? "HabitStreak",
    ios: {
      ...config.ios,
      deploymentTarget: "17.0",
    },
    android: {
      ...config.android,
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
      mapsAndroidConfigured: Boolean(googleMapsApiKey),
    },
  };
};
