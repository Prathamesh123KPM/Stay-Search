import React from "react";
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const DEFAULT_RESORT_IMAGE =
  "https://images.unsplash.com/photo-1566073771259-6a8506099945?q=65&w=640&auto=format&fit=crop";

/**
 * Rewrites external image URLs (including oversized PNGs on i.ibb.co and blog hosts)
 * through fast resizing/WebP compression endpoints while keeping local and data URLs intact.
 */
export function optimizeImageUrl(
  url?: string,
  maxWidth = 600,
  quality = 70
): string {
  if (!url) return DEFAULT_RESORT_IMAGE;

  const trimmed = url.trim();
  if (
    !trimmed ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("blob:") ||
    trimmed.startsWith("/") ||
    trimmed.includes("wsrv.nl/")
  ) {
    return trimmed || DEFAULT_RESORT_IMAGE;
  }

  const normalized = trimmed.includes("photo-1540541338272-34b95baf892a")
    ? trimmed.replace(
        "photo-1540541338272-34b95baf892a",
        "photo-1566073771259-6a8506099945"
      )
    : trimmed;

  try {
    const parsed = new URL(normalized);

    if (parsed.hostname.includes("images.unsplash.com")) {
      const existingW = Number(parsed.searchParams.get("w") || "0");
      const targetW = existingW > 0 ? Math.min(existingW, maxWidth) : maxWidth;
      parsed.searchParams.set("w", String(targetW));
      parsed.searchParams.set("q", String(quality));
      parsed.searchParams.set("auto", "format");
      parsed.searchParams.set("fit", "crop");
      return parsed.toString();
    }

    if (parsed.hostname.includes("scene7.com")) {
      parsed.searchParams.set("wid", String(maxWidth));
      parsed.searchParams.set("qlt", String(quality));
      parsed.searchParams.set("fmt", "webp");
      return parsed.toString();
    }

    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      if (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") {
        return normalized;
      }
      return `https://wsrv.nl/?url=${encodeURIComponent(normalized)}&w=${maxWidth}&q=${quality}&output=webp&we`;
    }

    return normalized;
  } catch {
    return normalized;
  }
}

/**
 * Formats a numeric rating cleanly to 1 decimal place (e.g. 4.90 -> "4.9").
 * Returns null if no valid real rating is present.
 */
export function formatRating(rating?: number | string | null): string | null {
  if (rating === undefined || rating === null || rating === "") return null;
  const num = Number(rating);
  if (isNaN(num) || num <= 0) return null;
  return num.toFixed(1);
}

/**
 * Falls back from the compression proxy to the direct original URL first,
 * then swaps to a reliable fallback image only if the original fails.
 */
export function handleImageError(e: React.SyntheticEvent<HTMLImageElement>) {
  const img = e.currentTarget;

  if (
    img.src.includes("wsrv.nl/?url=") &&
    img.dataset.proxyFallbackApplied !== "true"
  ) {
    try {
      const original = new URL(img.src).searchParams.get("url");
      if (original) {
        img.dataset.proxyFallbackApplied = "true";
        img.src = original;
        return;
      }
    } catch {
      // Fall through to default resort image fallback
    }
  }

  if (img.dataset.fallbackApplied === "true") return;
  img.dataset.fallbackApplied = "true";
  img.src = DEFAULT_RESORT_IMAGE;
}
