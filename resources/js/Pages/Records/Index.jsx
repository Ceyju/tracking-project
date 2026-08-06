import Button from "@/Components/Button";
import InputError from "@/Components/InputError";
import OperationsMap from "@/Components/OperationsMap";
import TextInput from "@/Components/TextInput";
import {
    EmptyState,
    MetricBlock,
    SectionCode,
    StatusTag,
} from "@/Components/Swiss";
import AuthenticatedLayout from "@/Layouts/AuthenticatedLayout";
import { Head, Link, useForm, usePage } from "@inertiajs/react";
import {
    ArrowUpRight,
    Bike,
    ClipboardCheck,
    Copy,
    FilePlus2,
    MapPin,
    Pencil,
    Plus,
    Search,
    Trash2,
    X,
} from "lucide-react";
import { useMemo, useState } from "react";

const inputClass = "console-input";
const emptyItem = () => ({ name: "", reference: "", quantity: 1, notes: "" });
const initials = (name = "") =>
    name
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0])
        .join("")
        .toUpperCase();

function Field({ label, error, children, className = "" }) {
    return (
        <label className={`block ${className}`}>
            <span className="swiss-label">{label}</span>
            <div className="mt-2">{children}</div>
            <InputError message={error} className="mt-2" />
        </label>
    );
}

function Step({ number, title, summary, children, open = false }) {
    return (
        <details
            open={open}
            className="group border-b-2 border-black last:border-b-0"
        >
            <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 bg-paper px-4 py-3 font-display text-xl font-bold uppercase tracking-wide hover:bg-muted">
                <span className="grid h-8 w-8 place-items-center border-2 border-black bg-console text-paper font-mono text-[10px]">
                    {number}
                </span>
                <span className="flex-1">{title}</span>
                <span className="hidden font-mono text-[8px] font-medium normal-case tracking-normal text-black/55 sm:block">
                    {summary}
                </span>
                <span className="font-mono text-lg group-open:rotate-45">
                    +
                </span>
            </summary>
            <div className="border-t border-black/30 bg-paper-bright p-4 sm:p-5">
                {children}
            </div>
        </details>
    );
}

