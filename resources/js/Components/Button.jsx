const variants = {
    primary: 'border-2 border-black bg-amber text-black hover:bg-signal hover:text-black',
    secondary: 'border-2 border-black bg-paper text-black hover:bg-console-raised hover:text-paper',
    success: 'border-2 border-success bg-success text-white hover:border-black hover:bg-black',
    signal: 'border-2 border-black bg-signal text-black hover:bg-console-raised hover:text-paper',
    warning: 'border-2 border-warning bg-amber text-black hover:border-black hover:bg-black hover:text-white',
    danger: 'border-2 border-failure bg-failure text-white hover:border-black hover:bg-black',
    quiet: 'border-2 border-transparent bg-transparent text-current hover:border-signal hover:bg-signal/10',
    icon: 'border-2 border-black bg-paper text-black hover:bg-signal hover:text-black',
};

export default function Button({
    as: Component = 'button',
    variant = 'primary',
    className = '',
    disabled = false,
    children,
    ...props
}) {
    const spacing = variant === 'icon' ? 'h-11 w-11 shrink-0 p-0' : 'px-5 py-2';

    return (
        <Component
            {...props}
            disabled={Component === 'button' ? disabled : undefined}
            aria-disabled={disabled || undefined}
            className={`inline-flex min-h-11 items-center justify-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] transition duration-200 focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal active:translate-y-px disabled:cursor-not-allowed disabled:opacity-40 ${spacing} ${variants[variant] ?? variants.primary} ${className}`}
        >
            {children}
        </Component>
    );
}
