<?php

namespace App\Http\Controllers;

use App\Models\DeliveryOffer;
use App\Models\DeliveryRecord;
use App\Models\OperationalSetting;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class SimulatorController extends Controller
{
    public function update(Request $request, DeliveryRecord $deliveryRecord)
    {
        abort_unless(OperationalSetting::current()->mock_mode && app()->environment(['local', 'testing']), 404);
        $data = $request->validate(['action' => ['required', Rule::in(['accept', 'reject', 'pickup', 'start', 'move', 'stale', 'fail', 'deliver'])]]);
        $action = $data['action'];

        if ($action === 'accept' && $deliveryRecord->status === DeliveryRecord::STATUS_OFFERED) {
            $deliveryRecord->offers()->where('status', DeliveryOffer::PENDING)->latest()->first()?->update(['status' => DeliveryOffer::ACCEPTED, 'responded_at' => now()]);
            $deliveryRecord->update(['status' => DeliveryRecord::STATUS_ACCEPTED, 'accepted_at' => now()]);
            $this->event($deliveryRecord, 'accepted', 'Mock field manager accepted delivery');
        } elseif ($action === 'reject' && $deliveryRecord->status === DeliveryRecord::STATUS_OFFERED) {
            $deliveryRecord->offers()->where('status', DeliveryOffer::PENDING)->latest()->first()?->update(['status' => DeliveryOffer::REJECTED, 'responded_at' => now(), 'response_note' => 'Simulator rejection']);
            $deliveryRecord->update(['status' => DeliveryRecord::STATUS_NEEDS_REASSIGNMENT, 'assigned_rider_id' => null]);
            $this->event($deliveryRecord, 'needs_reassignment', 'Mock field manager declined delivery');
        } elseif ($action === 'pickup' && $deliveryRecord->status === DeliveryRecord::STATUS_ACCEPTED) {
            $deliveryRecord->update(['status' => DeliveryRecord::STATUS_PICKED_UP, 'picked_up_at' => now()]);
            $this->event($deliveryRecord, 'picked_up', 'Mock field manager collected files');
        } elseif ($action === 'start' && $deliveryRecord->status === DeliveryRecord::STATUS_PICKED_UP) {
            $deliveryRecord->update(['status' => DeliveryRecord::STATUS_IN_TRANSIT]);
            $this->event($deliveryRecord, 'in_transit', 'Mock field manager started route');
        } elseif (in_array($action, ['move', 'stale'], true) && $deliveryRecord->assigned_rider_id) {
            $step = min($deliveryRecord->locations()->count() + 1, 10) / 10;
            $lat = (float) ($deliveryRecord->origin_latitude ?: 14.5995) + (((float) ($deliveryRecord->destination_latitude ?: 14.6095) - (float) ($deliveryRecord->origin_latitude ?: 14.5995)) * $step);
            $lng = (float) ($deliveryRecord->origin_longitude ?: 120.9842) + (((float) ($deliveryRecord->destination_longitude ?: 120.9942) - (float) ($deliveryRecord->origin_longitude ?: 120.9842)) * $step);
            $captured = $action === 'stale' ? now()->subMinutes(10) : now();
            $deliveryRecord->locations()->create(['rider_id' => $deliveryRecord->assigned_rider_id, 'latitude' => $lat, 'longitude' => $lng, 'accuracy' => 8, 'source' => 'mock', 'captured_at' => $captured]);
            $deliveryRecord->assignedRider?->update(['last_seen_at' => $captured, 'availability' => 'busy']);
        } elseif ($action === 'fail' && in_array($deliveryRecord->status, [DeliveryRecord::STATUS_ACCEPTED, DeliveryRecord::STATUS_PICKED_UP, DeliveryRecord::STATUS_IN_TRANSIT], true)) {
            $deliveryRecord->update(['status' => DeliveryRecord::STATUS_FAILED, 'failed_at' => now()]);
            $this->event($deliveryRecord, 'failed', 'Mock delivery failed');
        } elseif ($action === 'deliver' && $deliveryRecord->status === DeliveryRecord::STATUS_IN_TRANSIT) {
            $photoPath = 'delivery-proofs/'.$deliveryRecord->id.'/mock-proof.svg';
            $signaturePath = 'delivery-signatures/'.$deliveryRecord->id.'/mock-signature.svg';
            Storage::disk('public')->put($photoPath, '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="100%" height="100%" fill="#f2f2f2"/><path d="M0 0h800v600H0z" fill="none" stroke="#000" stroke-width="16"/><text x="50" y="310" font-family="Arial" font-size="72" font-weight="700">MOCK PROOF</text></svg>');
            Storage::disk('public')->put($signaturePath, '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="300"><rect width="100%" height="100%" fill="white"/><path d="M80 200c120-180 130 140 240-60s120 160 360-40" fill="none" stroke="#000" stroke-width="10"/></svg>');
            $deliveryRecord->proofs()->create(['uploaded_by' => $deliveryRecord->assigned_rider_id, 'recipient_name' => 'Demo Recipient', 'disk' => 'public', 'path' => $photoPath, 'signature_disk' => 'public', 'signature_path' => $signaturePath, 'mime_type' => 'image/svg+xml']);
            $deliveryRecord->update(['status' => DeliveryRecord::STATUS_DELIVERED, 'delivered_at' => now()]);
            $deliveryRecord->assignedRider?->update(['availability' => 'available']);
            $this->event($deliveryRecord, 'delivered', 'Mock delivery completed');
        }

        return back()->with('success', 'Simulator action applied.');
    }

    private function event(DeliveryRecord $record, string $status, string $label): void
    {
        $record->events()->create(['user_id' => auth()->id(), 'status' => $status, 'label' => $label, 'source' => 'mock']);
    }
}
