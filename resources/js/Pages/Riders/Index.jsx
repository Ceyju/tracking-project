import Button from "@/Components/Button";
import InputError from "@/Components/InputError";
import Modal from "@/Components/Modal";
import TextInput from "@/Components/TextInput";
import {
    EmptyState,
    MetricBlock,
    PageHeader,
    SectionCode,
} from "@/Components/Swiss";
import AuthenticatedLayout from "@/Layouts/AuthenticatedLayout";
import { DialogTitle } from "@headlessui/react";
import { Head, router, useForm, usePage } from "@inertiajs/react";
import {
    Ban,
    Bike,
    Clock3,
    Pencil,
    Radio,
    Save,
    ShieldX,
    UserCheck,
    UserPlus,
    X,
} from "lucide-react";
import { useMemo, useState } from "react";

const inputClass =
    "min-h-11 w-full border-2 border-black bg-white px-3 py-2 text-base focus:border-signal focus:outline-none focus:ring-0";
function Field({ label, error, children }) {
    return (
        <label className="block">
            <span className="swiss-label">{label}</span>
            <div className="mt-2">{children}</div>
            <InputError message={error} className="mt-2" />
        </label>
    );
}

function ApprovalBadge({ status }) {
    const tones = {
        approved: "bg-success text-white",
        pending: "bg-amber text-black",
        rejected: "bg-failure text-white",
        suspended: "bg-black text-white",
    };
    return (
        <span
            className={`border-2 border-black px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-wider ${tones[status] ?? "bg-muted"}`}
        >
            {status}
        </span>
    );
}

