import { AlertTriangle, Check, Clock3, LoaderCircle, PackageOpen, X } from 'lucide-react';

export function SectionCode({ children, className = '' }) {
    return <p className={`swiss-label text-black ${className}`}>{children}</p>;
}

export function PageHeader({ code, title, description, action, meta }) {
    return (
        <header className="border-b-4 border-black bg-white">
            <div className="grid lg:grid-cols-12">
                <div className="swiss-grid-pattern border-b-2 border-black p-5 sm:p-7 lg:col-span-8 lg:border-b-0 lg:border-r-4">
                    <SectionCode>{code}</SectionCode>
                    <h1 className="swiss-page-title mt-6 max-w-4xl">{title}</h1>
                    {description && <p className="mt-6 max-w-2xl text-base leading-7">{description}</p>}
                </div>
                <div className="flex flex-col justify-between p-5 sm:p-7 lg:col-span-4">
                    {meta && <div className="swiss-label border-b-2 border-black pb-4">{meta}</div>}
                    {action && <div className="mt-8 lg:mt-16">{action}</div>}
                </div>
            </div>
        </header>
    );
}

export function Panel({ children, className = '', as: Component = 'section' }) {
    return <Component className={`border-2 border-black bg-white ${className}`}>{children}</Component>;
}

export function PatternSurface({ pattern = 'grid', children, className = '' }) {
    const patterns = { grid: 'swiss-grid-pattern', dots: 'swiss-dots', diagonal: 'swiss-diagonal', noise: 'swiss-noise bg-muted' };
    return <div className={`${patterns[pattern]} ${className}`}>{children}</div>;
}

const statuses = {
    draft: { label: 'Draft', tone: 'border-black bg-white text-black', icon: Clock3 },
    assigned: { label: 'Offered', tone: 'border-warning bg-amber-50 text-amber-900', icon: Clock3 },
    offered: { label: 'Offered', tone: 'border-warning bg-amber-50 text-amber-900', icon: Clock3 },
    accepted: { label: 'Accepted', tone: 'border-success bg-green-50 text-green-900', icon: Check },
    picked_up: { label: 'Picked up', tone: 'border-black bg-muted text-black', icon: PackageOpen },
    in_transit: { label: 'In transit', tone: 'border-black bg-black text-white', icon: Clock3 },
    delivered: { label: 'Delivered', tone: 'border-success bg-success text-white', icon: Check },
    needs_reassignment: { label: 'Reassign', tone: 'border-warning bg-amber-50 text-amber-900', icon: AlertTriangle },
    failed: { label: 'Failed', tone: 'border-failure bg-failure text-white', icon: X },
    cancelled: { label: 'Cancelled', tone: 'border-black bg-muted text-black', icon: X },
};

export function StatusTag({ status, label, className = '' }) {
    const config = statuses[status] ?? { label: label ?? status, tone: 'border-black bg-white text-black', icon: Clock3 };
    const Icon = config.icon;
    return (
        <span className={`inline-flex min-h-8 items-center gap-2 border-2 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${config.tone} ${className}`}>
            <Icon className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
            {label ?? config.label}
        </span>
    );
}

export function MetricBlock({ label, value, detail, tone = 'default' }) {
    return (
        <div className={`border-2 border-black p-5 ${tone === 'signal' ? 'bg-signal text-black' : tone === 'dark' ? 'bg-black text-white' : 'bg-white text-black'}`}>
            <p className="swiss-label">{label}</p>
            <p className="mt-7 text-5xl font-black leading-none tracking-[-0.06em] tabular-nums">{value}</p>
            {detail && <p className="mt-3 text-xs font-medium uppercase tracking-wider">{detail}</p>}
        </div>
    );
}

export function EmptyState({ icon: Icon = PackageOpen, title, description, action }) {
    return (
        <div className="swiss-dots flex min-h-64 flex-col items-start justify-end border-2 border-black p-6">
            <Icon className="h-10 w-10" strokeWidth={2} aria-hidden="true" />
            <h3 className="mt-8 text-2xl font-black uppercase tracking-tight">{title}</h3>
            <p className="mt-2 max-w-md text-sm leading-6">{description}</p>
            {action && <div className="mt-5">{action}</div>}
        </div>
    );
}

export function LoadingBlock({ label = 'Loading operations' }) {
    return <div className="flex min-h-44 items-center justify-center border-2 border-black bg-muted"><LoaderCircle className="mr-3 h-5 w-5 animate-spin" aria-hidden="true" /><span className="swiss-label">{label}</span></div>;
}
