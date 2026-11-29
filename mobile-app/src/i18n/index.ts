import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import * as Localization from "expo-localization";
import AsyncStorage from "@react-native-async-storage/async-storage";

import en from "./translations/en.json";
import gu from "./translations/gu.json";

const resources = {
  en: { translation: en },
  gu: { translation: gu },
};

const SUPPORTED = ["en", "gu"] as const;
type Lang = (typeof SUPPORTED)[number];
const STORAGE_KEY = "app_language";

const isSupported = (lng?: string | null): lng is Lang =>
  !!lng && (SUPPORTED as readonly string[]).includes(lng);

// Device language — only used the very first time, before the user picks one.
const getDeviceLanguage = (): Lang => {
  const languageCode = Localization.getLocales()[0]?.languageCode;
  return languageCode === "gu" ? "gu" : "en";
};

i18n.use(initReactI18next).init({
  resources,
  lng: getDeviceLanguage(),
  fallbackLng: "en",
  interpolation: {
    escapeValue: false, // react already safes from xss
  },
  react: {
    useSuspense: false,
  },
});

/**
 * Resolves once the language saved on the last run (if any) is applied.
 * The root layout waits on this so the first screen already renders in the
 * user's chosen language — no flash of the device language.
 */
export const languageReady: Promise<void> = (async () => {
  try {
    const saved = await AsyncStorage.getItem(STORAGE_KEY);
    if (isSupported(saved) && saved !== i18n.language) {
      await i18n.changeLanguage(saved);
    }
  } catch (error) {
    console.warn("[i18n] Could not read saved language:", error);
  } finally {
    // Persist every later change, from any screen, so the next launch
    // opens in whatever language was active when the app was closed.
    i18n.on("languageChanged", (lng) => {
      if (isSupported(lng)) {
        AsyncStorage.setItem(STORAGE_KEY, lng).catch((error) =>
          console.warn("[i18n] Could not save language:", error),
        );
      }
    });
  }
})();

export default i18n;
