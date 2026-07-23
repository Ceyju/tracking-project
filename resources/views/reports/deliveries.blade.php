<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>MK Geo Delivery Report</title>
    <style>
        body { font-family: DejaVu Sans, sans-serif; color: #000; font-size: 10px; }
        h1 { font-size: 28px; text-transform: uppercase; margin: 0 0 4px; }
        .meta { text-transform: uppercase; letter-spacing: 1px; margin-bottom: 18px; }
        table { width: 100%; border-collapse: collapse; }
        th, td { border: 1.5px solid #000; padding: 7px; text-align: left; }
        th { background: #000; color: #fff; text-transform: uppercase; letter-spacing: .7px; }
        .signal { border-left: 7px solid #FF3000; padding-left: 10px; }
    </style>
</head>
<body>
    <h1 class="signal">MK/GEO Delivery Report</h1>
    <div class="meta">Period: {{ $from ?: 'All time' }} — {{ $to ?: 'Current' }} / Generated {{ now()->timezone('Asia/Manila')->format('d M Y H:i') }}</div>
    <table>
        <thead><tr><th>Date</th><th>Tracking</th><th>Client</th><th>Field Manager</th><th>Status</th><th>Delivered</th></tr></thead>
        <tbody>
        @forelse ($records as $record)
            <tr><td>{{ $record->date?->format('Y-m-d') }}</td><td>{{ $record->tracking_number }}</td><td>{{ $record->client_name }}</td><td>{{ $record->assignedRider?->name ?? $record->assigned_rider }}</td><td>{{ str_replace('_', ' ', strtoupper($record->status)) }}</td><td>{{ $record->delivered_at?->timezone('Asia/Manila')->format('Y-m-d H:i') ?? '—' }}</td></tr>
        @empty
            <tr><td colspan="6">No delivery records in this period.</td></tr>
        @endforelse
        </tbody>
    </table>
</body>
</html>
