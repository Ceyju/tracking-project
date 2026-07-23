<?php

namespace App\Http\Controllers;

use App\Models\DeliveryRecord;
use Illuminate\Http\Request;
use Inertia\Inertia;

class PublicTrackingController extends Controller
{
    public function lookup()
    {
        return Inertia::render('Tracking/Lookup');
    }

    public function search(Request $request)
    {
        $validated = $request->validate([
            'tracking_number' => ['required', 'string', 'max:255'],
        ]);

        $record = DeliveryRecord::query()
            ->where('tracking_number', $validated['tracking_number'])
            ->first();

        if (! $record) {
            return back()
                ->withErrors(['tracking_number' => 'No delivery was found for that tracking number.'])
                ->onlyInput('tracking_number');
        }

        return redirect()->route('tracking.show', $record->tracking_token);
    }

    public function show(string $trackingToken)
    {
        $record = DeliveryRecord::query()
            ->with(['items', 'events' => fn ($query) => $query->oldest(), 'proofs' => fn ($query) => $query->latest(), 'locations' => fn ($query) => $query->latest('captured_at')->limit(1)])
            ->where('tracking_token', $trackingToken)
            ->firstOrFail();

        return Inertia::render('Tracking/Show', [
            'tracking' => [
                'tracking_number' => $record->tracking_number,
                'status' => $record->status,
                'campaign' => $record->campaign,
                'client_name' => $record->client_name,
                'account_number' => $this->maskAccountNumber($record->account_number),
                'address' => $record->address,
                'delivered_at' => $record->delivered_at?->toDateTimeString(),
                'items' => $record->items->map(fn ($item) => [
                    'id' => $item->id,
                    'name' => $item->name,
                    'reference' => $item->reference,
                    'quantity' => $item->quantity,
                ]),
                'latest_location' => in_array($record->status, [DeliveryRecord::STATUS_ACCEPTED, DeliveryRecord::STATUS_PICKED_UP, DeliveryRecord::STATUS_IN_TRANSIT], true)
                    ? $record->locations->first()?->only(['latitude', 'longitude', 'captured_at'])
                    : null,
                'events' => $record->events->map(fn ($event) => [
                    'id' => $event->id,
                    'status' => $event->status,
                    'label' => $event->label,
                    'latitude' => $event->latitude,
                    'longitude' => $event->longitude,
                    'created_at' => $event->created_at?->toDateTimeString(),
                ]),
                'proofs' => $record->status === DeliveryRecord::STATUS_DELIVERED
                    ? $record->proofs->map(fn ($proof) => [
                        'id' => $proof->id,
                        'url' => route('tracking.evidence', [$record->tracking_token, $proof, 'photo']),
                        'signature_url' => $proof->signature_path ? route('tracking.evidence', [$record->tracking_token, $proof, 'signature']) : null,
                        'recipient_name' => $proof->recipient_name,
                        'latitude' => $proof->latitude,
                        'longitude' => $proof->longitude,
                        'created_at' => $proof->created_at?->toDateTimeString(),
                    ])
                    : [],
            ],
        ]);
    }

    private function maskAccountNumber(string $accountNumber): string
    {
        if (strlen($accountNumber) <= 4) {
            return $accountNumber;
        }

        return str_repeat('*', max(strlen($accountNumber) - 4, 0)).substr($accountNumber, -4);
    }
}
