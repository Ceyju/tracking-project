import Button from "@/Components/Button";
import {
    EmptyState,
    MetricBlock,
    PageHeader,
    SectionCode,
    StatusTag,
} from "@/Components/Swiss";
import AuthenticatedLayout from "@/Layouts/AuthenticatedLayout";
import { Head, Link, router } from "@inertiajs/react";
import { BarChart3, Download } from "lucide-react";
import {
    Bar,
    BarChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

export default function ReportsIndex({
    filters,
    summary,
    byStatus = [],
    records = [],
}) {
    const apply = (event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        router.get(route("reports.index"), Object.fromEntries(form), {
            preserveState: true,
        });
    };
    return (
        <AuthenticatedLayout
            header="Reports"
            code="OPS/05"
            action={
                <div className="flex gap-2">
                    <Button as="a" href={route("reports.csv", filters)}>
                        <Download className="h-4 w-4" />
                        CSV
                    </Button>
                    <Button
                        as="a"
                        href={route("reports.pdf", filters)}
                        variant="secondary"
                    >
                        <Download className="h-4 w-4" />
                        PDF
                    </Button>
                </div>
            }
        >
            <Head title="Reports" />
            <PageHeader
                code="OPS/05 — PERFORMANCE"
                title="Reports"
                description="Measure delivery outcomes and inspect the underlying custody records without hiding the data behind decorative charts."
                meta={`${filters.from} / ${filters.to}`}
            />
            <div className="grid grid-cols-2 border-b-4 border-black lg:grid-cols-4">
                <MetricBlock label="Total" value={summary.total} />
                <MetricBlock label="Delivered" value={summary.delivered} />
                <MetricBlock
                    label="Active"
                    value={summary.active}
                    tone="dark"
                />
                <MetricBlock
                    label="Failed"
                    value={summary.failed}
                    tone={summary.failed ? "signal" : "default"}
                />
            </div>
            <div className="grid lg:grid-cols-12">
                <section className="border-b-4 border-black p-5 sm:p-7 lg:col-span-8 lg:border-b-0 lg:border-r-4">
                    <div className="flex flex-col gap-4 border-b-4 border-black pb-5 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                            <SectionCode>Status distribution</SectionCode>
                            <h2 className="mt-2 text-3xl font-black uppercase">
                                Delivery outcomes
                            </h2>
                        </div>
                        <form
                            onSubmit={apply}
                            className="grid grid-cols-[1fr_1fr_auto] gap-2"
                        >
                            <label>
                                <span className="swiss-label">From</span>
                                <input
                                    name="from"
                                    type="date"
                                    defaultValue={filters.from}
                                    className="mt-1 min-h-11 border-2 border-black text-sm focus:border-signal focus:ring-0"
                                />
                            </label>
                            <label>
                                <span className="swiss-label">To</span>
                                <input
                                    name="to"
                                    type="date"
                                    defaultValue={filters.to}
                                    className="mt-1 min-h-11 border-2 border-black text-sm focus:border-signal focus:ring-0"
                                />
                            </label>
                            <Button type="submit" className="self-end">
                                Apply
                            </Button>
                        </form>
                    </div>
                    <div
                        className="mt-6 h-80 border-2 border-black p-4"
                        aria-label="Bar chart of deliveries by status"
                    >
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={byStatus}>
                                <CartesianGrid
                                    stroke="#d0d0d0"
                                    vertical={false}
                                />
                                <XAxis
                                    dataKey="status"
                                    tick={{ fontSize: 10, fontWeight: 700 }}
                                />
                                <YAxis
                                    allowDecimals={false}
                                    tick={{ fontSize: 10 }}
                                />
                                <Tooltip
                                    contentStyle={{
                                        border: "2px solid #000",
                                        borderRadius: 0,
                                    }}
                                />
                                <Bar dataKey="count" fill="#000000" />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="sr-only">
                        <h3>Delivery status totals</h3>
                        <ul>
                            {byStatus.map((item) => (
                                <li key={item.status}>
                                    {item.status}: {item.count}
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>
                <aside className="swiss-diagonal p-5 sm:p-7 lg:col-span-4">
                    <SectionCode>Interpretation</SectionCode>
                    <h2 className="mt-2 text-3xl font-black uppercase">
                        What to watch
                    </h2>
                    <div className="mt-8 space-y-4">
                        <div className="border-2 border-black bg-white p-4">
                            <p className="swiss-label">Completion rate</p>
                            <p className="mt-4 text-5xl font-black tabular-nums">
                                {summary.total
                                    ? Math.round(
                                          (summary.delivered / summary.total) *
                                              100,
                                      )
                                    : 0}
                                %
                            </p>
                        </div>
                        <p className="border-l-4 border-signal bg-white p-4 text-sm leading-6">
                            Review failed deliveries and jobs awaiting
                            reassignment before increasing field manager
                            workload.
                        </p>
                    </div>
                </aside>
            </div>
            <section className="border-t-4 border-black p-5 sm:p-7">
                <SectionCode>Accessible data table</SectionCode>
                <h2 className="mt-2 text-3xl font-black uppercase">
                    Custody records
                </h2>
                {records.length ? (
                    <div className="mt-5 overflow-x-auto border-2 border-black">
                        <table className="w-full min-w-[760px]">
                            <thead className="bg-black text-white">
                                <tr>
                                    {[
                                        "Date",
                                        "Tracking",
                                        "Client",
                                        "Field Manager",
                                        "Status",
                                    ].map((label) => (
                                        <th
                                            key={label}
                                            className="border-r-2 border-white p-3 text-left text-[10px] font-bold uppercase tracking-wider"
                                        >
                                            {label}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {records.map((record) => (
                                    <tr
                                        key={record.id}
                                        className="border-t-2 border-black"
                                    >
                                        <td className="border-r-2 p-3 tabular-nums">
                                            {record.date}
                                        </td>
                                        <td className="border-r-2 p-3 font-bold">
                                            <Link
                                                href={route(
                                                    "records.show",
                                                    record.id,
                                                )}
                                            >
                                                {record.tracking_number}
                                            </Link>
                                        </td>
                                        <td className="border-r-2 p-3">
                                            {record.client_name}
                                        </td>
                                        <td className="border-r-2 p-3">
                                            {record.rider}
                                        </td>
                                        <td className="p-3">
                                            <StatusTag status={record.status} />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="mt-5">
                        <EmptyState
                            icon={BarChart3}
                            title="No report data"
                            description="Choose another date range after deliveries have been created."
                        />
                    </div>
                )}
            </section>
        </AuthenticatedLayout>
    );
}
