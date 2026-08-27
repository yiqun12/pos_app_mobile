import { MenuProvider } from "@/context/menu";
import { Stack } from "expo-router";

export default function PickupLayout() {
  return (
    <MenuProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </MenuProvider>
  );
}
