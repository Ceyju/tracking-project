import defaultTheme from 'tailwindcss/defaultTheme';
import forms from '@tailwindcss/forms';

/** @type {import('tailwindcss').Config} */
export default {
    content: [
        './vendor/laravel/framework/src/Illuminate/Pagination/resources/views/*.blade.php',
        './storage/framework/views/*.php',
        './resources/views/**/*.blade.php',
        './resources/js/**/*.jsx',
    ],
    theme: {
        extend: {
            fontFamily: {
                sans: ['IBM Plex Sans', ...defaultTheme.fontFamily.sans],
                display: ['Barlow Condensed', ...defaultTheme.fontFamily.sans],
                mono: ['IBM Plex Mono', ...defaultTheme.fontFamily.mono],
            },
            colors: {
                white: '#F2E6CC',
                black: '#17211F',
                canvas: '#071918',
                ink: '#17211F',
                paper: '#F2E6CC',
                'paper-bright': '#FAF1DC',
                console: '#071918',
                'console-raised': '#0D2A29',
                'console-line': '#567A73',
                muted: '#D4C7AA',
                signal: '#22B8CB',
                amber: '#D4942F',
                success: '#2F7D61',
                warning: '#A86318',
                failure: '#B94A43',
                accent: {
                    DEFAULT: '#22B8CB',
                    hover: '#D4942F',
                },
            },
            keyframes: {
                'mechanical-in': {
                    '0%': { opacity: '0', transform: 'translateY(8px)' },
                    '100%': { opacity: '1', transform: 'translateY(0)' },
                },
                'signal-pulse': {
                    '0%, 100%': { opacity: '0.45' },
                    '50%': { opacity: '1' },
                },
            },
            animation: {
                'mechanical-in': 'mechanical-in 220ms ease-out',
                'fade-in-up': 'mechanical-in 220ms ease-out',
                'signal-pulse': 'signal-pulse 1.8s ease-in-out infinite',
            },
        },
    },
    plugins: [forms],
};
