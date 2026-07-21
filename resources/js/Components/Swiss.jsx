import { AlertTriangle, Check, Clock3, LoaderCircle, PackageOpen, X } from 'lucide-react';

export function SectionCode({ children, className = '' }) {
    return <p className={`swiss-label text-black/70 ${className}`}>{children}</p>;
}

export function PageHeader({ code, title, description, action, meta }) {
    return (
        <header className="border-b-2 border-black bg-paper">
            <div className="grid lg:grid-cols-12">
                <div className="swiss-grid-pattern border-b-2 border-black p-5 sm:p-7 lg:col-span-8 lg:border-b-0 lg:border-r-2">
                    <SectionCode>{code}</SectionCode>
                    <h1 className="swiss-page-title mt-5 max-w-4xl">{title}</h1>
                    {description && <p className="mt-5 max-w-2xl text-base leading-7 text-black/75">{description}</p>}
                </div>
                <div className="flex flex-col justify-between bg-paper-bright p-5 sm:p-7 lg:col-span-4">
                    {meta && <div className="swiss-label border-b border-black/40 pb-4">{meta}</div>}
                    {action && <div className="mt-8 lg:mt-14">{action}</div>}
                </div>
            </div>
        </header>
    );
}

export function Panel({ children, className = '', as: Component = 'section' }) {
    return <Component className={`dossier ${className}`}>{children}</Component>;
}

export function PatternSurface({ pattern = 'grid', children, className = '' }) {
    const patterns = { grid: 'swiss-grid-pattern', dots: 'swiss-dots', diagonal: 'swiss-diagonal', noise: 'swiss-noise bg-muted' };
    return <div className={`${patterns[pattern]} ${className}`}>{children}</div>;
}

const statuses = {
    draft: { label: 'Draft', tone: 'border-black bg-paper-bright text-black', icon: Clock3 },
    assigned: { label: 'Offered', tone: 'border-warning bg-amber text-black', icon: Clock3 },
    offered: { label: 'Offered', tone: 'border-warning bg-amber text-black', icon: Clock3 },
    accepted: { label: 'Accepted', tone: 'border-success bg-success text-white', icon: Check },
    picked_up: { label: 'Picked up', tone: 'border-black bg-signal text-black', icon: PackageOpen },
    in_transit: { label: 'In transit', tone: 'border-signal bg-console-raised text-paper', icon: Clock3 },
    delivered: { label: 'Delivered', tone: 'border-success bg-success text-white', icon: Check },
    needs_reassignment: { label: 'Reassign', tone: 'border-warning bg-amber text-black', icon: AlertTriangle },
    failed: { label: 'Failed', tone: 'border-failure bg-failure text-white', icon: X },
    cancelled: { label: 'Cancelled', tone: 'border-black bg-muted text-black', icon: X },
};

export function StatusTag({ status, label, className = '' }) {
    const config = statuses[status] ?? { label: label ?? status, tone: 'border-black bg-paper text-black', icon: Clock3 };
    const Icon = config.icon;
    return <span className={`inline-flex min-h-8 items-center gap-2 border-2 px-2.5 py-1 font-mono text-[9px] font-semibold uppercase tracking-[0.11em] ${config.tone} ${className}`}><Icon className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />{label ?? config.label}</span>;
}

export function MetricBlock({ label, value, detail, tone = 'default' }) {
    return (
        <div className={`telemetry-cell ${tone === 'signal' ? 'bg-amber text-black' : tone === 'dark' ? 'bg-signal text-black' : 'bg-console text-paper'}`}>
            <div className="flex items-end justify-between gap-3"><p className="font-mono text-[9px] font-semibold uppercase tracking-[.17em] opacity-70">{label}</p><p className="font-display text-4xl font-bold leading-none tabular-nums">{value}</p></div>
            {detail && <p className="mt-1 font-mono text-[8px] uppercase tracking-wider opacity-65">{detail}</p>}
        </div>
    );
}

export function EmptyState({ icon: Icon = PackageOpen, title, description, action }) {
    return <div className="swiss-dots flex min-h-56 flex-col items-start justify-end border-2 border-black p-6"><Icon className="h-9 w-9" strokeWidth={1.8} aria-hidden="true" /><h3 className="mt-7 font-display text-3xl font-bold uppercase tracking-wide">{title}</h3><p className="mt-2 max-w-md text-sm leading-6 text-black/70">{description}</p>{action && <div className="mt-5">{action}</div>}</div>;
}

export function LoadingBlock({ label = 'Loading operations' }) {
    return <div className="flex min-h-44 items-center justify-center border-2 border-black bg-muted"><LoaderCircle className="mr-3 h-5 w-5 animate-spin" aria-hidden="true" /><span className="swiss-label">{label}</span></div>;
}
