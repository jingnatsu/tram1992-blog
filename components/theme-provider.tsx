"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ComponentProps } from "react";

/**
 * next-themes renders an inline <script> that sets the theme class before first paint.
 * It runs from the server HTML; on the client React 19 warns that scripts rendered by
 * components never execute. Marking it as inert JSON on the client silences that warning
 * without changing behavior (the server copy has already run).
 */
const clientScriptProps =
  typeof window === "undefined" ? undefined : ({ type: "application/json" } as const);

export function ThemeProvider(props: ComponentProps<typeof NextThemesProvider>) {
  return <NextThemesProvider scriptProps={clientScriptProps} {...props} />;
}
