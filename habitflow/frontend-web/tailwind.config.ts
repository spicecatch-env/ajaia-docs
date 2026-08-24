import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: { 400: "#2dd4bf", 500: "#14b8a6", 600: "#0d9488" },
        streak: { low:"#fb923c", mid:"#f97316", high:"#ea580c" },
        surface: { DEFAULT:"#0f1923", card:"#162032", border:"#1e3048", hover:"#1a2b40" },
        ink: { primary:"#f0f9ff", secondary:"#94a3b8", muted:"#475569" },
      },
      fontFamily: {
        display: ["'Clash Display'", "sans-serif"],
        body:    ["'Satoshi'", "sans-serif"],
      },
      animation: {
        "fade-up":      "fadeUp 0.5s ease forwards",
        "bounce-check": "bounceCheck 0.4s cubic-bezier(0.36,0.07,0.19,0.97)",
        "streak-pulse": "streakPulse 2s ease-in-out infinite",
        "float":        "float 3s ease-in-out infinite",
        "shimmer":      "shimmer 1.5s infinite",
      },
      keyframes: {
        fadeUp: { "0%":{opacity:"0",transform:"translateY(16px)"},"100%":{opacity:"1",transform:"translateY(0)"} },
        bounceCheck: { "0%,100%":{transform:"scale(1)"},"50%":{transform:"scale(1.3)"} },
        streakPulse: { "0%,100%":{filter:"drop-shadow(0 0 6px #f97316)"},"50%":{filter:"drop-shadow(0 0 16px #f97316)"} },
        float: { "0%,100%":{transform:"translateY(0px)"},"50%":{transform:"translateY(-6px)"} },
        shimmer: { "0%":{backgroundPosition:"-200% 0"},"100%":{backgroundPosition:"200% 0"} },
      },
      boxShadow: {
        "card": "0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.05)",
        "glow-teal": "0 0 32px rgba(20,184,166,0.3)",
        "glow-fire": "0 0 32px rgba(249,115,22,0.4)",
      },
    },
  },
  plugins: [],
};
export default config;
