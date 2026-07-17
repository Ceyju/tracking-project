const variants = {
    primary: 'border-2 border-black bg-black text-white hover:bg-signal hover:text-black',
    secondary: 'border-2 border-black bg-white text-black hover:bg-black hover:text-white',
    danger: 'border-2 border-failure bg-failure text-white hover:border-black hover:bg-black',
    quiet: 'border-2 border-transparent bg-transparent text-black hover:border-black hover:bg-muted',
    icon: 'h-11 w-11 border-2 border-black bg-white p-0 text-black hover:bg-black hover:text-white',
};

export default function Button({
    as: Component = 'button',
    variant = 'primary',
    className = '',
    disabled = false,
    children,
    ...props
}) {
    return (
        <Component
            {...props}
            disabled={Component === 'button' ? disabled : undefined}
            aria-disabled={disabled || undefined}
            className={`inline-flex min-h-11 items-center justify-center gap-2 px-5 py-2 text-xs font-bold uppercase tracking-[0.14em] transition-colors duration-150 focus:outline-none disabled:cursor-not-allowed disabled:opacity-40 ${variants[variant] ?? variants.primary} ${className}`}
        >
            {children}
        </Component>
    );
}
