import { Link } from '@inertiajs/react';

export default function NavLink({
    active = false,
    className = '',
    children,
    ...props
}) {
    return (
        <Link
            {...props}
            className={
                'flex min-h-11 items-center gap-3 border-2 border-transparent px-3 py-2.5 text-xs font-bold uppercase tracking-wider transition-colors ' +
                (active
                    ? 'border-black bg-black text-white'
                    : 'text-black hover:border-black hover:bg-signal') +
                className
            }
        >
            {children}
        </Link>
    );
}
