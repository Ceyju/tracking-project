import ApplicationLogo from '@/Components/ApplicationLogo';
import { Link } from '@inertiajs/react';
import { Radio } from 'lucide-react';

export default function GuestLayout({ children }) {
    return (
        <div className="console-shell min-h-screen p-2 text-paper sm:p-4">
            <div className="console-screen grid min-h-[calc(100vh-1rem)] overflow-hidden lg:grid-cols-12">
                <aside className="map-grid-pattern flex min-h-56 flex-col justify-between border-b border-console-line p-6 lg:col-span-5 lg:min-h-full lg:border-b-0 lg:border-r lg:p-10">
                    <Link href="/" className="flex items-center gap-4 self-start" aria-label="MK Geo home"><ApplicationLogo className="h-12 w-12 text-paper" /><span><span className="block font-display text-3xl font-bold uppercase tracking-wide">MK/GEO</span><span className="font-mono text-[8px] uppercase tracking-[.22em] text-signal">Dispatch network</span></span></Link>
                    <div className="mt-16 lg:mt-0"><p className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[.2em] text-signal"><Radio className="h-4 w-4" />Field operations / Manila</p><p className="mt-4 max-w-md font-display text-5xl font-bold uppercase leading-[0.88] tracking-wide sm:text-7xl">Files move.<br />Records remain.</p><div className="mt-8 h-px max-w-xs bg-console-line" /><p className="mt-3 font-mono text-[8px] uppercase tracking-widest text-paper/55">Secure operator access / UTC+8</p></div>
                </aside>
                <main className="flex items-center bg-paper p-5 text-black sm:p-10 lg:col-span-7 lg:p-16"><div className="dossier w-full max-w-lg overflow-hidden"><div className="panel-heading"><span>Operator terminal</span><span className="font-mono text-[8px]">AUTH / 01</span></div><div className="p-6 sm:p-10">{children}</div></div></main>
            </div>
        </div>
    );
}
