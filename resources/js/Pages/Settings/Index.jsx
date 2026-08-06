import Button from "@/Components/Button";
import InputError from "@/Components/InputError";
import OperationsMap from "@/Components/OperationsMap";
import TextInput from "@/Components/TextInput";
import { PageHeader, SectionCode } from "@/Components/Swiss";
import AuthenticatedLayout from "@/Layouts/AuthenticatedLayout";
import { Head, useForm, usePage } from "@inertiajs/react";
import { Save, Settings } from "lucide-react";

function Field({ label, error, children, description }) {
    return (
        <label className="block">
            <span className="swiss-label">{label}</span>
            {description && (
                <span className="mt-1 block text-xs leading-5">
                    {description}
                </span>
            )}
            <div className="mt-2">{children}</div>
            <InputError message={error} className="mt-2" />
        </label>
    );
}

export default function SettingsIndex({ settings }) {
    const { flash = {} } = usePage().props;
    const { data, setData, patch, processing, errors } = useForm({
        ...settings,
        mock_mode: Boolean(settings.mock_mode),
    });
    const submit = (event) => {
        event.preventDefault();
        patch(route("settings.update"), { preserveScroll: true });
    };
    return (
        <AuthenticatedLayout header="Settings" code="OPS/06">
            <Head title="Settings" />
            <PageHeader
                code="OPS/06 — SYSTEM"
                title="Settings"
                description="Configure the office origin, map provider, tracking freshness, retention, and local demonstration controls."
                meta="Administrator only"
            />
            {flash.success && (
                <div className="border-b-4 border-black bg-green-50 p-4 font-bold text-green-900">
                    {flash.success}
                </div>
            )}
            <form onSubmit={submit} className="grid lg:grid-cols-12">
                <section className="border-b-4 border-black p-5 sm:p-7 lg:col-span-7 lg:border-b-0 lg:border-r-4">
                    <SectionCode>Origin / Map</SectionCode>
                    <h2 className="mt-2 text-3xl font-black uppercase">
                        Office coordinates
                    </h2>
                    <div className="mt-7 grid gap-5">
                        <Field label="Office name" error={errors.office_name}>
                            <TextInput
                                value={data.office_name}
                                onChange={(e) =>
                                    setData("office_name", e.target.value)
                                }
                            />
                        </Field>
                        <Field
                            label="Office address"
                            error={errors.office_address}
                        >
                            <TextInput
                                value={data.office_address}
                                onChange={(e) =>
                                    setData("office_address", e.target.value)
                                }
                            />
                        </Field>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field
                                label="Latitude"
                                error={errors.office_latitude}
                            >
                                <TextInput
                                    type="number"
                                    step="any"
                                    value={data.office_latitude}
                                    onChange={(e) =>
                                        setData(
                                            "office_latitude",
                                            e.target.value,
                                        )
                                    }
                                />
                            </Field>
                            <Field
                                label="Longitude"
                                error={errors.office_longitude}
                            >
                                <TextInput
                                    type="number"
                                    step="any"
                                    value={data.office_longitude}
                                    onChange={(e) =>
                                        setData(
                                            "office_longitude",
                                            e.target.value,
                                        )
                                    }
                                />
                            </Field>
                        </div>
                        <OperationsMap
                            className="h-80"
                            center={[
                                data.office_latitude,
                                data.office_longitude,
                            ]}
                            zoom={14}
                            tileUrl={data.tile_url}
                            attribution={data.tile_attribution}
                            editablePin={{
                                latitude: data.office_latitude,
                                longitude: data.office_longitude,
                            }}
                            onPinChange={(point) =>
                                setData({
                                    ...data,
                                    office_latitude: point.latitude,
                                    office_longitude: point.longitude,
                                })
                            }
                        />
                        <Field
                            label="Tile URL"
                            error={errors.tile_url}
                            description="Keep the provider configurable and preserve attribution."
                        >
                            <TextInput
                                value={data.tile_url}
                                onChange={(e) =>
                                    setData("tile_url", e.target.value)
                                }
                            />
                        </Field>
                        <Field
                            label="Attribution"
                            error={errors.tile_attribution}
                        >
                            <TextInput
                                value={data.tile_attribution}
                                onChange={(e) =>
                                    setData("tile_attribution", e.target.value)
                                }
                            />
                        </Field>
                    </div>
                </section>
                <section className="swiss-dots p-5 sm:p-7 lg:col-span-5">
                    <SectionCode>Tracking policy</SectionCode>
                    <h2 className="mt-2 text-3xl font-black uppercase">
                        Freshness and retention
                    </h2>
                    <div className="mt-7 space-y-5 bg-white p-5 border-2 border-black">
                        <Field
                            label="Polling interval / seconds"
                            error={errors.poll_seconds}
                        >
                            <TextInput
                                type="number"
                                value={data.poll_seconds}
                                onChange={(e) =>
                                    setData("poll_seconds", e.target.value)
                                }
                            />
                        </Field>
                        <Field
                            label="Stale after / seconds"
                            error={errors.stale_seconds}
                        >
                            <TextInput
                                type="number"
                                value={data.stale_seconds}
                                onChange={(e) =>
                                    setData("stale_seconds", e.target.value)
                                }
                            />
                        </Field>
                        <Field
                            label="Offline after / seconds"
                            error={errors.offline_seconds}
                        >
                            <TextInput
                                type="number"
                                value={data.offline_seconds}
                                onChange={(e) =>
                                    setData("offline_seconds", e.target.value)
                                }
                            />
                        </Field>
                        <Field
                            label="GPS retention / days"
                            error={errors.location_retention_days}
                        >
                            <TextInput
                                type="number"
                                value={data.location_retention_days}
                                onChange={(e) =>
                                    setData(
                                        "location_retention_days",
                                        e.target.value,
                                    )
                                }
                            />
                        </Field>
                        <label className="flex min-h-14 items-center gap-3 border-2 border-black p-3">
                            <input
                                type="checkbox"
                                checked={data.mock_mode}
                                onChange={(e) =>
                                    setData("mock_mode", e.target.checked)
                                }
                                className="h-5 w-5 border-2 border-black text-signal focus:ring-0"
                            />
                            <span>
                                <span className="swiss-label block">
                                    Local simulator
                                </span>
                                <span className="text-xs">
                                    Visible only in local and testing
                                    environments.
                                </span>
                            </span>
                        </label>
                        <Button
                            type="submit"
                            disabled={processing}
                            className="w-full"
                        >
                            <Save className="h-4 w-4" />
                            Save settings
                        </Button>
                    </div>
                </section>
            </form>
        </AuthenticatedLayout>
    );
}
