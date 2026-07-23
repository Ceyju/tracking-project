<?php

namespace App\Http\Controllers;

use App\Models\Client;
use App\Models\DeliveryOffer;
use App\Models\DeliveryRecord;
use App\Models\FieldVisit;
use App\Models\InterviewTemplate;
use App\Models\OperationalSetting;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class DeliveryRecordController extends Controller
{
    public function index()
    {
        $activeStatuses = [DeliveryRecord::STATUS_OFFERED, DeliveryRecord::STATUS_ACCEPTED, DeliveryRecord::STATUS_PICKED_UP, DeliveryRecord::STATUS_IN_TRANSIT];

        return Inertia::render('Records/Index', [
            'records' => DeliveryRecord::query()->with(['assignedRider', 'client', 'items', 'proofs', 'fieldVisit', 'offers.rider', 'events' => fn ($q) => $q->latest()])->latest('date')->latest()->get()->map(fn ($record) => $this->recordPayload($record)),
            'clients' => Client::where('is_active', true)->orderBy('name')->get(),
            'riders' => User::where('role', User::ROLE_RIDER)->where('is_active', true)->where('approval_status', 'approved')
                ->withCount(['assignedDeliveryRecords as active_deliveries_count' => fn ($q) => $q->whereIn('status', $activeStatuses)])
                ->with(['riderLocations' => fn ($q) => $q->latest('captured_at')->limit(1)])
                ->orderBy('name')->get()->map(fn ($rider) => [
                    'id' => $rider->id,
                    'name' => $rider->name,
                    'email' => $rider->email,
                    'availability' => $rider->availability,
                    'last_seen_at' => $rider->last_seen_at?->toIso8601String(),
                    'active_deliveries_count' => $rider->active_deliveries_count,
                    'location' => $rider->riderLocations->first() ? [
                        'latitude' => $rider->riderLocations->first()->latitude,
                        'longitude' => $rider->riderLocations->first()->longitude,
                    ] : null,
                ]),
            'statuses' => $this->statuses(),
            'interviewTemplates' => InterviewTemplate::where('is_active', true)->with('questions')->orderBy('name')->get(),
            'settings' => OperationalSetting::current(),
        ]);
    }

    public function show(DeliveryRecord $deliveryRecord)
    {
        $deliveryRecord->load(['assignedRider', 'client', 'items', 'fieldVisit.interviewTemplate.questions', 'offers.rider', 'events' => fn ($q) => $q->oldest(), 'proofs', 'locations' => fn ($q) => $q->orderBy('captured_at')]);
        $settings = OperationalSetting::current();

        return Inertia::render('Records/Show', [
            'record' => $this->recordPayload($deliveryRecord, true),
            'settings' => $settings,
            'simulatorEnabled' => $settings->mock_mode && app()->environment(['local', 'testing']),
        ]);
    }

    public function store(Request $request)
    {
        $validated = $this->validated($request);
        DB::transaction(function () use ($validated) {
            $client = isset($validated['client_id']) ? Client::find($validated['client_id']) : null;
            $rider = isset($validated['assigned_rider_id']) ? User::where('role', User::ROLE_RIDER)->find($validated['assigned_rider_id']) : null;
            $settings = OperationalSetting::current();
            $items = $validated['items'] ?? [];
            $assignmentType = $validated['assignment_type'] ?? 'delivery';
            $interviewTemplateId = $validated['interview_template_id'] ?? null;
            unset($validated['items'], $validated['assignment_type'], $validated['interview_template_id']);

            $record = DeliveryRecord::create([
                ...$validated,
                'date' => $validated['date'] ?? now()->toDateString(),
                'client_name' => $client?->name ?? $validated['client_name'],
                'account_number' => $client?->account_number ?? $validated['account_number'],
                'address' => $client?->address ?? $validated['address'],
                'destination_latitude' => $client?->latitude ?? ($validated['destination_latitude'] ?? null),
                'destination_longitude' => $client?->longitude ?? ($validated['destination_longitude'] ?? null),
                'origin_address' => $settings->office_address,
                'origin_latitude' => $settings->office_latitude,
                'origin_longitude' => $settings->office_longitude,
                'assigned_rider' => $rider?->name ?? $validated['assigned_rider'],
                'status' => $rider ? DeliveryRecord::STATUS_ACCEPTED : DeliveryRecord::STATUS_DRAFT,
                'offered_at' => $rider ? now() : null,
                'accepted_at' => $rider ? now() : null,
            ]);
            $record->items()->createMany($items ?: [['name' => $validated['campaign'], 'quantity' => 1]]);
            if ($rider) {
                $record->offers()->create(['rider_id' => $rider->id, 'status' => DeliveryOffer::ACCEPTED, 'offered_at' => now(), 'responded_at' => now()]);
                $record->fieldVisit()->create(['field_manager_id' => $rider->id, 'assignment_type' => $assignmentType, 'interview_template_id' => $assignmentType === 'interview' ? $interviewTemplateId : null, 'state' => FieldVisit::STATE_QUEUED, 'queue_position' => FieldVisit::where('field_manager_id', $rider->id)->where('state', FieldVisit::STATE_QUEUED)->max('queue_position') + 1, 'queue_version' => 1]);
            }
        });

        return redirect()->route('records.index')->with('success', 'Assignment queued for the field manager.');
    }

    public function update(Request $request, DeliveryRecord $deliveryRecord)
    {
        $validated = $this->validated($request);
        DB::transaction(function () use ($validated, $deliveryRecord) {
            $items = $validated['items'] ?? null;
            $assignmentType = $validated['assignment_type'] ?? null;
            $interviewTemplateId = $validated['interview_template_id'] ?? null;
            unset($validated['items'], $validated['assignment_type'], $validated['interview_template_id']);
            if ($validated['assigned_rider_id'] ?? null) {
                $rider = User::where('role', User::ROLE_RIDER)->findOrFail($validated['assigned_rider_id']);
                $validated['assigned_rider'] = $rider->name;
            }
            $deliveryRecord->update($validated);
            if ($deliveryRecord->fieldVisit && $deliveryRecord->fieldVisit->state === FieldVisit::STATE_QUEUED) {
                $deliveryRecord->fieldVisit->update(['field_manager_id' => $validated['assigned_rider_id'] ?? $deliveryRecord->fieldVisit->field_manager_id, 'assignment_type' => $assignmentType ?? $deliveryRecord->fieldVisit->assignment_type, 'interview_template_id' => ($assignmentType ?? $deliveryRecord->fieldVisit->assignment_type) === 'interview' ? $interviewTemplateId : null]);
            }
            if (is_array($items)) { $deliveryRecord->items()->delete(); $deliveryRecord->items()->createMany($items); }
        });
        return back()->with('success', 'Delivery updated.');
    }

    public function destroy(DeliveryRecord $deliveryRecord)
    {
        abort_unless(in_array($deliveryRecord->status, [DeliveryRecord::STATUS_DRAFT, DeliveryRecord::STATUS_OFFERED, DeliveryRecord::STATUS_NEEDS_REASSIGNMENT], true), 422, 'Active or completed deliveries cannot be deleted.');
        $deliveryRecord->delete();
        return back()->with('success', 'Delivery deleted.');
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'date' => ['required', 'date'], 'scheduled_at' => ['nullable', 'date'], 'priority' => ['nullable', Rule::in(['normal', 'urgent'])],
            'campaign' => ['required', 'string', 'max:255'], 'client_id' => ['nullable', 'exists:clients,id'],
            'client_name' => ['required_without:client_id', 'nullable', 'string', 'max:255'], 'account_number' => ['required_without:client_id', 'nullable', 'string', 'max:255'],
            'address' => ['required_without:client_id', 'nullable', 'string', 'max:500'], 'destination_latitude' => ['nullable', 'numeric', 'between:-90,90'], 'destination_longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'informant_name' => ['nullable', 'string', 'max:255'], 'remarks' => ['nullable', 'string', 'max:1000'], 'new_info_gathered' => ['nullable', 'string', 'max:1000'],
            'assigned_rider' => ['required_without:assigned_rider_id', 'nullable', 'string', 'max:255'], 'assigned_rider_id' => ['nullable', 'exists:users,id'],
            'assignment_type' => ['nullable', Rule::in(['delivery', 'interview'])], 'interview_template_id' => ['nullable', 'required_if:assignment_type,interview', 'exists:interview_templates,id'],
            'items' => ['nullable', 'array', 'max:50'], 'items.*.name' => ['required', 'string', 'max:255'], 'items.*.reference' => ['nullable', 'string', 'max:255'], 'items.*.quantity' => ['required', 'integer', 'min:1', 'max:999'], 'items.*.notes' => ['nullable', 'string', 'max:1000'],
        ]);
    }

    private function statuses(): array
    {
        return ['draft' => 'Draft', 'offered' => 'Offered', 'accepted' => 'Accepted', 'picked_up' => 'Picked up', 'in_transit' => 'In transit', 'delivered' => 'Delivered', 'needs_reassignment' => 'Needs reassignment', 'failed' => 'Failed', 'cancelled' => 'Cancelled'];
    }

    private function recordPayload(DeliveryRecord $record, bool $details = false): array
    {
        $payload = [
            'id' => $record->id, 'date' => $record->date?->format('Y-m-d'), 'scheduled_at' => $record->scheduled_at?->toDateTimeString(), 'priority' => $record->priority,
            'campaign' => $record->campaign, 'client_id' => $record->client_id, 'client_name' => $record->client?->name ?? $record->client_name, 'account_number' => $record->account_number,
            'address' => $record->address, 'destination_latitude' => $record->destination_latitude, 'destination_longitude' => $record->destination_longitude,
            'informant_name' => $record->informant_name, 'remarks' => $record->remarks, 'new_info_gathered' => $record->new_info_gathered,
            'assigned_rider' => $record->assignedRider?->name ?? $record->assigned_rider, 'assigned_rider_id' => $record->assigned_rider_id,
            'status' => $record->status, 'tracking_number' => $record->tracking_number, 'tracking_url' => $record->publicTrackingUrl(), 'delivered_at' => $record->delivered_at?->toDateTimeString(),
            'assignment_type' => $record->fieldVisit?->assignment_type ?? 'delivery', 'interview_template_id' => $record->fieldVisit?->interview_template_id,
            'visit_started_at' => $record->fieldVisit?->visit_started_at?->toDateTimeString(), 'finalized_at' => $record->fieldVisit?->finalized_at?->toDateTimeString(), 'service_duration_seconds' => $record->fieldVisit?->service_duration_seconds,
            'proofs_count' => $record->proofs->count(), 'items' => $record->items->map(fn ($item) => ['id' => $item->id, 'name' => $item->name, 'reference' => $item->reference, 'quantity' => $item->quantity, 'notes' => $item->notes]),
        ];
        if (!$details) return $payload;
        return [...$payload,
            'offers' => $record->offers->map(fn ($offer) => ['id' => $offer->id, 'rider' => $offer->rider?->name, 'status' => $offer->status, 'offered_at' => $offer->offered_at?->toDateTimeString(), 'responded_at' => $offer->responded_at?->toDateTimeString(), 'response_note' => $offer->response_note]),
            'events' => $record->events->map(fn ($event) => ['id' => $event->id, 'status' => $event->status, 'label' => $event->label, 'source' => $event->source, 'notes' => $event->notes, 'latitude' => $event->latitude, 'longitude' => $event->longitude, 'created_at' => $event->created_at?->toDateTimeString()]),
            'locations' => $record->locations->map(fn ($location) => ['latitude' => $location->latitude, 'longitude' => $location->longitude, 'accuracy' => $location->accuracy, 'captured_at' => $location->captured_at?->toIso8601String()]),
            'proofs' => $record->proofs->map(fn ($proof) => ['id' => $proof->id, 'recipient_name' => $proof->recipient_name, 'url' => route('evidence.show', [$proof, 'photo']), 'signature_url' => $proof->signature_path ? route('evidence.show', [$proof, 'signature']) : null, 'created_at' => $proof->created_at?->toDateTimeString()]),
        ];
    }
}
