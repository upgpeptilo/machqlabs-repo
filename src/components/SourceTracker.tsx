"use client";

import { useEffect } from "react";
import { captureOrderSource } from "@/lib/order-source";

/** Remembers where the visitor came from (Google, ChatGPT, Instagram…) so it can be saved with their order. */
export default function SourceTracker() {
  useEffect(() => {
    captureOrderSource();
  }, []);
  return null;
}
