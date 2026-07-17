import Button from '@/Components/Button';
import OperationsMap from '@/Components/OperationsMap';
import { EmptyState, MetricBlock, PageHeader, Panel, SectionCode, StatusTag } from '@/Components/Swiss';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link } from '@inertiajs/react';
import { ArrowUpRight, LocateFixed } from 'lucide-react';
import { useMemo, useState } from 'react';

export default function Dashboard({ metrics, deliveries = [], settings }) {
    const [selectedId, setSelectedId] = useState(deliveries[0]?.id ?? null);
    const selected = deliveries.find((record) => record.id === selectedId);
    const markers = useMemo(() => deliveries.map((record) => ({ id: record.id, latitude: record.latitude ?? record.destination_latitude, longitude: record.longitude ?? record.destination_longitude, status: record.status, label: record.tracking_number, detail: `${record.client_name} / ${record.assigned_rider || 'Unassigned'}` })), [deliveries]);

    return (
        <AuthenticatedLayout header="Live operations" code="OPS/01" action={<Button as={Link} href={route('records.index')} className="w-full">New dispatch <ArrowUpRight className="h-4 w-4" /></Button>}>
            <Head title="Live operations" />
            <PageHeader code="OPS/01 — CONTROL BOARD" title="Live operations" description="Dispatch physical files, monitor rider custody, and resolve delivery exceptions from one operational view." meta="System / Online" />
            <div className="grid grid-cols-2 border-b-4 border-black lg:grid-cols-4">
                <MetricBlock label="Attention" value={metrics.attention} detail="Requires action" tone={metrics.attention ? 'signal' : 'default'} />
                <MetricBlock label="Offered" value={metrics.offered} detail="Awaiting rider" />
                <MetricBlock label="Active" value={metrics.active} detail="In custody" tone="dark" />
                <MetricBlock label="Completed" value={metrics.completed} detail="Today" />
            </div>
            <div className="grid border-b-4 border-black xl:grid-cols-12">
                <section className="border-b-4 border-black p-4 sm:p-6 xl:col-span-8 xl:border-b-0 xl:border-r-4">
                    <div className="mb-4 flex items-end justify-between"><div><SectionCode>Map / Current positions</SectionCode><h2 className="mt-2 text-2xl font-black uppercase tracking-tight">Dispatch field</h2></div><LocateFixed className="h-7 w-7" /></div>
                    <OperationsMap markers={markers} selectedId={selectedId} onMarkerClick={(marker) => setSelectedId(marker.id)} center={[settings.office_latitude, settings.office_longitude]} tileUrl={settings.tile_url} attribution={settings.tile_attribution} className="h-[520px]" />
                </section>
                <aside className="xl:col-span-4">
                    <div className="swiss-diagonal border-b-4 border-black p-5"><SectionCode>Dispatch rail</SectionCode><h2 className="mt-2 text-2xl font-black uppercase">Active queue</h2></div>
                    {deliveries.length ? <div className="max-h-[590px] overflow-y-auto">{deliveries.map((record) => (
                        <button key={record.id} type="button" onClick={() => setSelectedId(record.id)} className={`relative grid w-full grid-cols-[8px_1fr] border-b-2 border-black text-left transition-colors duration-150 ${selectedId === record.id ? 'bg-black text-white' : 'bg-white hover:bg-muted'}`}>
                            <span className={selectedId === record.id ? 'bg-signal' : 'bg-transparent'} />
                            <span className="block p-4"><span className="flex items-start justify-between gap-3"><span><span className="block text-xs font-black tabular-nums">{record.tracking_number}</span><span className="mt-1 block text-sm font-bold">{record.client_name}</span></span><StatusTag status={record.status} /></span><span className="mt-4 flex justify-between text-[10px] font-bold uppercase tracking-wider"><span>{record.assigned_rider || 'Unassigned'}</span><span>{record.updated_at}</span></span></span>
                        </button>
                    ))}</div> : <div className="p-4"><EmptyState title="Queue clear" description="Create a dispatch to start tracking file custody." /></div>}
                </aside>
            </div>
            {selected && <div className="grid border-b-4 border-black md:grid-cols-3"><Panel className="border-0 border-b-2 p-5 md:border-b-0 md:border-r-2"><SectionCode>Selected delivery</SectionCode><p className="mt-5 text-2xl font-black tabular-nums">{selected.tracking_number}</p></Panel><Panel className="border-0 border-b-2 p-5 md:border-b-0 md:border-r-2"><SectionCode>Client / Rider</SectionCode><p className="mt-5 font-bold">{selected.client_name}</p><p className="text-sm">{selected.assigned_rider || 'Needs assignment'}</p></Panel><Panel className="border-0 p-5"><Button as={Link} href={route('records.show', selected.id)} variant="secondary" className="w-full">Open custody record <ArrowUpRight className="h-4 w-4" /></Button></Panel></div>}
        </AuthenticatedLayout>
    );
}
