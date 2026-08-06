import Button from "@/Components/Button";
import OperationsMap from "@/Components/OperationsMap";
import {
    EmptyState,
    MetricBlock,
    SectionCode,
    StatusTag,
} from "@/Components/Swiss";
import AuthenticatedLayout from "@/Layouts/AuthenticatedLayout";
import { Head, Link } from "@inertiajs/react";
import { ArrowUpRight, Bike, LocateFixed, Radio, Route } from "lucide-react";
import { useMemo, useState } from "react";

const initials = (name = "") =>
    name
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0])
        .join("")
        .toUpperCase();

function RiderCard({ rider }) {
    const online =
        rider.last_seen_at &&
        Date.now() - new Date(rider.last_seen_at).getTime() < 300000;
    return (
        <article
            className="rider-card overflow-hidden"
            aria-label={`${rider.name}, ${online ? "online" : "offline"}, ${rider.active_deliveries_count || 0} active deliveries`}
        >
            <div
                className={`flex h-7 items-center justify-between border-b-2 border-black px-2 font-mono text-[8px] font-semibold uppercase tracking-wider ${online ? "bg-signal" : "bg-muted"}`}
            >
                <span>{online ? "Online" : "Offline"}</span>
                <Radio className="h-3 w-3" />
            </div>
            <div className="swiss-diagonal grid h-20 place-items-center border-b-2 border-black">
                <span className="font-display text-5xl font-bold text-black/75">
                    {initials(rider.name)}
                </span>
            </div>
            <div className="p-2">
                <h3 className="truncate font-display text-xl font-bold uppercase tracking-wide">
                    {rider.name}
                </h3>
                <div className="mt-2 flex items-center justify-between font-mono text-[8px] uppercase tracking-wider">
                    <span>{rider.availability}</span>
                    <span>{rider.active_deliveries_count || 0} jobs</span>
                </div>
            </div>
        </article>
    );
}

