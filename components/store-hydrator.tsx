"use client";

import { useEffect } from "react";

import { useToolStore } from "@/hooks/use-tool-store";

// Restores saved chats after the first render so server and client HTML match.
export const StoreHydrator = () => {
  useEffect(() => {
    useToolStore.persist.rehydrate();
  }, []);
  return null;
};
