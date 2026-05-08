/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          navy: "#0A1F44",
          orange: "#FF6A00",
          surface: "#F8FAFC",
          ink: "#334155",
          line: "#E2E8F0",
          success: "#16A34A",
          warning: "#F59E0B",
          error: "#DC2626",
          info: "#0284C7",
        },
      },
      fontFamily: {
        sans: ["Sora", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        glow: "0 18px 45px rgba(10, 31, 68, 0.12)",
      },
      backgroundImage: {
        "hero-grid":
          "radial-gradient(circle at top left, rgba(255,106,0,0.14), transparent 26%), radial-gradient(circle at bottom right, rgba(10,31,68,0.12), transparent 30%)",
      },
    },
  },
  plugins: [],
};
