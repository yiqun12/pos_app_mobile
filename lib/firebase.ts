import AsyncStorage from "@react-native-async-storage/async-storage";
import { initializeApp } from "firebase/app";
import { getAuth, initializeAuth, type Auth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getFunctions } from "firebase/functions";
import { Platform } from "react-native";

const firebaseConfig = {
  apiKey: "AIzaSyCw8WmZfhBIuYJVw34gTE6LlEfOE0e1Dqo",
  authDomain: "eatify-22231.firebaseapp.com",
  databaseURL: "https://eatify-22231-default-rtdb.firebaseio.com",
  projectId: "eatify-22231",
  storageBucket: "eatify-22231.appspot.com",
  messagingSenderId: "579212375301",
  appId: "1:579212375301:web:c29702497965d6e376f36c",
  measurementId: "G-Y7WG36CDV3",
};

const app = initializeApp(firebaseConfig);

function createAuth(): Auth {
  const isNativeMobile = Platform.OS === "ios" || Platform.OS === "android";
  if (!isNativeMobile) {
    return getAuth(app);
  }

  // RN-only API; keep require inside native branch so web/SSR bundles skip it.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { getReactNativePersistence } = require("firebase/auth");
  return initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
}

const auth = createAuth();
export { auth };

export const db = getFirestore(app);
export const functions = getFunctions(app);

export default app;
