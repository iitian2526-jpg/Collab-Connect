import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        cc: {
          bg: "#050505",
          "bg-secondary": "#0A0A0C",
          card: "#0F0F12",
          "red-deep": "#991B1B",
          red: "#DC2626",
          "red-bright": "#EF4444",
          silver: "#D4D4D8",
          text: "#FFFFFF",
          "text-muted": "#A1A1AA",
        },
      },
      boxShadow: {
        crimson: "0 0 25px rgba(220, 38, 38, 0.25), 0 12px 32px rgba(0, 0, 0, 0.85)",
        "crimson-hover":
          "0 0 32px rgba(239, 68, 68, 0.34), 0 16px 40px rgba(0, 0, 0, 0.92)",
        "silver-bevel": "inset 0 1px 0 rgba(255, 255, 255, 0.16)",
      },
      backgroundImage: {
        "crimson-spotlight":
          "radial-gradient(ellipse 65% 48% at 50% 22%, rgba(220, 38, 38, 0.25) 0%, rgba(153, 27, 27, 0.12) 40%, rgba(5, 5, 5, 0) 75%)",
        "crimson-card-glow":
          "radial-gradient(circle at 50% 0%, rgba(220, 38, 38, 0.18), transparent 65%)",
      },
    },
  },
  plugins: [],
};

export default config;