export default function Dashboard({
    metrics,
    deliveries = [],
    riders = [],
    settings,
}) {
    const [selectedId, setSelectedId] = useState(deliveries[0]?.id ?? null);
    const selected = deliveries.find((record) => record.id === selectedId);
    const markers = useMemo(
        () =>
            deliveries.map((record) => ({
                id: record.id,
                kind: "delivery",
                initials: record.priority === "urgent" ? "!" : "D",
                latitude: record.latitude ?? record.destination_latitude,
                longitude: record.longitude ?? record.destination_longitude,
                status: record.status,
                label: record.tracking_number,
                detail: `${record.client_name} / ${record.assigned_rider || "Unassigned"}`,
            })),
        [deliveries],
    );

    return (
        <AuthenticatedLayout
            header="Live operations"
            code="OPS/01"
            action={
                <Button
                    as={Link}
                    href={route("records.index")}
                    className="w-full"
                >
                    New dispatch <ArrowUpRight className="h-4 w-4" />
                </Button>
            }
        >
            <Head title="Live operations" />
            <div className="telemetry-strip grid-cols-2 lg:grid-cols-4">
                <MetricBlock
                    label="Attention"
                    value={metrics.attention}
                    detail="Requires action"
                    tone={metrics.attention ? "signal" : "default"}
                />
                <MetricBlock
                    label="Offered"
                    value={metrics.offered}
                    detail="Awaiting field manager"
                />
                <MetricBlock
                    label="Active custody"
                    value={metrics.active}
                    detail="Moving now"
                    tone="dark"
                />
                <MetricBlock
                    label="Completed"
                    value={metrics.completed}
                    detail="Today"
                />
            </div>
            <div className="bg-console p-3 sm:p-4">
                <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_340px]">
                    <section
                        className="console-panel p-2"
                        aria-labelledby="dispatch-field-title"
                    >
                        <div className="flex items-end justify-between border-b border-console-line px-3 py-3">
                            <div>
                                <p className="font-mono text-[9px] uppercase tracking-[.2em] text-signal">
                                    Network / Current positions
                                </p>
                                <h1
                                    id="dispatch-field-title"
                                    className="mt-1 font-display text-3xl font-bold uppercase tracking-wide text-paper"
                                >
                                    Dispatch field
                                </h1>
                            </div>
                            <LocateFixed className="h-6 w-6 text-signal" />
                        </div>
                        <OperationsMap
                            markers={markers}
                            selectedId={selectedId}
                            onMarkerClick={(marker) => setSelectedId(marker.id)}
                            center={[
                                settings.office_latitude,
                                settings.office_longitude,
                            ]}
                            tileUrl={settings.tile_url}
                            attribution={settings.tile_attribution}
                            className="h-[58vh] min-h-[430px]"
                            label="Manila custody network"
                        />
                    </section>
                    <aside
                        className="console-panel flex min-h-0 flex-col"
                        aria-labelledby="mission-rail-title"
                    >
                        <div className="border-b border-console-line bg-signal px-4 py-3 text-black">
                            <p className="font-mono text-[8px] font-semibold uppercase tracking-[.2em]">
                                Mission rail
                            </p>
                            <h2
                                id="mission-rail-title"
                                className="font-display text-2xl font-bold uppercase"
                            >
                                Active queue
                            </h2>
                        </div>
                        {deliveries.length ? (
                            <div className="max-h-[calc(58vh+70px)] overflow-y-auto rider-deck">
                                {deliveries.map((record) => (
                                    <button
                                        key={record.id}
                                        type="button"
                                        aria-pressed={selectedId === record.id}
                                        onClick={() => setSelectedId(record.id)}
                                        className={`relative w-full border-b border-console-line p-4 text-left transition duration-200 ${selectedId === record.id ? "bg-paper text-black" : "bg-console-raised text-paper hover:bg-paper/10"}`}
                                    >
                                        <span className="flex items-start justify-between gap-3">
                                            <span>
                                                <span className="block font-mono text-[10px] font-semibold tabular-nums">
                                                    {record.tracking_number}
                                                </span>
                                                <span className="mt-1 block font-display text-xl font-semibold uppercase">
                                                    {record.client_name}
                                                </span>
                                            </span>
                                            <StatusTag status={record.status} />
                                        </span>
                                        <span className="mt-4 flex justify-between font-mono text-[8px] uppercase tracking-wider opacity-70">
                                            <span>
                                                {record.assigned_rider ||
                                                    "Unassigned"}
                                            </span>
                                            <span>{record.updated_at}</span>
                                        </span>
                                    </button>
                                ))}
                            </div>
                        ) : (
                            <div className="p-4 text-black">
                                <EmptyState
                                    title="Queue clear"
                                    description="Create a dispatch to start tracking file custody."
                                />
                            </div>
                        )}
                        {selected && (
                            <div className="mt-auto border-t border-console-line bg-paper p-4 text-black">
                                <SectionCode>Selected mission</SectionCode>
                                <p className="mt-2 font-display text-2xl font-bold uppercase">
                                    {selected.tracking_number}
                                </p>
                                <p className="mt-1 text-sm">
                                    {selected.client_name} /{" "}
                                    {selected.assigned_rider ||
                                        "Needs assignment"}
                                </p>
                                <Button
                                    as={Link}
                                    href={route("records.show", selected.id)}
                                    variant="secondary"
                                    className="mt-4 w-full"
                                >
                                    Open custody record{" "}
                                    <ArrowUpRight className="h-4 w-4" />
                                </Button>
                            </div>
                        )}
                    </aside>
                </div>
                <section
                    className="mt-3 border border-console-line bg-console-raised p-3"
                    aria-labelledby="rider-deck-title"
                >
                    <div className="mb-3 flex items-center justify-between text-paper">
                        <div className="flex items-center gap-3">
                            <Bike className="h-5 w-5 text-signal" />
                            <div>
                                <p className="font-mono text-[8px] uppercase tracking-[.2em] text-signal">
                                    Field personnel
                                </p>
                                <h2
                                    id="rider-deck-title"
                                    className="font-display text-2xl font-bold uppercase"
                                >
                                    Field manager roster
                                </h2>
                            </div>
                        </div>
                        <span className="font-mono text-[9px] uppercase tracking-wider text-paper/60">
                            {riders.length} registered
                        </span>
                    </div>
                    {riders.length ? (
                        <div className="rider-deck flex gap-3 overflow-x-auto pb-2">
                            {riders.map((rider) => (
                                <RiderCard key={rider.id} rider={rider} />
                            ))}
                        </div>
                    ) : (
                        <div className="border border-console-line p-5 text-paper">
                            <Route className="h-6 w-6 text-signal" />
                            <p className="mt-3 text-sm">
                                No field managers are registered for field
                                operations.
                            </p>
                        </div>
                    )}
                </section>
            </div>
        </AuthenticatedLayout>
    );
}
