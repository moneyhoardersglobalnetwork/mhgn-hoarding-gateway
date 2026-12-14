/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,ts,jsx,tsx}", "./components/**/*.{js,ts,jsx,tsx}", "./utils/**/*.{js,ts,jsx,tsx}"],
  plugins: [require("daisyui")],
  darkTheme: "dark",
  darkMode: ["selector", "[data-theme='dark']"],
  daisyui: {
    themes: [
      {
        light: {
          primary: "#8B5CF6",
          "primary-content": "#FFFFFF",
          secondary: "#E9DDFB",
          "secondary-content": "#2B1947",
          accent: "#C026D3",
          "accent-content": "#FFFFFF",
          neutral: "#242238",
          "neutral-content": "#FFFFFF",
          "base-100": "#FFFFFF",
          "base-200": "#F3F5FB",
          "base-300": "#E7E8F2",
          "base-content": "#20263A",
          info: "#7C8FE8",
          success: "#20B981",
          warning: "#F5B942",
          error: "#E66B78",
          "--rounded-btn": "9999rem",
          ".tooltip": { "--tooltip-tail": "6px" },
          ".link": { textUnderlineOffset: "2px" },
          ".link:hover": { opacity: "80%" },
        },
      },
      {
        dark: {
          primary: "#A78BFA",
          "primary-content": "#211638",
          secondary: "#3A3155",
          "secondary-content": "#F9F7FF",
          accent: "#D946EF",
          "accent-content": "#24102F",
          neutral: "#242238",
          "neutral-content": "#F9F7FF",
          "base-100": "#202033",
          "base-200": "#191827",
          "base-300": "#302B46",
          "base-content": "#F9F7FF",
          info: "#8798F5",
          success: "#34D399",
          warning: "#FBBF62",
          error: "#FB7185",
          "--rounded-btn": "9999rem",
          ".tooltip": { "--tooltip-tail": "6px", "--tooltip-color": "oklch(var(--p))" },
          ".link": { textUnderlineOffset: "2px" },
          ".link:hover": { opacity: "80%" },
        },
      },
    ],
  },
  theme: {
    extend: {
      boxShadow: {
        center: "0 0 12px -2px rgb(0 0 0 / 0.05)",
      },
      animation: {
        "pulse-fast": "pulse 1s cubic-bezier(0.4, 0, 0.6, 1) infinite",
      },
    },
  },
};
