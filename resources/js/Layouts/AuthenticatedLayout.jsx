import ApplicationLogo from '@/Components/ApplicationLogo';
import { Link, usePage } from '@inertiajs/react';
import { BarChart3, Bike, Building2, ClipboardList, LayoutGrid, Menu, Radio, Settings, UsersRound, X } from 'lucide-react';
import { useState } from 'react';

const navItems = [
    { code: '01', name: 'Overview', href: 'dashboard', active: 'dashboard', icon: LayoutGrid },
    { code: '02', name: 'Dispatch', href: 'records.index', active: 'records.*', icon: ClipboardList },
    { code: '03', name: 'Clients', href: 'clients.index', active: 'clients.*', icon: Building2 },
    { code: '04', name: 'Riders', href: 'riders.index', active: 'riders.*', icon: Bike },
    { code: '05', name: 'Reports', href: 'reports.index', active: 'reports.*', icon: BarChart3 },
    { code: '06', name: 'Settings', href: 'settings.index', active: 'settings.*', icon: Settings },
];

function ConsoleNav({ onNavigate }) {
    return (
        <nav className="flex-1 border-t border-console-line" aria-label="Primary navigation">
            {navItems.map((item) => {
                const Icon = item.icon;
                const exists = typeof route === 'function' && route().has(item.href);
                const active = exists && route().current(item.active);
                return exists ? (
                    <Link key={item.name} href={route(item.href)} onClick={onNavigate} aria-current={active ? 'page' : undefined} className={`group grid min-h-14 grid-cols-[40px_1fr_36px] items-center border-b border-console-line font-mono text-[10px] font-semibold uppercase tracking-[0.13em] transition duration-200 ${active ? 'bg-signal text-console' : 'text-paper hover:bg-paper/10 hover:text-white'}`}>
                        <span className={`flex h-full items-center justify-center border-r ${active ? 'border-console' : 'border-console-line'}`}>{item.code}</span>
                        <span className="px-3">{item.name}</span>
                        <Icon className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" strokeWidth={1.8} aria-hidden="true" />
                    </Link>
                ) : null;
            })}
        </nav>
    );
}

export default function AuthenticatedLayout({ header, code = 'OPS/00', action, children }) {
    const user = usePage().props.auth.user;
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const today = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Manila' }).format(new Date());

    return (
        <div className="console-shell min-h-screen text-paper lg:grid lg:grid-cols-[236px_1fr]">
            <a href="#main-content" className="sr-only z-[10000] bg-amber px-4 py-3 text-black focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to main content</a>
            {sidebarOpen && <button type="button" aria-label="Close navigation" className="fixed inset-0 z-30 bg-console/80 lg:hidden" onClick={() => setSidebarOpen(false)} />}
            <aside className={`fixed inset-y-0 left-0 z-40 flex w-[236px] flex-col border-r border-console-line bg-console transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
                <div className="flex h-20 items-center justify-between border-b border-console-line px-4">
                    <Link href="/" className="flex items-center gap-3" aria-label="MK Geo home">
                        <ApplicationLogo className="h-10 w-10 text-paper" />
                        <span><span className="block font-display text-2xl font-bold uppercase leading-none tracking-wide">MK/GEO</span><span className="mt-1 block font-mono text-[8px] uppercase tracking-[.24em] text-signal">Dispatch network</span></span>
                    </Link>
                    <button type="button" onClick={() => setSidebarOpen(false)} className="flex h-11 w-11 items-center justify-center border border-console-line text-paper lg:hidden" aria-label="Close navigation"><X className="h-5 w-5" /></button>
                </div>
                <ConsoleNav onNavigate={() => setSidebarOpen(false)} />
                <div className="border-t border-console-line p-4">
                    <div className="flex items-center gap-3">
                        <div className="grid h-11 w-11 place-items-center border border-signal bg-signal/10 font-display text-xl font-bold text-signal">{user.name.charAt(0).toUpperCase()}</div>
                        <div className="min-w-0"><p className="truncate text-sm font-semibold text-paper">{user.name}</p><p className="truncate font-mono text-[9px] uppercase tracking-wider text-paper/55">Control operator</p></div>
                    </div>
                    <div className="mt-4 grid grid-cols-2 border border-console-line font-mono text-[9px] font-semibold uppercase tracking-wider">
                        <Link href={route('profile.edit')} className="flex min-h-11 items-center justify-center border-r border-console-line hover:bg-paper/10"><UsersRound className="mr-2 h-3.5 w-3.5" />Profile</Link>
                        <Link as="button" method="post" href={route('logout')} className="min-h-11 hover:bg-failure">Log out</Link>
                    </div>
                </div>
            </aside>
            <div className="min-w-0 p-2 sm:p-3 lg:p-4">
                <div className="console-screen min-h-[calc(100vh-1rem)] overflow-hidden bg-paper text-ink sm:min-h-[calc(100vh-1.5rem)] lg:min-h-[calc(100vh-2rem)]">
                    <header className="sticky top-0 z-20 grid min-h-16 grid-cols-[56px_1fr] border-b border-console-line bg-console text-paper lg:grid-cols-[1fr_auto]">
                        <button onClick={() => setSidebarOpen(true)} aria-label="Open navigation" className="flex items-center justify-center border-r border-console-line hover:bg-signal hover:text-console lg:hidden"><Menu className="h-5 w-5" /></button>
                        <div className="flex items-center justify-between gap-4 px-4 sm:px-5">
                            <div className="flex items-center gap-3"><Radio className="h-4 w-4 text-signal" aria-hidden="true" /><div><p className="font-mono text-[9px] font-semibold uppercase tracking-[.2em] text-signal">{code} / online</p><p className="font-display text-xl font-semibold uppercase tracking-wide">{header}</p></div></div>
                            <div className="hidden items-center gap-5 font-mono text-[9px] uppercase tracking-[.15em] text-paper/60 sm:flex"><span>{today}</span><span>Manila / UTC+8</span><span className="flex items-center gap-2 text-signal"><i className="h-2 w-2 animate-signal-pulse bg-signal" />Live</span></div>
                        </div>
                        {action && <div className="col-span-2 border-t border-console-line p-2 lg:col-span-1 lg:border-l lg:border-t-0">{action}</div>}
                    </header>
                    <main id="main-content" tabIndex="-1" className="min-w-0">{children}</main>
                </div>
            </div>
        </div>
    );
}
