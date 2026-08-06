import ApplicationLogo from "@/Components/ApplicationLogo";
import Button from "@/Components/Button";
import InputError from "@/Components/InputError";
import TextInput from "@/Components/TextInput";
import { Head, Link, useForm } from "@inertiajs/react";
import { ArrowRight, Radio, Search } from "lucide-react";

export default function TrackingLookup() {
    const { data, setData, post, processing, errors } = useForm({
        tracking_number: "",
    });
    const submit = (event) => {
        event.preventDefault();
        post(route("tracking.search"));
    };
    return (
        <main className="console-shell min-h-screen p-2 text-black sm:p-4">
            <Head title="Track a delivery" />
            <div className="console-screen min-h-[calc(100vh-1rem)] overflow-hidden bg-paper">
                <header className="flex h-20 items-center justify-between border-b-2 border-black bg-paper px-5 sm:px-8">
                    <Link href="/" className="flex items-center gap-3">
                        <ApplicationLogo className="h-10 w-10" />
                        <span>
                            <strong className="block font-display text-2xl uppercase">
                                MK/GEO
                            </strong>
                            <span className="font-mono text-[8px] uppercase tracking-widest">
                                Public network
                            </span>
                        </span>
                    </Link>
                    <span className="swiss-label">Public tracking</span>
                </header>
                <div className="grid min-h-[calc(100vh-100px)] lg:grid-cols-12">
                    <section className="map-grid-pattern flex flex-col justify-between border-b border-console-line p-6 text-paper sm:p-10 lg:col-span-7 lg:border-b-0 lg:border-r">
                        <p className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[.2em] text-signal">
                            <Radio className="h-4 w-4" />
                            Custody lookup / Available 24 hours
                        </p>
                        <h1 className="my-16 font-display text-7xl font-bold uppercase leading-[0.8] sm:text-8xl xl:text-[10rem]">
                            Track
                            <br />
                            <span className="text-signal">the file.</span>
                        </h1>
                        <p className="max-w-xl border-l-2 border-amber pl-4 text-base leading-7 text-paper/75">
                            Enter the tracking number supplied by dispatch to
                            see delivery status, custody history, and the latest
                            available field manager position.
                        </p>
                    </section>
                    <section className="flex items-center bg-paper p-5 sm:p-10 lg:col-span-5">
                        <form
                            onSubmit={submit}
                            className="dossier w-full overflow-hidden"
                        >
                            <div className="panel-heading">
                                <span>Custody locator</span>
                                <Search className="h-5 w-5" />
                            </div>
                            <div className="p-6 sm:p-8">
                                <p className="swiss-label">Tracking number</p>
                                <h2 className="mt-2 font-display text-4xl font-bold uppercase">
                                    Locate delivery
                                </h2>
                                <label className="mt-8 block">
                                    <span className="sr-only">
                                        Tracking number
                                    </span>
                                    <TextInput
                                        value={data.tracking_number}
                                        onChange={(e) =>
                                            setData(
                                                "tracking_number",
                                                e.target.value.toUpperCase(),
                                            )
                                        }
                                        placeholder="TRK-260716-XXXXXX"
                                        className="font-mono font-semibold uppercase tabular-nums"
                                        autoFocus
                                    />
                                    <InputError
                                        message={errors.tracking_number}
                                        className="mt-3"
                                    />
                                </label>
                                <Button
                                    type="submit"
                                    disabled={processing}
                                    className="mt-5 w-full"
                                >
                                    {processing
                                        ? "Locating…"
                                        : "Track delivery"}{" "}
                                    <ArrowRight className="h-4 w-4" />
                                </Button>
                            </div>
                        </form>
                    </section>
                </div>
            </div>
        </main>
    );
}
