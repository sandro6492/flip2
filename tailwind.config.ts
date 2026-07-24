import type { Config } from "tailwindcss";

/**
 * NovaFlip design system
 * Dark futuristic theme — neon blue / violet accents on deep space navy.
 */
const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Base palette
        night: {
          950: "#05060f",
          900: "#0a0d1d",
          800: "#10142b",
          700: "#171c38",
          600: "#20264a",
          500: "#2c3560",
        },
        neon: {
          blue: "#38e1ff",
          cyan: "#22d3ee",
          purple: "#a855f7",
          violet: "#8b5cf6",
          pink: "#ec4899",
          green: "#34d399",
          gold: "#fbbf24",
          red: "#f87171",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      borderRadius: {
        "4xl": "2rem",
      },
      boxShadow: {
        "glow-blue": "0 0 24px rgba(56,225,255,0.35), 0 0 64px rgba(56,225,255,0.12)",
        "glow-purple": "0 0 24px rgba(168,85,247,0.35), 0 0 64px rgba(168,85,247,0.12)",
        "glow-gold": "0 0 24px rgba(251,191,36,0.35)",
        "inner-glow": "inset 0 1px 0 0 rgba(255,255,255,0.08)",
      },
      backgroundImage: {
        "brand-gradient": "linear-gradient(135deg,#38e1ff 0%,#8b5cf6 55%,#ec4899 100%)",
        "brand-gradient-soft": "linear-gradient(135deg,rgba(56,225,255,0.16) 0%,rgba(139,92,246,0.16) 100%)",
        "card-sheen": "linear-gradient(180deg,rgba(255,255,255,0.06) 0%,rgba(255,255,255,0) 40%)",
        "grid-fade": "radial-gradient(ellipse 80% 60% at 50% 0%,rgba(56,225,255,0.12),transparent)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(16px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "pulse-glow": {
          "0%,100%": { opacity: "1" },
          "50%": { opacity: "0.55" },
        },
        marquee: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
        "spin-slow": {
          to: { transform: "rotate(360deg)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        float: {
          "0%,100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-14px)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.6s cubic-bezier(0.22,1,0.36,1) both",
        "pulse-glow": "pulse-glow 2.4s ease-in-out infinite",
        marquee: "marquee 40s linear infinite",
        "spin-slow": "spin-slow 14s linear infinite",
        shimmer: "shimmer 2.6s linear infinite",
        float: "float 6s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
