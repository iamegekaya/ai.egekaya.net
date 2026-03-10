import type { Config } from "tailwindcss";
import typography from "@tailwindcss/typography";

const config: Config = {
    content: [
        "./pages/**/*.{js,ts,jsx,tsx,mdx}",
        "./components/**/*.{js,ts,jsx,tsx,mdx}",
        "./app/**/*.{js,ts,jsx,tsx,mdx}",
    ],
    theme: {
        extend: {
            colors: {
                background: "var(--background)",
                foreground: "var(--foreground)",
                muted: "var(--muted)",
                "muted-foreground": "var(--muted-foreground)",
                border: "var(--border)",
            },
            fontFamily: {
                inter: [
                    "system-ui",
                    "-apple-system",
                    "BlinkMacSystemFont",
                    "\"Segoe UI\"",
                    "sans-serif",
                ],
            },
        },
    },
    plugins: [typography],
};
export default config;
