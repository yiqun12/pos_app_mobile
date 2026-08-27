import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Appearance } from "react-native";

export type AppColorScheme = "light" | "dark";

type ThemeContextValue = {
  colorScheme: AppColorScheme;
  setColorScheme: (scheme: AppColorScheme) => void;
  isReady: boolean;
};

const STORAGE_KEY = "app_color_scheme";

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function resolveScheme(value: string | null | undefined): AppColorScheme {
  return value === "dark" ? "dark" : "light";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [colorScheme, setColorSchemeState] = useState<AppColorScheme>(() =>
    resolveScheme(Appearance.getColorScheme())
  );
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let mounted = true;

    const loadTheme = async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (!mounted) return;

        if (stored === "light" || stored === "dark") {
          setColorSchemeState(stored);
          Appearance.setColorScheme(stored);
        }
      } catch (error) {
        console.warn("Failed to load app theme:", error);
      } finally {
        if (mounted) {
          setIsReady(true);
        }
      }
    };

    void loadTheme();

    return () => {
      mounted = false;
    };
  }, []);

  const setColorScheme = (next: AppColorScheme) => {
    setColorSchemeState(next);
    Appearance.setColorScheme(next);
    void AsyncStorage.setItem(STORAGE_KEY, next).catch((error) => {
      console.warn("Failed to save app theme:", error);
    });
  };

  const value = useMemo(
    () => ({
      colorScheme,
      setColorScheme,
      isReady,
    }),
    [colorScheme, isReady]
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }

  return context;
}
