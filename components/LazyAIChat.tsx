import React, { useEffect, useState } from "react";
import { InteractionManager } from "react-native";

export default function LazyAIChat() {
  const [ChatComponent, setChatComponent] = useState<React.ComponentType | null>(null);

  useEffect(() => {
    const task = InteractionManager.runAfterInteractions(() => {
      void import("./AIChat").then((module) => {
        setChatComponent(() => module.default);
      });
    });
    return () => task.cancel();
  }, []);

  if (!ChatComponent) {
    return null;
  }

  return <ChatComponent />;
}
