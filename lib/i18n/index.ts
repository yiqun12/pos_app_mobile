import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import en from "./resources/en";

export type AppLanguage = "en" | "zh";

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
  },
  lng: "en",
  fallbackLng: "en",
  interpolation: {
    escapeValue: false,
  },
  returnNull: false,
});

export async function ensureI18nLanguage(language: AppLanguage) {
  if (language === "zh" && !i18n.hasResourceBundle("zh", "translation")) {
    const { default: zh } = await import("./resources/zh");
    i18n.addResourceBundle("zh", "translation", zh, true, true);
  }
}

export default i18n;
