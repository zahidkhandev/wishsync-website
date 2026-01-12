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
        primary: {
          50: "#f4f9e8",
          100: "#e6f2c7",
          200: "#d3e89f",
          300: "#bfdd77",
          400: "#add358",
          500: "#76b900",
          600: "#66a300",
          700: "#548600",
          800: "#436a00",
          900: "#324f00",
        },
      },
    },
  },
  plugins: [],
};

export default config;
