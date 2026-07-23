<?php

namespace App\Http\Controllers;

use App\Models\DeliveryRecord;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Barryvdh\DomPDF\Facade\Pdf;

class ReportController extends Controller
{
    public function index(Request $request)
    {
        $from = $request->date('from') ?? now()->startOfMonth();
        $to = $request->date('to') ?? now()->endOfMonth();
        $base = DeliveryRecord::query()->whereBetween('date', [$from->toDateString(), $to->toDateString()]);
        $records = (clone $base)->with('assignedRider')->latest('date')->get();

        return Inertia::render('Reports/Index', [
            'filters' => ['from' => $from->toDateString(), 'to' => $to->toDateString()],
            'summary' => ['total' => $records->count(), 'delivered' => $records->where('status', DeliveryRecord::STATUS_DELIVERED)->count(), 'failed' => $records->where('status', DeliveryRecord::STATUS_FAILED)->count(), 'active' => $records->whereIn('status', [DeliveryRecord::STATUS_OFFERED, DeliveryRecord::STATUS_ACCEPTED, DeliveryRecord::STATUS_PICKED_UP, DeliveryRecord::STATUS_IN_TRANSIT])->count()],
            'byStatus' => $records->countBy('status')->map(fn ($count, $status) => ['status' => $status, 'count' => $count])->values(),
            'records' => $records->map(fn ($record) => ['id' => $record->id, 'date' => $record->date?->format('Y-m-d'), 'tracking_number' => $record->tracking_number, 'client_name' => $record->client_name, 'rider' => $record->assignedRider?->name ?? $record->assigned_rider, 'status' => $record->status, 'delivered_at' => $record->delivered_at?->toDateTimeString()]),
        ]);
    }

    public function csv(Request $request)
    {
        $records = DeliveryRecord::query()->when($request->date('from'), fn ($q, $from) => $q->whereDate('date', '>=', $from))->when($request->date('to'), fn ($q, $to) => $q->whereDate('date', '<=', $to))->get();
        return response()->streamDownload(function () use ($records) {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['Tracking number', 'Date', 'Client', 'Field manager', 'Status', 'Delivered at']);
            foreach ($records as $record) fputcsv($out, [$record->tracking_number, $record->date?->format('Y-m-d'), $record->client_name, $record->assigned_rider, $record->status, $record->delivered_at]);
            fclose($out);
        }, 'mk-geo-deliveries.csv', ['Content-Type' => 'text/csv']);
    }

    public function pdf(Request $request)
    {
        $records = DeliveryRecord::query()
            ->when($request->date('from'), fn ($q, $from) => $q->whereDate('date', '>=', $from))
            ->when($request->date('to'), fn ($q, $to) => $q->whereDate('date', '<=', $to))
            ->with('assignedRider')->latest('date')->get();

        return Pdf::loadView('reports.deliveries', ['records' => $records, 'from' => $request->input('from'), 'to' => $request->input('to')])
            ->setPaper('a4', 'landscape')
            ->download('mk-geo-deliveries.pdf');
    }
}
