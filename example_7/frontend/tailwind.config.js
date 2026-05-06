/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
      padding: "1.5rem",
      screens: {
        "2xl": "1200px",
      },
    },
    fontFamily: {
      sans: [
        "Inter",
        "-apple-system",
        "BlinkMacSystemFont",
        '"Segoe UI"',
        "Roboto",
        "sans-serif",
      ],
      serif: [
        "Fraunces",
        '"Tiempos Headline"',
        "Garamond",
        '"Times New Roman"',
        "serif",
      ],
      mono: [
        '"JetBrains Mono"',
        "ui-monospace",
        "SFMono-Regular",
        "monospace",
      ],
    },
    fontSize: {
      "display-xl": [
        "64px",
        { lineHeight: "1.05", letterSpacing: "-1.5px", fontWeight: "400" },
      ],
      "display-lg": [
        "48px",
        { lineHeight: "1.1", letterSpacing: "-1px", fontWeight: "400" },
      ],
      "display-md": [
        "36px",
        { lineHeight: "1.15", letterSpacing: "-0.5px", fontWeight: "400" },
      ],
      "display-sm": [
        "28px",
        { lineHeight: "1.2", letterSpacing: "-0.3px", fontWeight: "400" },
      ],
      "title-lg": [
        "22px",
        { lineHeight: "1.3", letterSpacing: "0", fontWeight: "500" },
      ],
      "title-md": [
        "18px",
        { lineHeight: "1.4", letterSpacing: "0", fontWeight: "500" },
      ],
      "title-sm": [
        "16px",
        { lineHeight: "1.4", letterSpacing: "0", fontWeight: "500" },
      ],
      "body-md": [
        "16px",
        { lineHeight: "1.55", letterSpacing: "0", fontWeight: "400" },
      ],
      "body-sm": [
        "14px",
        { lineHeight: "1.55", letterSpacing: "0", fontWeight: "400" },
      ],
      caption: [
        "13px",
        { lineHeight: "1.4", letterSpacing: "0", fontWeight: "500" },
      ],
      "caption-uppercase": [
        "12px",
        { lineHeight: "1.4", letterSpacing: "1.5px", fontWeight: "500" },
      ],
      code: [
        "14px",
        { lineHeight: "1.6", letterSpacing: "0", fontWeight: "400" },
      ],
      button: [
        "14px",
        { lineHeight: "1", letterSpacing: "0", fontWeight: "500" },
      ],
      "nav-link": [
        "14px",
        { lineHeight: "1.4", letterSpacing: "0", fontWeight: "500" },
      ],
    },
    borderRadius: {
      DEFAULT: "8px",
      none: "0",
      xs: "4px",
      sm: "6px",
      md: "8px",
      lg: "12px",
      xl: "16px",
      pill: "9999px",
      full: "9999px",
    },
    extend: {
      colors: {
        canvas: "#faf9f5",
        "surface-soft": "#f5f0e8",
        "surface-card": "#efe9de",
        "surface-cream-strong": "#e8e0d2",
        "surface-dark": "#181715",
        "surface-dark-elevated": "#252320",
        "surface-dark-soft": "#1f1e1b",
        primary: {
          DEFAULT: "#cc785c",
          active: "#a9583e",
          disabled: "#e6dfd8",
          foreground: "#ffffff",
        },
        ink: "#141413",
        "body-strong": "#252523",
        body: "#3d3d3a",
        muted: {
          DEFAULT: "#6c6a64",
          soft: "#8e8b82",
        },
        hairline: {
          DEFAULT: "#e6dfd8",
          soft: "#ebe6df",
        },
        "on-primary": "#ffffff",
        "on-dark": "#faf9f5",
        "on-dark-soft": "#a09d96",
        accent: {
          teal: "#5db8a6",
          amber: "#e8a55a",
        },
        semantic: {
          success: "#5db872",
          warning: "#d4a017",
          error: "#c64545",
        },
        border: "#e6dfd8",
        ring: "#cc785c",
        background: "#faf9f5",
        foreground: "#141413",
      },
      spacing: {
        xxs: "4px",
        xs: "8px",
        sm: "12px",
        md: "16px",
        lg: "24px",
        xl: "32px",
        xxl: "48px",
        section: "96px",
      },
      maxWidth: {
        content: "1200px",
      },
    },
  },
  plugins: [],
}
