import Constants from "expo-constants";
import { Platform } from "react-native";

type GoogleSignInModule = typeof import("@react-native-google-signin/google-signin");

const isExpoGo = Constants.appOwnership === "expo";

function loadGoogleSignInModule(): GoogleSignInModule | null {
  if (Platform.OS === "web" || isExpoGo) {
    return null;
  }
  try {
    return require("@react-native-google-signin/google-signin") as GoogleSignInModule;
  } catch {
    return null;
  }
}

const googleNative = loadGoogleSignInModule();

export const googleNativeSignInAvailable = googleNative != null;

export function configureGoogleSignIn(options: {
  webClientId: string;
  iosClientId?: string;
}) {
  googleNative?.GoogleSignin.configure({
    webClientId: options.webClientId,
    iosClientId: options.iosClientId,
    offlineAccess: false,
  });
}

export function getGoogleSignInNative(): GoogleSignInModule {
  if (!googleNative) {
    throw new Error("GOOGLE_NATIVE_UNAVAILABLE");
  }
  return googleNative;
}
