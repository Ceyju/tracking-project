const variants = {
    primary: 'border-2 border-black bg-amber text-black hover:bg-signal hover:text-black',
    secondary: 'border-2 border-black bg-paper text-black hover:bg-console-raised hover:text-paper',
    danger: 'border-2 border-failure bg-failure text-white hover:border-black hover:bg-black',
    quiet: 'border-2 border-transparent bg-transparent text-current hover:border-signal hover:bg-signal/10',
    icon: 'h-11 w-11 border-2 border-black bg-paper p-0 text-black hover:bg-signal hover:text-black',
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
            className={`inline-flex min-h-11 items-center justify-center gap-2 px-5 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] transition duration-200 focus:outline-none active:translate-y-px disabled:cursor-not-allowed disabled:opacity-40 ${variants[variant] ?? variants.primary} ${className}`}
        >
            {children}
        </Component>
    );
}
