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
                sans: ['Inter', ...defaultTheme.fontFamily.sans],
            },
            colors: {
                canvas: '#FFFFFF',
                ink: '#000000',
                muted: '#F2F2F2',
                signal: '#FF3000',
                success: '#15803D',
                warning: '#A16207',
                failure: '#C81E1E',
                accent: {
                    DEFAULT: '#FF3000',
                    hover: '#000000',
                },
            },
            keyframes: {
                'mechanical-in': {
                    '0%': { opacity: '0', transform: 'translateY(6px)' },
                    '100%': { opacity: '1', transform: 'translateY(0)' },
                },
            },
            animation: {
                'mechanical-in': 'mechanical-in 180ms ease-out',
                'fade-in-up': 'mechanical-in 180ms ease-out',
            },
        },
    },
    plugins: [forms],
};
