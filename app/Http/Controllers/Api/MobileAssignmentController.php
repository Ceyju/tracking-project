<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\DeliveryProof;
use App\Models\DeliveryRecord;
use App\Models\FieldVisit;
use App\Models\InterviewResponse;
use App\Models\MobileActivityEvent;
use App\Models\RiderLocation;
use App\Models\TimekeepingLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class MobileAssignmentController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $visits = FieldVisit::where('field_manager_id', $request->user()->id)
            ->whereIn('state', [FieldVisit::STATE_QUEUED, FieldVisit::STATE_ACTIVE])
            ->with(['deliveryRecord.items', 'interviewTemplate.questions'])
            ->orderByRaw("CASE WHEN state = 'active' THEN 0 ELSE 1 END")
            ->orderBy('queue_position')
            ->get();

        return response()->json(['data' => $visits->map(fn (FieldVisit $visit) => $this->payload($visit, true)), 'queue_version' => (int) ($visits->max('queue_version') ?? 1)]);
    }

    public function show(Request $request, FieldVisit $fieldVisit): JsonResponse
    {
        $this->authorizeVisit($request, $fieldVisit);
        return response()->json(['data' => $this->payload($fieldVisit->load(['deliveryRecord.items', 'interviewTemplate.questions', 'interviewResponse.answers']), true)]);
    }

    public function start(Request $request, FieldVisit $fieldVisit): JsonResponse
    {
        $this->authorizeVisit($request, $fieldVisit);
        $data = $this->eventData($request);
        abort_unless(TimekeepingLog::where('user_id', $request->user()->id)->where('status', 'clocked_in')->exists(), 422, 'Clock in before starting a client visit.');
        abort_unless($fieldVisit->state === FieldVisit::STATE_QUEUED, 409, 'This assignment cannot be started.');
        abort_if(FieldVisit::where('field_manager_id', $request->user()->id)->where('state', FieldVisit::STATE_ACTIVE)->exists(), 409, 'Another client visit is already active.');
        $first = FieldVisit::where('field_manager_id', $request->user()->id)->where('state', FieldVisit::STATE_QUEUED)->orderBy('queue_position')->first();
        abort_unless($first?->is($fieldVisit), 409, 'Complete the earlier queued client first.');

        DB::transaction(function () use ($request, $fieldVisit, $data) {
            $fieldVisit->update(['state' => FieldVisit::STATE_ACTIVE, 'visit_started_at' => $data['client_occurred_at']]);
            $fieldVisit->deliveryRecord->update(['status' => DeliveryRecord::STATUS_IN_TRANSIT]);
            $request->user()->update(['availability' => 'busy', 'last_seen_at' => now()]);
            $this->event($request, $fieldVisit, $data, 'visit_started');
        });

        return response()->json(['data' => $this->payload($fieldVisit->fresh()->load(['deliveryRecord.items', 'interviewTemplate.questions']), true)]);
    }

    public function responses(Request $request, FieldVisit $fieldVisit): JsonResponse
    {
        $this->authorizeVisit($request, $fieldVisit);
        abort_unless($fieldVisit->state === FieldVisit::STATE_ACTIVE && $fieldVisit->assignment_type === 'interview' && $fieldVisit->interview_template_id, 422, 'This assignment does not accept interview responses.');
        $data = $request->validate(['answers' => ['required', 'array'], 'answers.*.question_id' => ['required', 'integer'], 'answers.*.value' => ['nullable', 'string', 'max:5000']]);
        $questions = $fieldVisit->interviewTemplate()->with('questions')->firstOrFail()->questions;
        $provided = collect($data['answers'])->keyBy('question_id');
        foreach ($questions as $question) {
            abort_unless($provided->has($question->id), 422, 'Every interview question must be included.');
            abort_if($question->is_required && blank($provided[$question->id]['value'] ?? null), 422, "{$question->label} is required.");
            abort_unless(in_array($question->type, ['short_text', 'long_text', 'yes_no', 'single_choice', 'numeric'], true), 422, 'Unsupported interview question type.');
            if ($question->type === 'single_choice' && filled($provided[$question->id]['value'] ?? null)) abort_unless(in_array($provided[$question->id]['value'], $question->options ?? [], true), 422, "{$question->label} has an invalid choice.");
        }

        $response = DB::transaction(function () use ($request, $fieldVisit, $data) {
            $response = InterviewResponse::updateOrCreate(['field_visit_id' => $fieldVisit->id], ['interview_template_id' => $fieldVisit->interview_template_id, 'submitted_by' => $request->user()->id]);
            foreach ($data['answers'] as $answer) $response->answers()->updateOrCreate(['interview_question_id' => $answer['question_id']], ['value' => $answer['value'] ?? null]);
            return $response->load('answers.question');
        });
        return response()->json(['data' => $response]);
    }

    public function evidence(Request $request, FieldVisit $fieldVisit): JsonResponse
    {
        $this->authorizeVisit($request, $fieldVisit);
        abort_unless($fieldVisit->state === FieldVisit::STATE_ACTIVE, 409, 'The visit is not active.');
        abort_if($fieldVisit->deliveryRecord->proofs()->where('is_final', true)->exists(), 409, 'Final evidence already exists and cannot be replaced.');
        if ($fieldVisit->assignment_type === 'interview') {
            $response = $fieldVisit->interviewResponse()->with('answers')->first();
            abort_unless($response && $response->answers->isNotEmpty(), 422, 'Complete the interview form before final capture.');
        }

        $data = $request->validate([
            'photo' => ['required', 'image', 'max:10240'],
            'signature' => ['required', 'image', 'max:2048'],
            'recipient_name' => ['required', 'string', 'max:255'],
            'capture_uuid' => ['required', 'uuid'],
            'sha256' => ['required', 'string', 'size:64'],
            'captured_at' => ['required', 'date'],
            'client_signed_at' => ['required', 'date'],
            'installation_id' => ['required', 'uuid'],
            'event_uuid' => ['required', 'uuid'],
            'device_sequence' => ['required', 'integer', 'min:0'],
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
        ]);
        abort_if(DeliveryProof::where('capture_uuid', $data['capture_uuid'])->exists(), 409, 'This capture has already been received.');
        abort_unless(hash_equals(strtolower($data['sha256']), hash_file('sha256', $data['photo']->getRealPath())), 422, 'The evidence hash does not match the uploaded file.');
        $device = $request->user()->mobileDevices()->where('installation_id', $data['installation_id'])->whereNull('revoked_at')->firstOrFail();
        $capturedAt = Carbon::parse($data['captured_at']);
        $photoPath = $data['photo']->store('mobile-evidence/'.$fieldVisit->id, 'local');
        $signaturePath = $data['signature']->store('mobile-signatures/'.$fieldVisit->id, 'local');

        try {
            $proof = DB::transaction(function () use ($request, $fieldVisit, $data, $device, $capturedAt, $photoPath, $signaturePath) {
                $locked = FieldVisit::whereKey($fieldVisit->id)->lockForUpdate()->firstOrFail();
                abort_if($locked->deliveryRecord->proofs()->where('is_final', true)->exists(), 409, 'Final evidence already exists and cannot be replaced.');
                $proof = $locked->deliveryRecord->proofs()->create(['uploaded_by' => $request->user()->id, 'capture_uuid' => $data['capture_uuid'], 'mobile_device_id' => $device->id, 'capture_source' => 'camera', 'recipient_name' => $data['recipient_name'], 'disk' => 'local', 'path' => $photoPath, 'signature_disk' => 'local', 'signature_path' => $signaturePath, 'mime_type' => $data['photo']->getMimeType(), 'size' => $data['photo']->getSize(), 'sha256' => strtolower($data['sha256']), 'captured_at' => $capturedAt, 'finalized_at' => $capturedAt, 'is_final' => true, 'latitude' => $data['latitude'], 'longitude' => $data['longitude']]);
                $duration = $locked->visit_started_at
                    ? max(0, (int) floor($locked->visit_started_at->diffInSeconds($capturedAt)))
                    : 0;
                $locked->update(['state' => FieldVisit::STATE_FINALIZED, 'client_signed_at' => $data['client_signed_at'], 'evidence_captured_at' => $capturedAt, 'finalized_at' => $capturedAt, 'service_duration_seconds' => $duration]);
                $locked->deliveryRecord->update(['status' => DeliveryRecord::STATUS_DELIVERED, 'delivered_at' => $capturedAt]);
                if ($locked->assignment_type === 'interview') $locked->interviewResponse()->update(['submitted_at' => $capturedAt]);
                $request->user()->update(['availability' => 'available', 'last_seen_at' => now()]);
                $this->event($request, $locked, [...$data, 'client_occurred_at' => $capturedAt], 'visit_finalized', $device->id);
                return $proof;
            });
        } catch (\Throwable $exception) {
            Storage::disk('local')->delete([$photoPath, $signaturePath]);
            throw $exception;
        }

        $next = FieldVisit::where('field_manager_id', $request->user()->id)->where('state', FieldVisit::STATE_QUEUED)->orderBy('queue_position')->first();
        return response()->json(['data' => ['proof_id' => $proof->id, 'capture_uuid' => $proof->capture_uuid, 'finalized_at' => $capturedAt->toIso8601String(), 'service_duration_seconds' => $fieldVisit->fresh()->service_duration_seconds, 'next_assignment_id' => $next?->id]], 201);
    }

    public function finalize(Request $request, FieldVisit $fieldVisit): JsonResponse
    {
        $this->authorizeVisit($request, $fieldVisit);
        abort_unless($fieldVisit->state === FieldVisit::STATE_FINALIZED && $fieldVisit->deliveryRecord->proofs()->where('is_final', true)->exists(), 422, 'Capture final evidence before completion.');
        return response()->json(['data' => $this->payload($fieldVisit->load(['deliveryRecord.items', 'interviewTemplate.questions']), true)]);
    }

    public function locations(Request $request): JsonResponse
    {
        $data = $request->validate(['locations' => ['required', 'array', 'max:100'], 'locations.*.latitude' => ['required', 'numeric', 'between:-90,90'], 'locations.*.longitude' => ['required', 'numeric', 'between:-180,180'], 'locations.*.accuracy' => ['nullable', 'numeric', 'min:0', 'max:10000'], 'locations.*.captured_at' => ['required', 'date']]);
        $shift = TimekeepingLog::where('user_id', $request->user()->id)->where('status', 'clocked_in')->latest()->firstOrFail();
        $active = FieldVisit::where('field_manager_id', $request->user()->id)->where('state', FieldVisit::STATE_ACTIVE)->first();
        foreach ($data['locations'] as $point) {
            RiderLocation::firstOrCreate(['rider_id' => $request->user()->id, 'captured_at' => Carbon::parse($point['captured_at'])], ['delivery_record_id' => $active?->delivery_record_id, 'timekeeping_log_id' => $shift->id, 'latitude' => $point['latitude'], 'longitude' => $point['longitude'], 'accuracy' => $point['accuracy'] ?? null, 'source' => 'mobile_v2']);
        }
        $request->user()->update(['last_seen_at' => now()]);
        return response()->json(['data' => ['accepted' => count($data['locations'])]], 201);
    }

    private function eventData(Request $request): array
    {
        return $request->validate(['installation_id' => ['required', 'uuid'], 'event_uuid' => ['required', 'uuid'], 'device_sequence' => ['required', 'integer', 'min:0'], 'client_occurred_at' => ['required', 'date'], 'latitude' => ['required', 'numeric', 'between:-90,90'], 'longitude' => ['required', 'numeric', 'between:-180,180']]);
    }

    private function event(Request $request, FieldVisit $visit, array $data, string $type, ?int $deviceId = null): void
    {
        $deviceId ??= $request->user()->mobileDevices()->where('installation_id', $data['installation_id'])->value('id');
        MobileActivityEvent::firstOrCreate(['event_uuid' => $data['event_uuid']], ['user_id' => $request->user()->id, 'mobile_device_id' => $deviceId, 'field_visit_id' => $visit->id, 'device_sequence' => $data['device_sequence'], 'type' => $type, 'client_occurred_at' => $data['client_occurred_at'], 'server_received_at' => now(), 'latitude' => $data['latitude'], 'longitude' => $data['longitude']]);
    }

    private function authorizeVisit(Request $request, FieldVisit $visit): void
    {
        abort_unless(
            (string) $visit->field_manager_id === (string) $request->user()->getKey(),
            403,
            'This assignment is no longer assigned to your field manager account. Refresh your queue.'
        );
    }

    private function payload(FieldVisit $visit, bool $details = false): array
    {
        $record = $visit->deliveryRecord;
        $payload = ['id' => $visit->id, 'assignment_type' => $visit->assignment_type, 'state' => $visit->state, 'queue_position' => $visit->queue_position, 'queue_version' => $visit->queue_version, 'visit_started_at' => $visit->visit_started_at?->toIso8601String(), 'finalized_at' => $visit->finalized_at?->toIso8601String(), 'service_duration_seconds' => $visit->service_duration_seconds, 'tracking_number' => $record->tracking_number, 'client_name' => $record->client_name, 'address' => $record->address, 'campaign' => $record->campaign, 'priority' => $record->priority, 'scheduled_at' => $record->scheduled_at?->toIso8601String(), 'destination_latitude' => $record->destination_latitude, 'destination_longitude' => $record->destination_longitude];
        if (! $details) return $payload;
        $permit = Crypt::encryptString(json_encode(['visit_id' => $visit->id, 'field_manager_id' => $visit->field_manager_id, 'queue_version' => $visit->queue_version, 'expires_at' => now()->addHours(18)->timestamp]));
        return [...$payload, 'offline_permit' => $permit, 'items' => $record->items->map(fn ($item) => ['id' => $item->id, 'name' => $item->name, 'reference' => $item->reference, 'quantity' => $item->quantity, 'notes' => $item->notes]), 'interview_template' => $visit->interviewTemplate ? ['id' => $visit->interviewTemplate->id, 'name' => $visit->interviewTemplate->name, 'description' => $visit->interviewTemplate->description, 'questions' => $visit->interviewTemplate->questions->map(fn ($question) => ['id' => $question->id, 'label' => $question->label, 'type' => $question->type, 'options' => $question->options, 'required' => $question->is_required, 'position' => $question->position])] : null];
    }
}
