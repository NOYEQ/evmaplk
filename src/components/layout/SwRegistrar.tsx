"use client";

import { useEffect } from "react";
import { BASE_PATH, withBasePath } from "@/lib/base-path";

export function SwRegistrar() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }

    navigator.serviceWorker
      .register(withBasePath("/sw.js"), { scope: `${BASE_PATH}/` })
      .catch(() => {
        // Ignore registration errors in restricted or private browsing modes
      });
  }, []);

  return null;
}