export default function RidersIndex({ riders = [] }) {
    const { flash = {} } = usePage().props;
    const [editing, setEditing] = useState(null);
    const [pendingSuspension, setPendingSuspension] = useState(null);
    const [suspensionProcessing, setSuspensionProcessing] = useState(false);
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
        name: "",
        email: "",
        password: "",
        availability: "available",
        is_active: true,
    });
    const pending = useMemo(
        () => riders.filter((rider) => rider.approval_status === "pending"),
        [riders],
    );
    const approved = useMemo(
        () => riders.filter((rider) => rider.approval_status === "approved"),
        [riders],
    );
    const online = approved.filter((rider) => rider.current_shift).length;
    const clear = () => {
        setEditing(null);
        clearErrors();
        reset();
    };
    const edit = (rider) => {
        setEditing(rider);
        setData({
            name: rider.name,
            email: rider.email,
            password: "",
            availability: rider.availability,
            is_active: rider.is_active,
        });
    };
    const submit = (event) => {
        event.preventDefault();
        const options = { preserveScroll: true, onSuccess: clear };
        editing
            ? patch(route("riders.update", editing.id), options)
            : post(route("riders.store"), options);
    };
    const approve = (rider) =>
        router.patch(
            route("riders.approve", rider.id),
            {},
            { preserveScroll: true },
        );
    const reject = (rider) =>
        router.patch(
            route("riders.reject", rider.id),
            { reason: "Registration rejected by an administrator." },
            { preserveScroll: true },
        );
    const closeSuspensionModal = () => {
        if (!suspensionProcessing) setPendingSuspension(null);
    };
    const suspend = () => {
        if (!pendingSuspension || suspensionProcessing) return;

        router.patch(
            route("riders.suspend", pendingSuspension.id),
            {},
            {
                preserveScroll: true,
                onStart: () => setSuspensionProcessing(true),
                onSuccess: () => setPendingSuspension(null),
                onFinish: () => setSuspensionProcessing(false),
            },
        );
    };

    return (
        <AuthenticatedLayout header="Field Managers" code="OPS/04">
            <Head title="Field Managers" />
            <PageHeader
                code="OPS/04 — FIELD TEAM"
                title="Field Managers"
                description="Approve mobile registrations, inspect live shifts, and balance the active client queue."
                meta={`${pending.length} pending / ${approved.length} approved`}
            />
            <div className="grid grid-cols-3 border-b-4 border-black">
                <MetricBlock label="Approved" value={approved.length} />
                <MetricBlock label="On duty" value={online} tone="signal" />
                <MetricBlock
                    label="Pending"
                    value={pending.length}
                    tone="dark"
                />
            </div>
            {flash.success && (
                <div className="border-b-4 border-black bg-success p-4 font-bold text-white">
                    {flash.success}
                </div>
            )}
            <div className="grid xl:grid-cols-[400px_1fr]">
                <section className="border-b-4 border-black p-5 sm:p-7 xl:border-b-0 xl:border-r-4">
                    <div className="flex justify-between">
                        <div>
                            <SectionCode>
                                {editing
                                    ? "Edit field manager"
                                    : "Manual account"}
                            </SectionCode>
                            <h2 className="mt-2 text-3xl font-black uppercase">
                                Account access
                            </h2>
                        </div>
                        {editing && (
                            <Button
                                variant="icon"
                                className="hover:!border-black hover:!bg-failure hover:!text-white"
                                onClick={clear}
                                aria-label="Cancel editing"
                                title="Cancel editing"
                            >
                                <X className="h-5 w-5" aria-hidden="true" />
                            </Button>
                        )}
                    </div>
                    <p className="mt-4 border-l-4 border-signal pl-4 text-sm leading-6">
                        Mobile self-registration appears in the approval queue.
                        Use this form only when operations creates an account
                        directly.
                    </p>
                    <form onSubmit={submit} className="mt-7 space-y-5">
                        <Field label="Full name" error={errors.name}>
                            <TextInput
                                value={data.name}
                                onChange={(event) =>
                                    setData("name", event.target.value)
                                }
                                required
                            />
                        </Field>
                        <Field label="Email" error={errors.email}>
                            <TextInput
                                type="email"
                                value={data.email}
                                onChange={(event) =>
                                    setData("email", event.target.value)
                                }
                                required
                            />
                        </Field>
                        <Field
                            label={
                                editing
                                    ? "New password (optional)"
                                    : "Temporary password"
                            }
                            error={errors.password}
                        >
                            <TextInput
                                type="password"
                                value={data.password}
                                onChange={(event) =>
                                    setData("password", event.target.value)
                                }
                                required={!editing}
                            />
                        </Field>
                        <Field label="Availability" error={errors.availability}>
                            <select
                                className={inputClass}
                                value={data.availability}
                                onChange={(event) =>
                                    setData("availability", event.target.value)
                                }
                            >
                                <option value="available">Available</option>
                                <option value="unavailable">Unavailable</option>
                            </select>
                        </Field>
                        {editing && (
                            <label className="flex min-h-11 items-center gap-3 border-2 border-black px-3">
                                <input
                                    type="checkbox"
                                    checked={data.is_active}
                                    onChange={(event) =>
                                        setData(
                                            "is_active",
                                            event.target.checked,
                                        )
                                    }
                                    className="h-5 w-5 border-2 border-black text-signal focus:ring-0"
                                />
                                <span className="swiss-label">
                                    Account active
                                </span>
                            </label>
                        )}
                        <Button
                            type="submit"
                            variant={editing ? "signal" : "primary"}
                            disabled={processing}
                            className="w-full"
                        >
                            {editing ? (
                                <Save className="h-4 w-4" />
                            ) : (
                                <UserPlus className="h-4 w-4" />
                            )}
                            {editing
                                ? "Save field manager"
                                : "Create field manager"}
                        </Button>
                    </form>
                </section>
                <div>
                    {pending.length > 0 && (
                        <section className="border-b-4 border-black bg-paper-bright p-5 sm:p-7">
                            <SectionCode>Mobile registration queue</SectionCode>
                            <h2 className="mt-2 text-3xl font-black uppercase">
                                Approval required
                            </h2>
                            <div className="mt-5 grid gap-3">
                                {pending.map((rider) => (
                                    <article
                                        key={rider.id}
                                        className="grid gap-4 border-2 border-black bg-paper p-4 lg:grid-cols-[1fr_auto] lg:items-center"
                                    >
                                        <div>
                                            <div className="flex flex-wrap items-center gap-3">
                                                <h3 className="font-display text-2xl font-bold uppercase">
                                                    {rider.name}
                                                </h3>
                                                <ApprovalBadge
                                                    status={
                                                        rider.approval_status
                                                    }
                                                />
                                            </div>
                                            <p className="mt-2 text-sm">
                                                {rider.email} ·{" "}
                                                {rider.mobile_number ||
                                                    "No mobile"}{" "}
                                                · ID{" "}
                                                {rider.employee_id ||
                                                    "not supplied"}
                                            </p>
                                            <p className="mt-2 font-mono text-[9px] uppercase tracking-wider text-black/60">
                                                Admin review required / consent{" "}
                                                {rider.privacy_consent_at
                                                    ? "recorded"
                                                    : "missing"}
                                            </p>
                                        </div>
                                        <div className="grid grid-cols-2 gap-2">
                                            <Button
                                                variant="success"
                                                onClick={() => approve(rider)}
                                            >
                                                <UserCheck className="h-4 w-4" />
                                                Approve
                                            </Button>
                                            <Button
                                                variant="danger"
                                                onClick={() => reject(rider)}
                                            >
                                                <ShieldX className="h-4 w-4" />
                                                Reject
                                            </Button>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        </section>
                    )}
                    <section className="p-5 sm:p-7">
                        <SectionCode>Live roster</SectionCode>
                        <h2 className="mt-2 border-b-4 border-black pb-5 text-3xl font-black uppercase">
                            Availability board
                        </h2>
                        {approved.length ? (
                            <div className="mt-5 grid md:grid-cols-2 2xl:grid-cols-3">
                                {approved.map((rider) => {
                                    const location = rider.rider_locations?.[0];
                                    const onDuty = Boolean(rider.current_shift);
                                    return (
                                        <article
                                            key={rider.id}
                                            className="border-2 border-black p-5 md:-ml-0.5 md:-mt-0.5"
                                        >
                                            <div className="flex items-start justify-between">
                                                <div
                                                    className={`flex h-12 w-12 items-center justify-center border-2 border-black ${onDuty ? "bg-signal" : "bg-muted"}`}
                                                >
                                                    <Bike className="h-6 w-6" />
                                                </div>
                                                <ApprovalBadge
                                                    status={
                                                        rider.approval_status
                                                    }
                                                />
                                            </div>
                                            <h3 className="mt-6 text-2xl font-black uppercase">
                                                {rider.name}
                                            </h3>
                                            <p className="mt-1 text-sm">
                                                {rider.email}
                                            </p>
                                            <div className="mt-5 grid grid-cols-2 border-2 border-black text-center">
                                                <div className="border-r-2 border-black p-3">
                                                    <p className="swiss-label">
                                                        Queue
                                                    </p>
                                                    <p className="mt-2 text-2xl font-black tabular-nums">
                                                        {
                                                            rider.active_deliveries_count
                                                        }
                                                    </p>
                                                </div>
                                                <div className="p-3">
                                                    <p className="swiss-label">
                                                        Shift
                                                    </p>
                                                    <p className="mt-3 text-xs font-bold uppercase">
                                                        {onDuty
                                                            ? "On duty"
                                                            : "Off duty"}
                                                    </p>
                                                </div>
                                            </div>
                                            {onDuty && (
                                                <p className="mt-4 flex items-center gap-2 text-xs">
                                                    <Clock3 className="h-4 w-4" />
                                                    Since{" "}
                                                    {new Date(
                                                        rider.current_shift
                                                            .clocked_in_at,
                                                    ).toLocaleTimeString([], {
                                                        hour: "2-digit",
                                                        minute: "2-digit",
                                                    })}
                                                </p>
                                            )}
                                            <p className="mt-3 flex items-center gap-2 text-xs">
                                                <Radio className="h-4 w-4" />
                                                {location
                                                    ? `${location.latitude}, ${location.longitude}`
                                                    : "No GPS sample"}
                                            </p>
                                            <div className="mt-5 grid grid-cols-2 gap-2">
                                                <Button
                                                    variant="signal"
                                                    onClick={() => edit(rider)}
                                                >
                                                    <Pencil className="h-4 w-4" />
                                                    Edit
                                                </Button>
                                                <Button
                                                    variant="warning"
                                                    onClick={() =>
                                                        setPendingSuspension(
                                                            rider,
                                                        )
                                                    }
                                                >
                                                    <Ban className="h-4 w-4" />
                                                    Suspend
                                                </Button>
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="mt-5">
                                <EmptyState
                                    icon={Bike}
                                    title="No approved field managers"
                                    description="Approve a mobile registration or create an account directly."
                                />
                            </div>
                        )}
                    </section>
                </div>
            </div>
            <Modal
                show={Boolean(pendingSuspension)}
                maxWidth="md"
                closeable={!suspensionProcessing}
                onClose={closeSuspensionModal}
            >
                <div className="border-b-4 border-black bg-failure p-5 text-white sm:p-6">
                    <p className="font-mono text-[9px] font-bold uppercase tracking-[0.2em]">
                        Access control / Suspension
                    </p>
                    <DialogTitle
                        as="h2"
                        className="mt-2 font-display text-3xl font-bold uppercase leading-none"
                    >
                        Suspend field manager?
                    </DialogTitle>
                </div>
                <div className="p-5 sm:p-6">
                    <p className="text-base leading-7">
                        Suspend <strong>{pendingSuspension?.name}</strong>? This
                        immediately revokes their mobile access and marks them
                        unavailable.
                    </p>
                    <div className="mt-6 grid gap-2 sm:grid-cols-2">
                        <Button
                            variant="secondary"
                            disabled={suspensionProcessing}
                            onClick={closeSuspensionModal}
                        >
                            <X className="h-4 w-4" />
                            Cancel
                        </Button>
                        <Button
                            variant="danger"
                            disabled={suspensionProcessing}
                            onClick={suspend}
                        >
                            <Ban className="h-4 w-4" />
                            {suspensionProcessing
                                ? "Suspending…"
                                : "Suspend field manager"}
                        </Button>
                    </div>
                </div>
            </Modal>
        </AuthenticatedLayout>
    );
}
