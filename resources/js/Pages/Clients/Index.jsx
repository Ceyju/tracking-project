import Button from "@/Components/Button";
import InputError from "@/Components/InputError";
import OperationsMap from "@/Components/OperationsMap";
import TextInput from "@/Components/TextInput";
import { EmptyState, PageHeader, SectionCode } from "@/Components/Swiss";
import AuthenticatedLayout from "@/Layouts/AuthenticatedLayout";
import { Head, router, useForm, usePage } from "@inertiajs/react";
import {
    Building2,
    MapPin,
    Pencil,
    Plus,
    Search,
    Trash2,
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

export default function ClientsIndex({ clients = [] }) {
    const { flash = {} } = usePage().props;
    const [editing, setEditing] = useState(null);
    const [query, setQuery] = useState("");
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
        account_number: "",
        contact_name: "",
        contact_email: "",
        contact_phone: "",
        address: "",
        latitude: 14.5995,
        longitude: 120.9842,
        notes: "",
        is_active: true,
    });
    const visible = useMemo(
        () =>
            clients.filter(
                (client) =>
                    !query ||
                    [
                        client.name,
                        client.account_number,
                        client.address,
                        client.contact_name,
                    ]
                        .filter(Boolean)
                        .join(" ")
                        .toLowerCase()
                        .includes(query.toLowerCase()),
            ),
        [clients, query],
    );
    const clear = () => {
        setEditing(null);
        clearErrors();
        reset();
    };
    const edit = (client) => {
        setEditing(client);
        setData({
            name: client.name,
            account_number: client.account_number ?? "",
            contact_name: client.contact_name ?? "",
            contact_email: client.contact_email ?? "",
            contact_phone: client.contact_phone ?? "",
            address: client.address,
            latitude: client.latitude ?? 14.5995,
            longitude: client.longitude ?? 120.9842,
            notes: client.notes ?? "",
            is_active: client.is_active,
        });
    };
    const submit = (event) => {
        event.preventDefault();
        const options = { preserveScroll: true, onSuccess: clear };
        editing
            ? patch(route("clients.update", editing.id), options)
            : post(route("clients.store"), options);
    };

    return (
        <AuthenticatedLayout header="Clients" code="OPS/03">
            <Head title="Clients" />
            <PageHeader
                code="OPS/03 — DESTINATIONS"
                title="Clients"
                description="Maintain client destinations and confirm each delivery point directly on the operational map."
                meta={`${clients.length} client records`}
            />
            {flash.success && (
                <div className="border-b-4 border-black bg-green-50 p-4 font-bold text-green-900">
                    {flash.success}
                </div>
            )}
            <div className="grid xl:grid-cols-[440px_1fr]">
                <section className="border-b-4 border-black p-5 sm:p-7 xl:border-b-0 xl:border-r-4">
                    <div className="flex justify-between">
                        <div>
                            <SectionCode>
                                {editing
                                    ? "Edit destination"
                                    : "New destination"}
                            </SectionCode>
                            <h2 className="mt-2 text-3xl font-black uppercase">
                                Client record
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
                    <form onSubmit={submit} className="mt-7 space-y-5">
                        <Field label="Client name" error={errors.name}>
                            <TextInput
                                value={data.name}
                                onChange={(e) =>
                                    setData("name", e.target.value)
                                }
                                required
                            />
                        </Field>
                        <Field
                            label="Account reference"
                            error={errors.account_number}
                        >
                            <TextInput
                                value={data.account_number}
                                onChange={(e) =>
                                    setData("account_number", e.target.value)
                                }
                            />
                        </Field>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field
                                label="Contact name"
                                error={errors.contact_name}
                            >
                                <TextInput
                                    value={data.contact_name}
                                    onChange={(e) =>
                                        setData("contact_name", e.target.value)
                                    }
                                />
                            </Field>
                            <Field
                                label="Telephone"
                                error={errors.contact_phone}
                            >
                                <TextInput
                                    value={data.contact_phone}
                                    onChange={(e) =>
                                        setData("contact_phone", e.target.value)
                                    }
                                />
                            </Field>
                        </div>
                        <Field label="Email" error={errors.contact_email}>
                            <TextInput
                                type="email"
                                value={data.contact_email}
                                onChange={(e) =>
                                    setData("contact_email", e.target.value)
                                }
                            />
                        </Field>
                        <Field label="Delivery address" error={errors.address}>
                            <textarea
                                className={`${inputClass} min-h-24`}
                                value={data.address}
                                onChange={(e) =>
                                    setData("address", e.target.value)
                                }
                                required
                            />
                        </Field>
                        <div>
                            <div className="mb-2 flex items-center justify-between">
                                <span className="swiss-label">Map pin</span>
                                <span className="text-xs tabular-nums">
                                    {Number(data.latitude).toFixed(5)},{" "}
                                    {Number(data.longitude).toFixed(5)}
                                </span>
                            </div>
                            <OperationsMap
                                className="h-64"
                                center={[data.latitude, data.longitude]}
                                zoom={14}
                                editablePin={{
                                    latitude: data.latitude,
                                    longitude: data.longitude,
                                }}
                                onPinChange={(point) =>
                                    setData({ ...data, ...point })
                                }
                            />
                        </div>
                        <label className="flex min-h-11 items-center gap-3 border-2 border-black px-3">
                            <input
                                type="checkbox"
                                checked={data.is_active}
                                onChange={(e) =>
                                    setData("is_active", e.target.checked)
                                }
                                className="h-5 w-5 border-2 border-black text-signal focus:ring-0"
                            />
                            <span className="swiss-label">Active client</span>
                        </label>
                        <Button
                            type="submit"
                            disabled={processing}
                            className="w-full"
                        >
                            <Plus className="h-4 w-4" />
                            {editing ? "Save client" : "Add client"}
                        </Button>
                    </form>
                </section>
                <section className="p-5 sm:p-7">
                    <div className="flex flex-col gap-4 border-b-4 border-black pb-5 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                            <SectionCode>Destination register</SectionCode>
                            <h2 className="mt-2 text-3xl font-black uppercase">
                                All clients
                            </h2>
                        </div>
                        <label className="flex min-h-11 items-center border-2 border-black px-3 sm:w-72">
                            <Search className="mr-2 h-4 w-4" />
                            <span className="sr-only">Search clients</span>
                            <input
                                className="w-full border-0 p-0 focus:ring-0"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="Search clients"
                            />
                        </label>
                    </div>
                    {visible.length ? (
                        <div className="mt-5 grid md:grid-cols-2 2xl:grid-cols-3">
                            {visible.map((client) => (
                                <article
                                    key={client.id}
                                    className="group border-2 border-black p-5 md:-ml-0.5 md:-mt-0.5"
                                >
                                    <div className="flex justify-between">
                                        <div className="flex h-11 w-11 items-center justify-center border-2 border-black group-hover:bg-signal">
                                            <Building2 className="h-5 w-5" />
                                        </div>
                                        <span className="swiss-label">
                                            {client.is_active
                                                ? "Active"
                                                : "Inactive"}
                                        </span>
                                    </div>
                                    <h3 className="mt-8 text-2xl font-black uppercase tracking-tight">
                                        {client.name}
                                    </h3>
                                    <p className="mt-3 flex gap-2 text-sm leading-6">
                                        <MapPin className="mt-1 h-4 w-4 shrink-0" />
                                        {client.address}
                                    </p>
                                    <div className="mt-6 border-t-2 border-black pt-4 text-xs font-bold uppercase tracking-wider">
                                        <p>
                                            {client.deliveries_count} delivery
                                            records
                                        </p>
                                        <p className="mt-1">
                                            {client.contact_name ||
                                                "No contact set"}
                                        </p>
                                    </div>
                                    <div className="mt-5 flex gap-2">
                                        <Button
                                            variant="secondary"
                                            className="flex-1"
                                            onClick={() => edit(client)}
                                        >
                                            <Pencil className="h-4 w-4" />
                                            Edit
                                        </Button>
                                        {client.deliveries_count === 0 && (
                                            <Button
                                                variant="icon"
                                                onClick={() =>
                                                    window.confirm(
                                                        `Delete ${client.name}?`,
                                                    ) &&
                                                    router.delete(
                                                        route(
                                                            "clients.destroy",
                                                            client.id,
                                                        ),
                                                        {
                                                            preserveScroll: true,
                                                        },
                                                    )
                                                }
                                                aria-label={`Delete ${client.name}`}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        )}
                                    </div>
                                </article>
                            ))}
                        </div>
                    ) : (
                        <div className="mt-5">
                            <EmptyState
                                icon={Building2}
                                title="No clients found"
                                description="Add a client record or change the search."
                            />
                        </div>
                    )}
                </section>
            </div>
        </AuthenticatedLayout>
    );
}
