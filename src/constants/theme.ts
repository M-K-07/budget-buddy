/**
 * Design tokens and theme classes for light & dark modes.
 */

export const THEME = {
  dark: {
    bgMain: "bg-[#0C0D10]",
    bgCard: "bg-[#14151B]",
    borderCard: "border-zinc-800/80",
    textPrimary: "text-zinc-100",
    textMuted: "text-zinc-400",
    iconMuted: "#A1A1AA",
    itemIconBg: "bg-zinc-800/80",
    itemIconColor: "#E4E4E7",
  },
  light: {
    bgMain: "bg-[#FBFBFA]",
    bgCard: "bg-white",
    borderCard: "border-zinc-200/60",
    textPrimary: "text-zinc-900",
    textMuted: "text-zinc-500",
    iconMuted: "#71717A",
    itemIconBg: "bg-zinc-100",
    itemIconColor: "#3F3F46",
  },
  accent: "#5B4CF0", // Brand indigo accent
} as const;

export type ThemeTokens = {
  bgMain: string;
  bgCard: string;
  borderCard: string;
  textPrimary: string;
  textMuted: string;
  iconMuted: string;
  itemIconBg: string;
  itemIconColor: string;
};
