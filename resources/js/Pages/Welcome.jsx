import ApplicationLogo from "@/Components/ApplicationLogo";
import Button from "@/Components/Button";
import { Head, Link } from "@inertiajs/react";
import {
    ArrowRight,
    FileCheck2,
    MapPinned,
    Radio,
    Route,
    ShieldCheck,
} from "lucide-react";

export default function Welcome({ canLogin }) {
    const methods = [
        [
            Route,
            "Dispatch",
            "Offer a custody run to an available field manager.",
        ],
        [MapPinned, "Track", "See field position and custody state together."],
        [
            FileCheck2,
            "Confirm",
            "Retain recipient, timestamp, signature, and proof.",
        ],
    ];
    return (
        <main className="console-shell min-h-screen p-2 text-paper sm:p-4">
            <Head title="MK Geo" />
            <div className="console-screen overflow-hidden">
                <header className="flex min-h-16 flex-wrap items-center justify-between border-b border-console-line bg-console px-4 sm:px-6">
                    <div className="flex items-center gap-3">
                        <ApplicationLogo className="h-10 w-10" />
                        <span>
                            <strong className="block font-display text-2xl uppercase tracking-wide">
                                MK/GEO
                            </strong>
                            <span className="block font-mono text-[8px] uppercase tracking-[.2em] text-signal">
                                File custody network
                            </span>
                        </span>
                    </div>
                    <nav className="flex min-h-14 items-center gap-2">
                        {canLogin && (
                            <Button
                                as={Link}
                                href={route("login")}
                                variant="quiet"
                            >
                                Admin login
                            </Button>
                        )}
                        <Button as={Link} href={route("tracking.lookup")}>
                            Track file <ArrowRight className="h-4 w-4" />
                        </Button>
                    </nav>
                </header>
                <section className="grid lg:grid-cols-12">
                    <div className="map-grid-pattern relative flex min-h-[70vh] flex-col justify-between overflow-hidden border-b border-console-line p-6 sm:p-10 lg:col-span-8 lg:border-b-0 lg:border-r">
                        <div
                            className="absolute inset-8 border border-console-line/50"
                            aria-hidden="true"
                        >
                            <div className="absolute left-[20%] top-[22%] h-3 w-3 rotate-45 bg-signal" />
                            <div className="absolute bottom-[25%] right-[23%] h-3 w-3 rotate-45 bg-amber" />
                            <svg
                                className="absolute inset-0 h-full w-full opacity-35"
                                viewBox="0 0 800 480"
                                fill="none"
                            >
                                <path
                                    d="M40 390C180 360 175 170 330 205S510 380 760 105"
                                    stroke="#22B8CB"
                                    strokeWidth="3"
                                    strokeDasharray="9 12"
                                />
                                <circle
                                    cx="330"
                                    cy="205"
                                    r="58"
                                    stroke="#D4942F"
                                />
                                <circle
                                    cx="330"
                                    cy="205"
                                    r="82"
                                    stroke="#567A73"
                                />
                            </svg>
                        </div>
                        <p className="relative z-10 flex items-center gap-2 font-mono text-[9px] uppercase tracking-[.2em] text-signal">
                            <Radio className="h-4 w-4" />
                            Dispatch / Track / Confirm
                        </p>
                        <div className="relative z-10 my-20">
                            <h1 className="font-display text-7xl font-bold uppercase leading-[0.76] tracking-[-.025em] sm:text-8xl lg:text-[9rem] xl:text-[11rem]">
                                dispatch
                                <br />
                                <span className="text-signal">network</span>
                            </h1>
                            <p className="mt-8 max-w-xl border-l-2 border-amber pl-4 text-base leading-7 text-paper/80">
                                A precise operational record from office pickup
                                to client signature, mapped in one custody
                                network.
                            </p>
                        </div>
                        <p className="relative z-10 font-mono text-[8px] uppercase tracking-[.2em] text-paper/50">
                            Manila field operations / Secure public tracking
                        </p>
                    </div>
                    <div className="grid bg-paper text-black lg:col-span-4 lg:grid-rows-3">
                        {methods.map(([Icon, title, text], index) => (
                            <article
                                key={title}
                                className="border-b-2 border-black p-6 last:border-b-0"
                            >
                                <div className="flex items-start justify-between">
                                    <Icon className="h-7 w-7" />
                                    <span className="font-mono text-[9px] uppercase tracking-widest">
                                        0{index + 1}
                                    </span>
                                </div>
                                <h2 className="mt-8 font-display text-4xl font-bold uppercase">
                                    {title}
                                </h2>
                                <p className="mt-2 max-w-sm text-sm leading-6 text-black/70">
                                    {text}
                                </p>
                            </article>
                        ))}
                    </div>
                </section>
                <section className="grid border-t border-console-line bg-console-raised md:grid-cols-3">
                    {[
                        [ShieldCheck, "Private by design"],
                        [MapPinned, "Operational mapping"],
                        [FileCheck2, "Proof retained"],
                    ].map(([Icon, title]) => (
                        <div
                            key={title}
                            className="flex items-center gap-3 border-b border-console-line p-4 last:border-b-0 md:border-b-0 md:border-r md:last:border-r-0"
                        >
                            <Icon className="h-5 w-5 text-signal" />
                            <span className="font-mono text-[9px] uppercase tracking-[.15em]">
                                {title}
                            </span>
                        </div>
                    ))}
                </section>
            </div>
        </main>
    );
}
