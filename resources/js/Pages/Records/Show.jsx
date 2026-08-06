import Button from "@/Components/Button";
import OperationsMap from "@/Components/OperationsMap";
import { PageHeader, Panel, SectionCode, StatusTag } from "@/Components/Swiss";
import AuthenticatedLayout from "@/Layouts/AuthenticatedLayout";
import { Head, Link, router, usePage } from "@inertiajs/react";
import {
    ArrowLeft,
    Camera,
    Check,
    FileText,
    MapPin,
    Play,
    Radio,
    Signature,
} from "lucide-react";

const formatDuration = (seconds) => {
    if (seconds == null) return "Not finalized";
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainder = seconds % 60;
    return [hours && `${hours}h`, minutes && `${minutes}m`, `${remainder}s`]
        .filter(Boolean)
        .join(" ");
};

export default function RecordShow({
    record,
    settings,
    simulatorEnabled = false,
}) {
    const { flash = {} } = usePage().props;
    const latest = record.locations?.at(-1);
    const markers = [
        {
            id: "office",
            latitude: settings.office_latitude,
            longitude: settings.office_longitude,
            status: "active",
            label: settings.office_name,
            detail: "File origin",
        },
        {
            id: "destination",
            latitude: record.destination_latitude,
            longitude: record.destination_longitude,
            status: "delivered",
            label: record.client_name,
            detail: record.address,
        },
        ...(latest
            ? [
                  {
                      id: record.id,
                      latitude: latest.latitude,
                      longitude: latest.longitude,
                      status: record.status,
                      label: record.assigned_rider,
                      detail: "Latest field manager position",
                  },
              ]
            : []),
    ];
    const simulate = (action) =>
        router.post(
            route("simulator.update", record.id),
            { action },
            { preserveScroll: true },
        );
    return (
        <AuthenticatedLayout header="Custody record" code="OPS/02">
            <Head title={record.tracking_number} />
            <PageHeader
                code="OPS/02 — CUSTODY RECORD"
                title={record.tracking_number}
                description={`${record.client_name} / ${record.campaign}`}
                meta={<StatusTag status={record.status} />}
                action={
                    <Button
                        as={Link}
                        href={route("records.index")}
                        variant="secondary"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back to dispatch
                    </Button>
                }
            />
            {flash.success && (
                <div className="border-b-4 border-black bg-green-50 p-4 font-bold text-green-900">
                    {flash.success}
                </div>
            )}
            <div className="grid xl:grid-cols-12">
                <section className="border-b-4 border-black p-5 sm:p-7 xl:col-span-8 xl:border-b-0 xl:border-r-4">
                    <div className="flex items-end justify-between">
                        <div>
                            <SectionCode>Route / GPS trail</SectionCode>
                            <h2 className="mt-2 text-3xl font-black uppercase">
                                Field position
                            </h2>
                        </div>
                        <Radio className="h-7 w-7" />
                    </div>
                    <OperationsMap
                        className="mt-5 h-[480px]"
                        markers={markers}
                        selectedId={record.id}
                        center={[
                            latest?.latitude ?? settings.office_latitude,
                            latest?.longitude ?? settings.office_longitude,
                        ]}
                        tileUrl={settings.tile_url}
                        attribution={settings.tile_attribution}
                        path={record.locations}
                    />
                    <div className="mt-7 grid md:grid-cols-2">
                        <Panel className="p-5 md:border-r-0">
                            <SectionCode>Destination</SectionCode>
                            <p className="mt-4 font-bold">
                                {record.client_name}
                            </p>
                            <p className="mt-2 flex gap-2 text-sm leading-6">
                                <MapPin className="mt-1 h-4 w-4 shrink-0" />
                                {record.address}
                            </p>
                        </Panel>
                        <Panel className="p-5">
                            <SectionCode>Assigned field manager</SectionCode>
                            <p className="mt-4 text-2xl font-black uppercase">
                                {record.assigned_rider || "Unassigned"}
                            </p>
                            <p className="mt-2 text-sm">
                                Priority: {record.priority}
                            </p>
                        </Panel>
                    </div>
                    <div className="mt-7">
                        <SectionCode>File manifest</SectionCode>
                        <div className="mt-3 border-2 border-black">
                            {record.items.map((item, index) => (
                                <div
                                    key={item.id ?? index}
                                    className="grid grid-cols-[50px_1fr_70px] border-b-2 border-black last:border-b-0"
                                >
                                    <span className="flex items-center justify-center border-r-2 border-black text-xs font-black">
                                        {String(index + 1).padStart(2, "0")}
                                    </span>
                                    <span className="p-4">
                                        <strong>{item.name}</strong>
                                        {item.reference && (
                                            <span className="mt-1 block text-xs">
                                                Ref. {item.reference}
                                            </span>
                                        )}
                                    </span>
                                    <span className="flex items-center justify-center border-l-2 border-black text-xl font-black tabular-nums">
                                        ×{item.quantity}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
                <aside className="xl:col-span-4">
                    <div className="swiss-diagonal border-b-4 border-black p-5">
                        <SectionCode>Dispatch rail</SectionCode>
                        <h2 className="mt-2 text-3xl font-black uppercase">
                            Custody timeline
                        </h2>
                    </div>
                    <div className="relative p-5 before:absolute before:bottom-5 before:left-[34px] before:top-5 before:w-1 before:bg-signal">
                        {record.events.map((event) => (
                            <div
                                key={event.id}
                                className="relative grid grid-cols-[28px_1fr] gap-4 pb-7 last:pb-0"
                            >
                                <span className="z-10 mt-1 flex h-7 w-7 items-center justify-center border-2 border-black bg-white">
                                    <Check className="h-4 w-4" />
                                </span>
                                <div className="border-2 border-black bg-white p-4">
                                    <StatusTag status={event.status} />
                                    <p className="mt-3 font-bold">
                                        {event.label}
                                    </p>
                                    <p className="mt-2 text-xs tabular-nums">
                                        {event.created_at}
                                    </p>
                                    {event.notes && (
                                        <p className="mt-2 text-sm">
                                            {event.notes}
                                        </p>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                    {simulatorEnabled && (
                        <div className="border-t-4 border-black bg-signal p-5">
                            <SectionCode>Local simulator</SectionCode>
                            <h2 className="mt-2 text-2xl font-black uppercase">
                                Advance demo field manager
                            </h2>
                            <div className="mt-5 grid grid-cols-2 gap-2">
                                {[
                                    "accept",
                                    "reject",
                                    "pickup",
                                    "start",
                                    "move",
                                    "stale",
                                    "fail",
                                    "deliver",
                                ].map((action) => (
                                    <Button
                                        key={action}
                                        variant={
                                            action === "deliver"
                                                ? "primary"
                                                : "secondary"
                                        }
                                        onClick={() => simulate(action)}
                                    >
                                        <Play className="h-3.5 w-3.5" />
                                        {action}
                                    </Button>
                                ))}
                            </div>
                        </div>
                    )}
                </aside>
            </div>
            {record.proofs?.length > 0 && (
                <section className="border-t-4 border-black p-5 sm:p-7">
                    <SectionCode>Completion evidence</SectionCode>
                    <h2 className="mt-2 text-3xl font-black uppercase">
                        Proof of delivery
                    </h2>
                    <div className="mt-5 grid border-2 border-black sm:grid-cols-3">
                        <div className="border-b-2 border-black p-4 sm:border-b-0 sm:border-r-2">
                            <p className="swiss-label">Client timer started</p>
                            <p className="mt-2 font-bold tabular-nums">
                                {record.visit_started_at || "Legacy visit"}
                            </p>
                        </div>
                        <div className="border-b-2 border-black p-4 sm:border-b-0 sm:border-r-2">
                            <p className="swiss-label">Evidence finalized</p>
                            <p className="mt-2 font-bold tabular-nums">
                                {record.finalized_at || record.delivered_at}
                            </p>
                        </div>
                        <div className="bg-signal p-4">
                            <p className="swiss-label">Service duration</p>
                            <p className="mt-2 text-2xl font-black tabular-nums">
                                {formatDuration(
                                    record.service_duration_seconds,
                                )}
                            </p>
                        </div>
                    </div>
                    <div className="mt-5 grid gap-5 md:grid-cols-2">
                        {record.proofs.map((proof) => (
                            <article
                                key={proof.id}
                                className="grid border-2 border-black lg:grid-cols-2"
                            >
                                <img
                                    src={proof.url}
                                    alt={`Delivery proof received from ${proof.recipient_name || "recipient"}`}
                                    className="aspect-[4/3] h-full w-full border-b-2 border-black object-cover lg:border-b-0 lg:border-r-2"
                                />
                                <div className="p-5">
                                    <Camera className="h-6 w-6" />
                                    <p className="mt-5 swiss-label">
                                        Recipient
                                    </p>
                                    <p className="mt-2 text-xl font-black uppercase">
                                        {proof.recipient_name || "Legacy proof"}
                                    </p>
                                    {proof.signature_url && (
                                        <>
                                            <p className="mt-5 swiss-label">
                                                Signature
                                            </p>
                                            <img
                                                src={proof.signature_url}
                                                alt="Recipient signature"
                                                className="mt-2 h-24 w-full border-2 border-black object-contain"
                                            />
                                        </>
                                    )}
                                </div>
                            </article>
                        ))}
                    </div>
                </section>
            )}
        </AuthenticatedLayout>
    );
}
