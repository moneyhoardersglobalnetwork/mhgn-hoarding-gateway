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
          primary: "#6D28D9",
          "primary-content": "#FFFFFF",
          secondary: "#EDE9FE",
          "secondary-content": "#312E81",
          accent: "#A21CAF",
          "accent-content": "#FFFFFF",
          neutral: "#27233B",
          "neutral-content": "#FFFFFF",
          "base-100": "#FFFFFF",
          "base-200": "#F5F4FA",
          "base-300": "#E7E3F0",
          "base-content": "#191629",
          info: "#1D4ED8",
          success: "#047857",
          warning: "#92400E",
          error: "#B91C1C",
          "--rounded-btn": "9999rem",
          ".tooltip": { "--tooltip-tail": "6px" },
          ".link": { textUnderlineOffset: "2px" },
          ".link:hover": { opacity: "85%" },
        },
      },
      {
        dark: {
          primary: "#C4B5FD",
          "primary-content": "#211638",
          secondary: "#433568",
          "secondary-content": "#F9F7FF",
          accent: "#F0ABFC",
          "accent-content": "#2A1234",
          neutral: "#29263D",
          "neutral-content": "#FBFAFF",
          "base-100": "#1D1A2B",
          "base-200": "#11101B",
          "base-300": "#302B43",
          "base-content": "#F7F5FF",
          info: "#93C5FD",
          success: "#6EE7B7",
          warning: "#FCD34D",
          error: "#FDA4AF",
          "--rounded-btn": "9999rem",
          ".tooltip": { "--tooltip-tail": "6px", "--tooltip-color": "oklch(var(--p))" },
          ".link": { textUnderlineOffset: "2px" },
          ".link:hover": { opacity: "85%" },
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
