import Button from '@/Components/Button';
import InputError from '@/Components/InputError';
import TextInput from '@/Components/TextInput';
import ApplicationLogo from '@/Components/ApplicationLogo';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowRight, Search } from 'lucide-react';

export default function TrackingLookup() {
    const { data, setData, post, processing, errors } = useForm({ tracking_number: '' });
    const submit = (event) => { event.preventDefault(); post(route('tracking.search')); };
    return <main className="swiss-grid-pattern min-h-screen text-black"><Head title="Track a delivery" /><header className="flex h-20 items-center justify-between border-b-4 border-black bg-white px-5 sm:px-8"><Link href="/" className="flex items-center gap-3"><ApplicationLogo className="h-10 w-10" /><span className="text-xl font-black uppercase tracking-tight">MK/GEO</span></Link><span className="swiss-label">Public tracking</span></header><div className="grid min-h-[calc(100vh-80px)] lg:grid-cols-12"><section className="flex flex-col justify-between border-b-4 border-black bg-signal p-6 sm:p-10 lg:col-span-7 lg:border-b-0 lg:border-r-4"><p className="swiss-label">Custody lookup / 24 hours</p><h1 className="my-16 text-6xl font-black uppercase leading-[0.82] tracking-[-0.065em] sm:text-8xl xl:text-[9rem]">Track<br />the file.</h1><p className="max-w-xl text-base font-medium leading-7">Enter the tracking number supplied by the dispatch team to see the delivery status, custody timeline, and active rider position.</p></section><section className="flex items-center bg-white p-5 sm:p-10 lg:col-span-5"><form onSubmit={submit} className="w-full border-4 border-black p-6 sm:p-8"><Search className="h-9 w-9" /><p className="mt-10 swiss-label">Tracking number</p><h2 className="mt-2 text-3xl font-black uppercase">Locate delivery</h2><label className="mt-8 block"><span className="sr-only">Tracking number</span><TextInput value={data.tracking_number} onChange={(e) => setData('tracking_number', e.target.value.toUpperCase())} placeholder="TRK-260716-XXXXXX" className="font-bold uppercase tabular-nums" autoFocus /><InputError message={errors.tracking_number} className="mt-3" /></label><Button type="submit" disabled={processing} className="mt-5 w-full">Track delivery <ArrowRight className="h-4 w-4" /></Button></form></section></div></main>;
}
