export interface BranchTheme {
  id: string;
  accent: string; // Hex color for SVG strokes & dots
  bgSoft: string; // Soft fill for nodes/badges
  border: string; // Subtle node border
  text: string; // Accent text color
  ring: string; // Focus ring color
}

export const BRANCH_THEMES: BranchTheme[] = [
  {
    id: "indigo",
    accent: "#4f46e5",
    bgSoft: "#eef2ff",
    border: "#c7d2fe",
    text: "#3730a3",
    ring: "rgba(79, 70, 229, 0.25)",
  },
  {
    id: "emerald",
    accent: "#059669",
    bgSoft: "#ecfdf5",
    border: "#a7f3d0",
    text: "#065f46",
    ring: "rgba(5, 150, 105, 0.25)",
  },
  {
    id: "amber",
    accent: "#d97706",
    bgSoft: "#fffbeb",
    border: "#fde68a",
    text: "#92400e",
    ring: "rgba(217, 119, 6, 0.25)",
  },
  {
    id: "rose",
    accent: "#e11d48",
    bgSoft: "#fff1f2",
    border: "#fecdd3",
    text: "#9f1239",
    ring: "rgba(225, 29, 72, 0.25)",
  },
  {
    id: "cyan",
    accent: "#0891b2",
    bgSoft: "#ecfeff",
    border: "#a5f3fc",
    text: "#155e75",
    ring: "rgba(8, 145, 178, 0.25)",
  },
  {
    id: "violet",
    accent: "#7c3aed",
    bgSoft: "#f5f3ff",
    border: "#ddd6fe",
    text: "#5b21b6",
    ring: "rgba(124, 58, 237, 0.25)",
  },
  {
    id: "orange",
    accent: "#ea580c",
    bgSoft: "#fff7ed",
    border: "#fed7aa",
    text: "#9a3412",
    ring: "rgba(234, 88, 12, 0.25)",
  },
  {
    id: "teal",
    accent: "#0d9488",
    bgSoft: "#f0fdfa",
    border: "#99f6e4",
    text: "#115e59",
    ring: "rgba(13, 148, 136, 0.25)",
  },
];

export const ROOT_THEME: BranchTheme = {
  id: "root",
  accent: "#0f172a",
  bgSoft: "#0f172a",
  border: "#0f172a",
  text: "#ffffff",
  ring: "rgba(15, 23, 42, 0.25)",
};

export function getBranchTheme(index: number): BranchTheme {
  return BRANCH_THEMES[Math.abs(index) % BRANCH_THEMES.length];
}
