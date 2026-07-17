import ApplicationLogo from '@/Components/ApplicationLogo';
import { Link, usePage } from '@inertiajs/react';
import { BarChart3, Bike, Building2, ClipboardList, LayoutGrid, Menu, Settings, UsersRound, X } from 'lucide-react';
import { useState } from 'react';

const navItems = [
    { code: '01', name: 'Overview', href: 'dashboard', active: 'dashboard', icon: LayoutGrid },
    { code: '02', name: 'Dispatch', href: 'records.index', active: 'records.*', icon: ClipboardList },
    { code: '03', name: 'Clients', href: 'clients.index', active: 'clients.*', icon: Building2 },
    { code: '04', name: 'Riders', href: 'riders.index', active: 'riders.*', icon: Bike },
    { code: '05', name: 'Reports', href: 'reports.index', active: 'reports.*', icon: BarChart3 },
    { code: '06', name: 'Settings', href: 'settings.index', active: 'settings.*', icon: Settings },
];

function SwissNav({ onNavigate }) {
    return (
        <nav className="flex-1 border-t-4 border-black">
            {navItems.map((item) => {
                const Icon = item.icon;
                const exists = typeof route === 'function' && route().has(item.href);
                const active = exists && route().current(item.active);
                return exists ? (
                    <Link key={item.name} href={route(item.href)} onClick={onNavigate} className={`group grid min-h-14 grid-cols-[42px_1fr_40px] items-center border-b-2 border-black text-xs font-bold uppercase tracking-[0.12em] transition-colors duration-150 ${active ? 'bg-black text-white' : 'bg-white text-black hover:bg-signal'}`}>
                        <span className={`flex h-full items-center justify-center border-r-2 ${active ? 'border-white' : 'border-black'}`}>{item.code}</span>
                        <span className="px-3">{item.name}</span>
                        <Icon className="h-4 w-4 transition-transform duration-150 group-hover:rotate-90" strokeWidth={2} aria-hidden="true" />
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
        <div className="min-h-screen bg-white text-black lg:grid lg:grid-cols-[264px_1fr]">
            {sidebarOpen && <button type="button" aria-label="Close navigation" className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={() => setSidebarOpen(false)} />}
            <aside className={`fixed inset-y-0 left-0 z-40 flex w-[264px] flex-col border-r-4 border-black bg-white transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
                <div className="flex h-20 items-center justify-between p-4">
                    <Link href="/" className="flex items-center gap-3" aria-label="MK Geo home">
                        <ApplicationLogo className="h-10 w-10 text-black" />
                        <span className="text-xl font-black uppercase tracking-[-0.05em]">MK/GEO</span>
                    </Link>
                    <button type="button" onClick={() => setSidebarOpen(false)} className="flex h-11 w-11 items-center justify-center border-2 border-black lg:hidden" aria-label="Close navigation"><X className="h-5 w-5" /></button>
                </div>
                <SwissNav onNavigate={() => setSidebarOpen(false)} />
                <div className="border-t-4 border-black p-4">
                    <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center border-2 border-black bg-signal text-sm font-black">{user.name.charAt(0).toUpperCase()}</div>
                        <div className="min-w-0"><p className="truncate text-sm font-bold">{user.name}</p><p className="truncate text-xs">{user.email}</p></div>
                    </div>
                    <div className="mt-4 grid grid-cols-2 border-2 border-black text-[10px] font-bold uppercase tracking-wider">
                        <Link href={route('profile.edit')} className="flex min-h-11 items-center justify-center border-r-2 border-black hover:bg-muted"><UsersRound className="mr-2 h-4 w-4" />Profile</Link>
                        <Link as="button" method="post" href={route('logout')} className="min-h-11 hover:bg-signal">Log out</Link>
                    </div>
                </div>
            </aside>
            <div className="min-w-0">
                <header className="sticky top-0 z-20 grid min-h-20 grid-cols-[64px_1fr] border-b-4 border-black bg-white lg:grid-cols-[1fr_auto]">
                    <button onClick={() => setSidebarOpen(true)} aria-label="Open navigation" className="flex items-center justify-center border-r-2 border-black hover:bg-signal lg:hidden"><Menu className="h-5 w-5" /></button>
                    <div className="flex items-center justify-between gap-4 px-4 sm:px-6">
                        <div><p className="swiss-label">{code}</p><p className="text-lg font-black uppercase tracking-tight">{header}</p></div>
                        <p className="hidden text-xs font-bold uppercase tracking-wider sm:block">{today}</p>
                    </div>
                    {action && <div className="col-span-2 border-t-2 border-black p-3 lg:col-span-1 lg:border-l-2 lg:border-t-0">{action}</div>}
                </header>
                <main id="main-content" className="min-w-0">{children}</main>
            </div>
        </div>
    );
}
