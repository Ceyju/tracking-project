import ApplicationLogo from '@/Components/ApplicationLogo';
import { Link } from '@inertiajs/react';

export default function GuestLayout({ children }) {
    return (
        <div className="swiss-grid-pattern grid min-h-screen lg:grid-cols-12">
            <aside className="flex min-h-52 flex-col justify-between border-b-4 border-black bg-signal p-6 lg:col-span-5 lg:min-h-screen lg:border-b-0 lg:border-r-4 lg:p-10">
                <Link href="/" className="flex items-center gap-4 self-start" aria-label="MK Geo home">
                    <ApplicationLogo className="h-12 w-12 text-black" />
                    <span className="text-2xl font-black uppercase tracking-[-0.05em]">MK/GEO</span>
                </Link>
                <div className="mt-16 lg:mt-0">
                    <p className="swiss-label">Field operations / Manila</p>
                    <p className="mt-4 max-w-md text-4xl font-black uppercase leading-[0.9] tracking-[-0.05em] sm:text-6xl">Files move.<br />Records remain.</p>
                </div>
            </aside>
            <main className="flex items-center bg-white p-5 sm:p-10 lg:col-span-7 lg:p-16">
                <div className="w-full max-w-lg border-4 border-black bg-white p-6 sm:p-10">{children}</div>
            </main>
        </div>
    );
}
