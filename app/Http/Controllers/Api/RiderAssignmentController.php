<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\DeliveryOffer;
use App\Models\DeliveryRecord;
use App\Models\RiderLocation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Support\Carbon;

class RiderAssignmentController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $records = DeliveryRecord::where('assigned_rider_id', $request->user()->id)->with(['items', 'offers' => fn ($q) => $q->where('rider_id', $request->user()->id)->latest()])->latest('date')->get();
        return response()->json(['data' => $records->map(fn ($record) => $this->payload($record))]);
    }

    public function show(Request $request, DeliveryRecord $deliveryRecord): JsonResponse
    {
        $this->authorizeAssignment($request, $deliveryRecord);
        $deliveryRecord->load(['items', 'events' => fn ($q) => $q->oldest(), 'proofs' => fn ($q) => $q->latest()]);
        return response()->json(['data' => $this->payload($deliveryRecord, true)]);
    }

    public function acceptOffer(Request $request, DeliveryRecord $deliveryRecord): JsonResponse
    {
        $this->authorizeAssignment($request, $deliveryRecord);
        abort_unless($deliveryRecord->status === DeliveryRecord::STATUS_OFFERED, 422, 'This offer is no longer pending.');
        DB::transaction(function () use ($request, $deliveryRecord) {
            $deliveryRecord->offers()->where('rider_id', $request->user()->id)->where('status', DeliveryOffer::PENDING)->latest()->firstOrFail()->update(['status' => DeliveryOffer::ACCEPTED, 'responded_at' => now()]);
            $deliveryRecord->update(['status' => DeliveryRecord::STATUS_ACCEPTED, 'accepted_at' => now()]);
            $request->user()->update(['availability' => 'busy', 'last_seen_at' => now()]);
            $this->event($deliveryRecord, $request, DeliveryRecord::STATUS_ACCEPTED, 'Field manager accepted delivery');
        });
        return response()->json(['data' => $this->payload($deliveryRecord->fresh())]);
    }

    public function rejectOffer(Request $request, DeliveryRecord $deliveryRecord): JsonResponse
    {
        $this->authorizeAssignment($request, $deliveryRecord);
        $data = $request->validate(['reason' => ['nullable', 'string', 'max:1000']]);
        abort_unless($deliveryRecord->status === DeliveryRecord::STATUS_OFFERED, 422, 'This offer is no longer pending.');
        DB::transaction(function () use ($request, $deliveryRecord, $data) {
            $deliveryRecord->offers()->where('rider_id', $request->user()->id)->where('status', DeliveryOffer::PENDING)->latest()->firstOrFail()->update(['status' => DeliveryOffer::REJECTED, 'responded_at' => now(), 'response_note' => $data['reason'] ?? null]);
            $deliveryRecord->update(['status' => DeliveryRecord::STATUS_NEEDS_REASSIGNMENT, 'assigned_rider_id' => null]);
            $this->event($deliveryRecord, $request, DeliveryRecord::STATUS_NEEDS_REASSIGNMENT, 'Field manager declined; reassignment required', $data['reason'] ?? null);
        });
        return response()->json(['data' => $this->payload($deliveryRecord->fresh())]);
    }

    public function updateStatus(Request $request, DeliveryRecord $deliveryRecord): JsonResponse
    {
        $this->authorizeAssignment($request, $deliveryRecord);
        $allowed = $this->isV1($request) ? [DeliveryRecord::STATUS_PICKED_UP, DeliveryRecord::STATUS_IN_TRANSIT, DeliveryRecord::STATUS_FAILED, DeliveryRecord::STATUS_CANCELLED] : [DeliveryRecord::STATUS_IN_TRANSIT];
        $data = $request->validate(['status' => ['required', Rule::in($allowed)], 'latitude' => ['nullable', 'numeric', 'between:-90,90'], 'longitude' => ['nullable', 'numeric', 'between:-180,180'], 'notes' => ['nullable', 'string', 'max:1000']]);
        if ($this->isV1($request)) abort_unless($deliveryRecord->canTransitionTo($data['status']), 422, 'Invalid custody transition.');
        $timestamps = match ($data['status']) { DeliveryRecord::STATUS_PICKED_UP => ['picked_up_at' => now()], DeliveryRecord::STATUS_FAILED => ['failed_at' => now()], DeliveryRecord::STATUS_CANCELLED => ['cancelled_at' => now()], default => [] };
        $deliveryRecord->update(['status' => $data['status'], ...$timestamps]);
        $this->event($deliveryRecord, $request, $data['status'], match ($data['status']) { 'picked_up' => 'Files collected from office', 'in_transit' => 'Field manager is in transit', 'failed' => 'Delivery failed', 'cancelled' => 'Delivery cancelled', default => 'Delivery updated' }, $data['notes'] ?? null, $data);
        return response()->json(['data' => $this->payload($deliveryRecord->fresh())]);
    }

    public function storeLocation(Request $request, DeliveryRecord $deliveryRecord): JsonResponse
    {
        $this->authorizeAssignment($request, $deliveryRecord);
        abort_unless(in_array($deliveryRecord->status, [DeliveryRecord::STATUS_ACCEPTED, DeliveryRecord::STATUS_PICKED_UP, DeliveryRecord::STATUS_IN_TRANSIT], true), 422, 'Location is accepted only for an active delivery.');
        $data = $request->validate(['latitude' => ['required', 'numeric', 'between:-90,90'], 'longitude' => ['required', 'numeric', 'between:-180,180'], 'accuracy' => ['nullable', 'numeric', 'min:0', 'max:10000'], 'captured_at' => ['required', 'date']]);
        $capturedAt = Carbon::parse($data['captured_at']);
        abort_if(RiderLocation::where('rider_id', $request->user()->id)->where('captured_at', $capturedAt)->exists(), 409, 'Duplicate location sample.');
        $latest = RiderLocation::where('rider_id', $request->user()->id)->latest('captured_at')->first();
        abort_if($latest && $capturedAt->lt($latest->captured_at), 422, 'Out-of-order location sample.');
        $location = $deliveryRecord->locations()->create([...$data, 'rider_id' => $request->user()->id, 'source' => 'mobile', 'captured_at' => $capturedAt]);
        $request->user()->update(['last_seen_at' => now()]);
        return response()->json(['data' => $location], 201);
    }

    public function storeProof(Request $request, DeliveryRecord $deliveryRecord): JsonResponse
    {
        $this->authorizeAssignment($request, $deliveryRecord);
        $rules = ['photo' => ['required', 'image', 'max:5120'], 'latitude' => ['nullable', 'numeric', 'between:-90,90'], 'longitude' => ['nullable', 'numeric', 'between:-180,180']];
        if ($this->isV1($request)) { $rules['recipient_name'] = ['required', 'string', 'max:255']; $rules['signature'] = ['required', 'image', 'max:2048']; }
        $data = $request->validate($rules);
        $disk = 'public';
        $photo = $data['photo'];
        $path = $photo->store('delivery-proofs/'.$deliveryRecord->id, $disk);
        $signaturePath = isset($data['signature']) ? $data['signature']->store('delivery-signatures/'.$deliveryRecord->id, $disk) : null;
        $proof = $deliveryRecord->proofs()->create(['uploaded_by' => $request->user()->id, 'recipient_name' => $data['recipient_name'] ?? null, 'disk' => $disk, 'path' => $path, 'signature_disk' => $signaturePath ? $disk : null, 'signature_path' => $signaturePath, 'mime_type' => $photo->getMimeType(), 'size' => $photo->getSize(), 'latitude' => $data['latitude'] ?? null, 'longitude' => $data['longitude'] ?? null]);
        $this->event($deliveryRecord, $request, $deliveryRecord->status, 'Delivery proof captured', $data['recipient_name'] ?? null, $data);
        return response()->json(['data' => ['id' => $proof->id, 'url' => $proof->url(), 'signature_url' => $proof->signatureUrl(), 'recipient_name' => $proof->recipient_name]], 201);
    }

    public function markDelivered(Request $request, DeliveryRecord $deliveryRecord): JsonResponse
    {
        $this->authorizeAssignment($request, $deliveryRecord);
        $proof = $deliveryRecord->proofs()->latest()->first();
        abort_unless($proof, 422, 'Capture delivery proof before completion.');
        if ($this->isV1($request)) { abort_unless($deliveryRecord->status === DeliveryRecord::STATUS_IN_TRANSIT, 422, 'Delivery must be in transit.'); abort_unless($proof->recipient_name && $proof->signature_path, 422, 'Recipient name and signature are required.'); }
        $data = $request->validate(['latitude' => ['nullable', 'numeric', 'between:-90,90'], 'longitude' => ['nullable', 'numeric', 'between:-180,180']]);
        $deliveryRecord->update(['status' => DeliveryRecord::STATUS_DELIVERED, 'delivered_at' => now()]);
        $request->user()->update(['availability' => 'available', 'last_seen_at' => now()]);
        $this->event($deliveryRecord, $request, DeliveryRecord::STATUS_DELIVERED, 'Delivery completed', $proof->recipient_name, $data);
        return response()->json(['data' => $this->payload($deliveryRecord->fresh())]);
    }

    private function authorizeAssignment(Request $request, DeliveryRecord $record): void
    {
        abort_unless($request->user()?->isRider(), 403, 'Field manager access is required.');
        abort_unless(
            (string) $record->assigned_rider_id === (string) $request->user()->getKey(),
            403,
            'This assignment is no longer assigned to your field manager account. Refresh your queue.'
        );
    }
    private function isV1(Request $request): bool { return str_starts_with($request->path(), 'api/v1/'); }
    private function event(DeliveryRecord $record, Request $request, string $status, string $label, ?string $notes = null, array $coords = []): void { $record->events()->create(['user_id' => $request->user()->id, 'status' => $status, 'label' => $label, 'source' => $this->isV1($request) ? 'mobile' : 'legacy_api', 'notes' => $notes, 'latitude' => $coords['latitude'] ?? null, 'longitude' => $coords['longitude'] ?? null]); }

    private function payload(DeliveryRecord $record, bool $details = false): array
    {
        $payload = ['id' => $record->id, 'tracking_number' => $record->tracking_number, 'status' => $record->status, 'date' => $record->date?->format('Y-m-d'), 'scheduled_at' => $record->scheduled_at?->toIso8601String(), 'priority' => $record->priority, 'campaign' => $record->campaign, 'client_name' => $record->client_name, 'account_number' => $record->account_number, 'address' => $record->address, 'destination_latitude' => $record->destination_latitude, 'destination_longitude' => $record->destination_longitude, 'items' => $record->items->map(fn ($item) => ['id' => $item->id, 'name' => $item->name, 'reference' => $item->reference, 'quantity' => $item->quantity]), 'delivered_at' => $record->delivered_at?->toIso8601String()];
        if (!$details) return $payload;
        return [...$payload, 'events' => $record->events, 'proofs' => $record->proofs->map(fn ($proof) => ['id' => $proof->id, 'recipient_name' => $proof->recipient_name, 'url' => $proof->url(), 'signature_url' => $proof->signatureUrl(), 'created_at' => $proof->created_at?->toIso8601String()])];
    }
}
