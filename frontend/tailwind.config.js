/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ivory: {
          50: "#FDFCFA",
          100: "#FBF8F3",
          200: "#F4EFE6",
          300: "#EAE2D4",
          400: "#DDD3C2",
        },
        navy: {
          50: "#EDF2F7",
          100: "#D8E2EE",
          200: "#B2C5DD",
          600: "#244973",
          700: "#193759",
          800: "#122B4A",
          900: "#0F2744",
          950: "#0A1B30",
        },
        tealaccent: {
          50: "#F0FDFA",
          100: "#CCFBF1",
          200: "#99F6E4",
          400: "#2DD4BF",
          500: "#14B8A6",
          600: "#0D9488",
          700: "#0F766E",
          800: "#115E59",
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', "Inter", "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "monospace"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(15, 39, 68, 0.04), 0 6px 20px -10px rgba(15, 39, 68, 0.08)",
        cardHover: "0 4px 12px rgba(15, 39, 68, 0.06), 0 14px 30px -12px rgba(15, 39, 68, 0.14)",
        sidebar: "1px 0 0 rgba(15, 39, 68, 0.07)",
      },
    },
  },
  plugins: [],
};
