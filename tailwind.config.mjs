import { defineConfig } from "tailwindcss";

export default defineConfig({
    content: [
        "./src/**/*.{astro,html,js,jsx,ts,tsx,vue,svelte}",
        "./public/**/*.html",
    ],

    theme: {
        extend: {
            animation: {
                marquee: "marquee 25s linear infinite",
                "spin-slow": "spin 12s linear infinite",
            },

            keyframes: {
                marquee: {
                    "0%": { transform: "translateX(0)" },
                    "100%": { transform: "translateX(-100%)" },
                },
            },

            fontFamily: {
                gothic: ["var(--font-gothic)", "serif"],
                mono: ["var(--font-mono)", "monospace"],
                sans: ["var(--font-sans)", "sans-serif"],
            },
        },
    },

    plugins: [],
});