export default function RecordsIndex({
    records = [],
    clients = [],
    riders = [],
    interviewTemplates = [],
    settings,
}) {
    const { flash = {} } = usePage().props;
    const [query, setQuery] = useState("");
    const [editing, setEditing] = useState(null);
    const {
        data,
        setData,
        post,
        patch,
        processing,
        errors,
        reset,
        clearErrors,
    } = useForm({
        date: new Date().toISOString().slice(0, 10),
        scheduled_at: "",
        priority: "normal",
        assignment_type: "delivery",
        interview_template_id: "",
        campaign: "",
        client_id: "",
        client_name: "",
        account_number: "",
        address: "",
        assigned_rider_id: "",
        assigned_rider: "",
        informant_name: "",
        remarks: "",
        new_info_gathered: "",
        items: [emptyItem()],
    });

    const selectedClient = clients.find(
        (client) => String(client.id) === String(data.client_id),
    );
    const selectedRider = riders.find(
        (rider) => String(rider.id) === String(data.assigned_rider_id),
    );
    const mapMarkers = useMemo(() => {
        const markers = [
            {
                id: "office",
                kind: "office",
                initials: "HQ",
                latitude: settings.office_latitude,
                longitude: settings.office_longitude,
                status: "active",
                label: settings.office_name,
                detail: settings.office_address,
            },
        ];
        if (selectedClient?.latitude && selectedClient?.longitude)
            markers.push({
                id: `client-${selectedClient.id}`,
                kind: "destination",
                initials: "C",
                latitude: selectedClient.latitude,
                longitude: selectedClient.longitude,
                status: "offered",
                label: selectedClient.name,
                detail: selectedClient.address,
            });
        riders.forEach((rider) => {
            if (rider.location?.latitude && rider.location?.longitude)
                markers.push({
                    id: `rider-${rider.id}`,
                    kind: "rider",
                    initials: initials(rider.name),
                    latitude: rider.location.latitude,
                    longitude: rider.location.longitude,
                    status:
                        rider.availability === "available"
                            ? "accepted"
                            : "in_transit",
                    label: rider.name,
                    detail: `${rider.availability} / ${rider.active_deliveries_count || 0} active`,
                });
        });
        return markers;
    }, [riders, selectedClient, settings]);
    const filtered = useMemo(
        () =>
            records.filter(
                (record) =>
                    !query.trim() ||
                    [
                        record.tracking_number,
                        record.client_name,
                        record.assigned_rider,
                        record.campaign,
                        record.status,
                    ]
                        .filter(Boolean)
                        .join(" ")
                        .toLowerCase()
                        .includes(query.toLowerCase()),
            ),
        [records, query],
    );
    const resetForm = () => {
        setEditing(null);
        clearErrors();
        reset();
        setData("items", [emptyItem()]);
    };
    const edit = (record) => {
        setEditing(record);
        clearErrors();
        setData({
            date: record.date,
            scheduled_at:
                record.scheduled_at?.replace(" ", "T").slice(0, 16) ?? "",
            priority: record.priority ?? "normal",
            assignment_type: record.assignment_type ?? "delivery",
            interview_template_id: record.interview_template_id ?? "",
            campaign: record.campaign,
            client_id: record.client_id ?? "",
            client_name: record.client_name,
            account_number: record.account_number,
            address: record.address,
            assigned_rider_id: record.assigned_rider_id ?? "",
            assigned_rider: record.assigned_rider,
            informant_name: record.informant_name ?? "",
            remarks: record.remarks ?? "",
            new_info_gathered: record.new_info_gathered ?? "",
            items: record.items?.length
                ? record.items.map(({ name, reference, quantity, notes }) => ({
                      name,
                      reference: reference ?? "",
                      quantity,
                      notes: notes ?? "",
                  }))
                : [emptyItem()],
        });
        window.scrollTo({ top: 0, behavior: "smooth" });
    };
    const setItem = (index, key, value) =>
        setData(
            "items",
            data.items.map((item, itemIndex) =>
                itemIndex === index ? { ...item, [key]: value } : item,
            ),
        );
    const selectRider = (rider) =>
        setData({
            ...data,
            assigned_rider_id: String(rider.id),
            assigned_rider: rider.name,
        });
    const submit = (event) => {
        event.preventDefault();
        const options = { preserveScroll: true, onSuccess: resetForm };
        editing
            ? patch(route("records.update", editing.id), options)
            : post(route("records.store"), options);
    };

    return (
        <AuthenticatedLayout header="Dispatch" code="OPS/02">
            <Head title="Dispatch" />
            <div className="telemetry-strip grid-cols-3">
                <MetricBlock
                    label="All records"
                    value={records.length}
                    detail="Custody register"
                />
                <MetricBlock
                    label="Awaiting field manager"
                    value={records.filter((r) => r.status === "offered").length}
                    tone="signal"
                />
                <MetricBlock
                    label="In custody"
                    value={
                        records.filter((r) =>
                            ["accepted", "picked_up", "in_transit"].includes(
                                r.status,
                            ),
                        ).length
                    }
                    tone="dark"
                />
            </div>
            {flash.success && (
                <div
                    role="status"
                    className="border-b-2 border-black bg-success p-4 font-semibold text-white"
                >
                    {flash.success}
                </div>
            )}
            <form onSubmit={submit} className="bg-console p-3 sm:p-4">
                <div className="mb-3 flex flex-col gap-3 border border-console-line bg-console-raised px-4 py-3 text-paper sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <p className="font-mono text-[9px] uppercase tracking-[.2em] text-signal">
                            Mission composer /{" "}
                            {editing ? "Edit mode" : "New custody run"}
                        </p>
                        <h1 className="font-display text-3xl font-bold uppercase tracking-wide">
                            {editing
                                ? `Revise ${editing.tracking_number}`
                                : "Build dispatch order"}
                        </h1>
                    </div>
                    {editing && (
                        <Button
                            type="button"
                            variant="secondary"
                            onClick={resetForm}
                        >
                            <X className="h-4 w-4" />
                            Cancel edit
                        </Button>
                    )}
                </div>
                <div className="grid gap-3 xl:grid-cols-[minmax(0,1.2fr)_minmax(420px,.8fr)]">
                    <section
                        className="console-panel p-2"
                        aria-label="Dispatch map and field manager selection"
                    >
                        <OperationsMap
                            markers={mapMarkers}
                            selectedId={
                                selectedRider
                                    ? `rider-${selectedRider.id}`
                                    : selectedClient
                                      ? `client-${selectedClient.id}`
                                      : "office"
                            }
                            center={
                                selectedClient?.latitude &&
                                selectedClient?.longitude
                                    ? [
                                          selectedClient.latitude,
                                          selectedClient.longitude,
                                      ]
                                    : [
                                          settings.office_latitude,
                                          settings.office_longitude,
                                      ]
                            }
                            tileUrl={settings.tile_url}
                            attribution={settings.tile_attribution}
                            className="h-[500px]"
                            label="Assignment planning field"
                            mode="Composer preview"
                        />
                        <div className="border-t border-console-line p-3 text-paper">
                            <div className="mb-3 flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <Bike className="h-5 w-5 text-signal" />
                                    <div>
                                        <p className="font-mono text-[8px] uppercase tracking-[.2em] text-signal">
                                            Step 04
                                        </p>
                                        <h2 className="font-display text-2xl font-bold uppercase">
                                            Assign field manager
                                        </h2>
                                    </div>
                                </div>
                                <span className="font-mono text-[8px] uppercase tracking-wider text-paper/60">
                                    {selectedRider
                                        ? selectedRider.name
                                        : "No field manager selected"}
                                </span>
                            </div>
                            <div className="rider-deck flex gap-3 overflow-x-auto pb-2">
                                {riders.map((rider) => {
                                    const online =
                                        rider.last_seen_at &&
                                        Date.now() -
                                            new Date(
                                                rider.last_seen_at,
                                            ).getTime() <
                                            300000;
                                    const selected =
                                        String(data.assigned_rider_id) ===
                                        String(rider.id);
                                    return (
                                        <button
                                            key={rider.id}
                                            type="button"
                                            aria-pressed={selected}
                                            onClick={() => selectRider(rider)}
                                            className="rider-card overflow-hidden"
                                        >
                                            <span
                                                className={`flex h-7 items-center justify-between border-b-2 border-black px-2 font-mono text-[8px] font-semibold uppercase ${online ? "bg-signal" : "bg-muted"}`}
                                            >
                                                <span>
                                                    {online
                                                        ? "Online"
                                                        : "Offline"}
                                                </span>
                                                <span>
                                                    {rider.active_deliveries_count ||
                                                        0}{" "}
                                                    jobs
                                                </span>
                                            </span>
                                            <span className="swiss-diagonal grid h-20 place-items-center border-b-2 border-black font-display text-5xl font-bold">
                                                {initials(rider.name)}
                                            </span>
                                            <span className="block p-2">
                                                <strong className="block truncate font-display text-xl uppercase">
                                                    {rider.name}
                                                </strong>
                                                <span className="mt-2 block font-mono text-[8px] uppercase">
                                                    {rider.availability}
                                                </span>
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                            <InputError
                                message={
                                    errors.assigned_rider_id ||
                                    errors.assigned_rider
                                }
                                className="mt-2"
                            />
                        </div>
                    </section>
                    <section
                        className="dossier overflow-hidden"
                        aria-label="Dispatch requirements"
                    >
                        <div className="panel-heading">
                            <span>Dispatch requirements</span>
                            <ClipboardCheck className="h-5 w-5" />
                        </div>
                        <Step
                            number="01"
                            title="Client request"
                            summary={
                                selectedClient?.name ||
                                "Destination and purpose"
                            }
                            open
                        >
                            <div className="mb-4 grid gap-4 sm:grid-cols-2">
                                <Field
                                    label="Assignment type"
                                    error={errors.assignment_type}
                                >
                                    <select
                                        className={inputClass}
                                        value={data.assignment_type}
                                        onChange={(e) =>
                                            setData({
                                                ...data,
                                                assignment_type: e.target.value,
                                                interview_template_id:
                                                    e.target.value ===
                                                    "interview"
                                                        ? data.interview_template_id
                                                        : "",
                                            })
                                        }
                                    >
                                        <option value="delivery">
                                            Delivery
                                        </option>
                                        <option value="interview">
                                            Interview
                                        </option>
                                    </select>
                                </Field>
                                {data.assignment_type === "interview" && (
                                    <Field
                                        label="Interview template"
                                        error={errors.interview_template_id}
                                    >
                                        <select
                                            className={inputClass}
                                            value={data.interview_template_id}
                                            onChange={(e) =>
                                                setData(
                                                    "interview_template_id",
                                                    e.target.value,
                                                )
                                            }
                                            required
                                        >
                                            <option value="">
                                                Select template
                                            </option>
                                            {interviewTemplates.map(
                                                (template) => (
                                                    <option
                                                        key={template.id}
                                                        value={template.id}
                                                    >
                                                        {template.name}
                                                    </option>
                                                ),
                                            )}
                                        </select>
                                    </Field>
                                )}
                            </div>
                            <Field
                                label="Client"
                                error={errors.client_id || errors.client_name}
                            >
                                <select
                                    className={inputClass}
                                    value={data.client_id}
                                    onChange={(e) => {
                                        const client = clients.find(
                                            (item) =>
                                                String(item.id) ===
                                                e.target.value,
                                        );
                                        setData({
                                            ...data,
                                            client_id: e.target.value,
                                            client_name: client?.name ?? "",
                                            account_number:
                                                client?.account_number ?? "",
                                            address: client?.address ?? "",
                                        });
                                    }}
                                    required
                                >
                                    <option value="">
                                        Select client record
                                    </option>
                                    {clients.map((client) => (
                                        <option
                                            key={client.id}
                                            value={client.id}
                                        >
                                            {client.name}
                                        </option>
                                    ))}
                                </select>
                            </Field>
                            <Field
                                label="Campaign / purpose"
                                error={errors.campaign}
                                className="mt-4"
                            >
                                <TextInput
                                    value={data.campaign}
                                    onChange={(e) =>
                                        setData("campaign", e.target.value)
                                    }
                                    required
                                />
                            </Field>
                            <div className="mt-4 grid gap-4 sm:grid-cols-2">
                                <Field
                                    label="Informant"
                                    error={errors.informant_name}
                                >
                                    <TextInput
                                        value={data.informant_name}
                                        onChange={(e) =>
                                            setData(
                                                "informant_name",
                                                e.target.value,
                                            )
                                        }
                                    />
                                </Field>
                                <div className="border-l-4 border-signal bg-paper p-3 text-sm">
                                    <MapPin className="mb-2 h-4 w-4" />
                                    <span>
                                        {data.address ||
                                            "Select a client to load the destination."}
                                    </span>
                                </div>
                            </div>
                        </Step>
                        <Step
                            number="02"
                            title="Materials / manifest"
                            summary={`${data.items.reduce((sum, item) => sum + Number(item.quantity || 0), 0)} listed units`}
                        >
                            <div className="space-y-3">
                                {data.items.map((item, index) => (
                                    <div
                                        key={index}
                                        className="border-2 border-black bg-paper p-3"
                                    >
                                        <div className="flex items-center justify-between">
                                            <p className="swiss-label">
                                                Item{" "}
                                                {String(index + 1).padStart(
                                                    2,
                                                    "0",
                                                )}
                                            </p>
                                            {data.items.length > 1 && (
                                                <button
                                                    type="button"
                                                    aria-label={`Remove item ${index + 1}`}
                                                    onClick={() =>
                                                        setData(
                                                            "items",
                                                            data.items.filter(
                                                                (_, i) =>
                                                                    i !== index,
                                                            ),
                                                        )
                                                    }
                                                    className="flex h-11 w-11 items-center justify-center border-2 border-black hover:bg-failure hover:text-white"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            )}
                                        </div>
                                        <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_84px]">
                                            <TextInput
                                                placeholder="File or document name"
                                                value={item.name}
                                                onChange={(e) =>
                                                    setItem(
                                                        index,
                                                        "name",
                                                        e.target.value,
                                                    )
                                                }
                                                required
                                            />
                                            <TextInput
                                                type="number"
                                                min="1"
                                                value={item.quantity}
                                                aria-label="Quantity"
                                                onChange={(e) =>
                                                    setItem(
                                                        index,
                                                        "quantity",
                                                        Number(e.target.value),
                                                    )
                                                }
                                            />
                                        </div>
                                        <TextInput
                                            className="mt-3"
                                            placeholder="Reference number (optional)"
                                            value={item.reference}
                                            onChange={(e) =>
                                                setItem(
                                                    index,
                                                    "reference",
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>
                                ))}
                            </div>
                            <Button
                                type="button"
                                variant="secondary"
                                className="mt-4 w-full"
                                onClick={() =>
                                    setData("items", [
                                        ...data.items,
                                        emptyItem(),
                                    ])
                                }
                            >
                                <Plus className="h-4 w-4" />
                                Add file item
                            </Button>
                            <InputError
                                message={errors.items || errors["items.0.name"]}
                                className="mt-2"
                            />
                        </Step>
                        <Step
                            number="03"
                            title="Schedule"
                            summary={`${data.date} / ${data.priority}`}
                        >
                            <div className="grid gap-4 sm:grid-cols-2">
                                <Field label="Date" error={errors.date}>
                                    <TextInput
                                        type="date"
                                        value={data.date}
                                        onChange={(e) =>
                                            setData("date", e.target.value)
                                        }
                                        required
                                    />
                                </Field>
                                <Field label="Priority" error={errors.priority}>
                                    <select
                                        className={inputClass}
                                        value={data.priority}
                                        onChange={(e) =>
                                            setData("priority", e.target.value)
                                        }
                                    >
                                        <option value="normal">Normal</option>
                                        <option value="urgent">Urgent</option>
                                    </select>
                                </Field>
                            </div>
                            <Field
                                label="Scheduled time (optional)"
                                error={errors.scheduled_at}
                                className="mt-4"
                            >
                                <TextInput
                                    type="datetime-local"
                                    value={data.scheduled_at}
                                    onChange={(e) =>
                                        setData("scheduled_at", e.target.value)
                                    }
                                />
                            </Field>
                        </Step>
                        <Step
                            number="05"
                            title="Review and queue"
                            summary="Confirm mission requirements"
                        >
                            <Field
                                label="Dispatch remarks"
                                error={errors.remarks}
                            >
                                <textarea
                                    className={`${inputClass} min-h-24`}
                                    value={data.remarks}
                                    onChange={(e) =>
                                        setData("remarks", e.target.value)
                                    }
                                />
                            </Field>
                            <Field
                                label="New information gathered"
                                error={errors.new_info_gathered}
                                className="mt-4"
                            >
                                <textarea
                                    className={`${inputClass} min-h-24`}
                                    value={data.new_info_gathered}
                                    onChange={(e) =>
                                        setData(
                                            "new_info_gathered",
                                            e.target.value,
                                        )
                                    }
                                />
                            </Field>
                            <div className="swiss-diagonal mt-4 border-2 border-black p-4 text-sm">
                                <strong>
                                    {data.items.reduce(
                                        (sum, item) =>
                                            sum + Number(item.quantity || 0),
                                        0,
                                    )}{" "}
                                    file units
                                </strong>
                                <br />
                                Origin: {settings.office_address}
                                <br />
                                Destination: {data.address || "Select a client"}
                                <br />
                                Field manager:{" "}
                                {selectedRider?.name ||
                                    "Select a field manager"}
                            </div>
                            <Button
                                type="submit"
                                disabled={processing}
                                className="mt-4 w-full"
                            >
                                <FilePlus2 className="h-4 w-4" />
                                {processing
                                    ? "Transmitting…"
                                    : editing
                                      ? "Save assignment"
                                      : "Create and queue"}
                            </Button>
                        </Step>
                    </section>
                </div>
            </form>
            <section
                className="bg-paper p-4 sm:p-6"
                aria-labelledby="register-title"
            >
                <div className="flex flex-col gap-4 border-b-2 border-black pb-5 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <SectionCode>Custody register</SectionCode>
                        <h2
                            id="register-title"
                            className="mt-1 font-display text-4xl font-bold uppercase"
                        >
                            Delivery records
                        </h2>
                    </div>
                    <label className="flex min-h-11 items-center border-2 border-black bg-paper-bright px-3 sm:w-80">
                        <Search className="mr-2 h-4 w-4" />
                        <span className="sr-only">Search records</span>
                        <input
                            className="w-full border-0 bg-transparent p-0 text-base focus:ring-0"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Search tracking, client, field manager"
                        />
                    </label>
                </div>
                {filtered.length ? (
                    <div className="mt-5 overflow-x-auto border-2 border-black">
                        <table className="w-full min-w-[760px] border-collapse text-left">
                            <thead className="bg-console text-paper">
                                <tr>
                                    {[
                                        "Tracking / client",
                                        "Manifest",
                                        "Field Manager",
                                        "Status",
                                        "Actions",
                                    ].map((label) => (
                                        <th
                                            key={label}
                                            className="border-r border-console-line px-4 py-3 font-mono text-[9px] font-semibold uppercase tracking-[0.15em] last:border-r-0"
                                        >
                                            {label}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {filtered.map((record) => (
                                    <tr
                                        key={record.id}
                                        className="border-t-2 border-black align-top hover:bg-muted"
                                    >
                                        <td className="border-r-2 border-black p-4">
                                            <Link
                                                href={route(
                                                    "records.show",
                                                    record.id,
                                                )}
                                                className="font-mono text-sm font-semibold tabular-nums hover:text-warning"
                                            >
                                                {record.tracking_number}
                                            </Link>
                                            <p className="mt-1 font-display text-xl font-semibold uppercase">
                                                {record.client_name}
                                            </p>
                                            <p className="mt-1 text-xs">
                                                {record.campaign}
                                            </p>
                                        </td>
                                        <td className="border-r-2 border-black p-4 text-sm">
                                            <strong>
                                                {record.items?.reduce(
                                                    (sum, item) =>
                                                        sum + item.quantity,
                                                    0,
                                                ) || 0}
                                            </strong>{" "}
                                            units
                                            <p className="mt-1 text-xs">
                                                {record.items
                                                    ?.map((item) => item.name)
                                                    .join(", ")}
                                            </p>
                                        </td>
                                        <td className="border-r-2 border-black p-4 text-sm font-semibold">
                                            {record.assigned_rider ||
                                                "Unassigned"}
                                        </td>
                                        <td className="border-r-2 border-black p-4">
                                            <StatusTag status={record.status} />
                                            {record.priority === "urgent" && (
                                                <p className="mt-2 swiss-label text-failure">
                                                    Urgent
                                                </p>
                                            )}
                                        </td>
                                        <td className="p-3">
                                            <div className="flex gap-2">
                                                <Button
                                                    variant="signal"
                                                    className="h-11 w-11 shrink-0 !p-0"
                                                    onClick={() =>
                                                        navigator.clipboard?.writeText(
                                                            record.tracking_url,
                                                        )
                                                    }
                                                    aria-label="Copy tracking link"
                                                    title="Copy tracking link"
                                                >
                                                    <Copy className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />
                                                </Button>
                                                <Button
                                                    variant="warning"
                                                    className="h-11 w-11 shrink-0 !p-0"
                                                    onClick={() => edit(record)}
                                                    aria-label="Edit record"
                                                    title="Edit record"
                                                >
                                                    <Pencil className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />
                                                </Button>
                                                <Button
                                                    as={Link}
                                                    href={route(
                                                        "records.show",
                                                        record.id,
                                                    )}
                                                    variant="success"
                                                    className="h-11 w-11 shrink-0 !p-0"
                                                    aria-label="Open record"
                                                    title="Open record"
                                                >
                                                    <ArrowUpRight className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="mt-5">
                        <EmptyState
                            title="No matching records"
                            description="Change the search or create the first dispatch."
                        />
                    </div>
                )}
            </section>
        </AuthenticatedLayout>
    );
}
