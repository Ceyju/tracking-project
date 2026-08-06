import ApplicationLogo from "@/Components/ApplicationLogo";
import Button from "@/Components/Button";
import OperationsMap from "@/Components/OperationsMap";
import { SectionCode, StatusTag } from "@/Components/Swiss";
import { Head, Link } from "@inertiajs/react";
import { ArrowLeft, Camera, Check, FileText, MapPin } from "lucide-react";

export default function TrackingShow({ tracking }) {
    const point = tracking.latest_location;
    const markers = point
        ? [
              {
                  id: "rider",
                  latitude: point.latitude,
                  longitude: point.longitude,
                  status: tracking.status,
                  label: tracking.tracking_number,
                  detail: "Latest active delivery position",
              },
          ]
        : [];
    return (
        <main className="min-h-screen bg-white text-black">
            <Head title={`Tracking ${tracking.tracking_number}`} />
            <header className="flex min-h-20 items-center justify-between border-b-4 border-black px-5 sm:px-8">
                <Link href="/" className="flex items-center gap-3">
                    <ApplicationLogo className="h-10 w-10" />
                    <span className="text-xl font-black uppercase">MK/GEO</span>
                </Link>
                <Button
                    as={Link}
                    href={route("tracking.lookup")}
                    variant="secondary"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Track another
                </Button>
            </header>
            <section className="grid border-b-4 border-black lg:grid-cols-12">
                <div className="swiss-grid-pattern border-b-4 border-black p-6 sm:p-10 lg:col-span-8 lg:border-b-0 lg:border-r-4">
                    <SectionCode>Public custody record</SectionCode>
                    <h1 className="mt-8 break-all text-5xl font-black uppercase leading-[0.86] tracking-[-0.06em] sm:text-7xl xl:text-8xl">
                        {tracking.tracking_number}
                    </h1>
                    <div className="mt-8">
                        <StatusTag status={tracking.status} />
                    </div>
                </div>
                <div className="grid grid-cols-2 lg:col-span-4">
                    <div className="border-r-2 border-black p-5">
                        <SectionCode>Campaign</SectionCode>
                        <p className="mt-5 font-bold">{tracking.campaign}</p>
                    </div>
                    <div className="p-5">
                        <SectionCode>Account</SectionCode>
                        <p className="mt-5 font-black tabular-nums">
                            {tracking.account_number}
                        </p>
                    </div>
                </div>
            </section>
            <div className="grid lg:grid-cols-12">
                <section className="border-b-4 border-black p-5 sm:p-8 lg:col-span-7 lg:border-b-0 lg:border-r-4">
                    <SectionCode>Delivery / Manifest</SectionCode>
                    <h2 className="mt-2 text-3xl font-black uppercase">
                        {tracking.client_name}
                    </h2>
                    <p className="mt-5 flex max-w-xl gap-3 border-l-4 border-signal pl-4 leading-7">
                        <MapPin className="mt-1 h-5 w-5 shrink-0" />
                        {tracking.address}
                    </p>
                    <div className="mt-8 border-2 border-black">
                        {tracking.items?.map((item, index) => (
                            <div
                                key={item.id}
                                className="grid grid-cols-[48px_1fr_64px] border-b-2 border-black last:border-b-0"
                            >
                                <span className="flex items-center justify-center border-r-2 font-black">
                                    {index + 1}
                                </span>
                                <span className="p-4 font-bold">
                                    {item.name}
                                </span>
                                <span className="flex items-center justify-center border-l-2 font-black">
                                    ×{item.quantity}
                                </span>
                            </div>
                        ))}
                    </div>
                    <div className="mt-9">
                        <SectionCode>Custody timeline</SectionCode>
                        <div className="relative mt-4 before:absolute before:bottom-4 before:left-[13px] before:top-4 before:w-1 before:bg-signal">
                            {tracking.events.map((event) => (
                                <div
                                    key={event.id}
                                    className="relative grid grid-cols-[28px_1fr] gap-4 pb-5"
                                >
                                    <span className="z-10 flex h-7 w-7 items-center justify-center border-2 border-black bg-white">
                                        <Check className="h-4 w-4" />
                                    </span>
                                    <div className="border-2 border-black p-4">
                                        <StatusTag status={event.status} />
                                        <p className="mt-3 font-bold">
                                            {event.label}
                                        </p>
                                        <p className="mt-1 text-xs tabular-nums">
                                            {event.created_at}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
                <aside className="p-5 sm:p-8 lg:col-span-5">
                    <SectionCode>Active location</SectionCode>
                    <h2 className="mt-2 text-3xl font-black uppercase">
                        Field position
                    </h2>
                    {point ? (
                        <OperationsMap
                            className="mt-5 h-80"
                            markers={markers}
                            selectedId="rider"
                            center={[point.latitude, point.longitude]}
                            zoom={14}
                        />
                    ) : (
                        <div className="swiss-diagonal mt-5 flex h-64 items-end border-2 border-black p-5">
                            <p className="font-bold">
                                Live position appears only while the delivery is
                                active.
                            </p>
                        </div>
                    )}
                    {tracking.proofs?.length > 0 && (
                        <div className="mt-8">
                            <SectionCode>Completion evidence</SectionCode>
                            {tracking.proofs.map((proof) => (
                                <article
                                    key={proof.id}
                                    className="mt-4 border-2 border-black"
                                >
                                    <img
                                        src={proof.url}
                                        alt={`Delivery proof for ${tracking.tracking_number}`}
                                        className="aspect-[4/3] w-full border-b-2 border-black object-cover"
                                    />
                                    <div className="p-4">
                                        <p className="swiss-label">
                                            Received by
                                        </p>
                                        <p className="mt-2 font-black uppercase">
                                            {proof.recipient_name ||
                                                "Recipient"}
                                        </p>
                                        {proof.signature_url && (
                                            <img
                                                src={proof.signature_url}
                                                alt="Recipient signature"
                                                className="mt-4 h-24 w-full border-2 border-black object-contain"
                                            />
                                        )}
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}
                </aside>
            </div>
        </main>
    );
}
