<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\FieldVisit;
use App\Models\MobileActivityEvent;
use App\Models\MobileDevice;
use App\Models\TimekeepingLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class MobileShiftController extends Controller
{
    public function current(Request $request): JsonResponse
    {
        $shift = TimekeepingLog::where('user_id', $request->user()->id)->where('status', 'clocked_in')->latest('clocked_in_at')->first();
        return response()->json(['data' => $shift ? $this->payload($shift) : null]);
    }

    public function clockIn(Request $request): JsonResponse
    {
        $data = $this->validatedEvent($request);
        abort_if(TimekeepingLog::where('user_id', $request->user()->id)->where('status', 'clocked_in')->exists(), 409, 'You are already clocked in.');
        $device = $this->device($request, $data['installation_id']);

        $shift = DB::transaction(function () use ($request, $data, $device) {
            $shift = TimekeepingLog::create(['user_id' => $request->user()->id, 'mobile_device_id' => $device->id, 'status' => 'clocked_in', 'clocked_in_at' => $data['client_occurred_at'], 'last_heartbeat_at' => now(), 'clock_in_latitude' => $data['latitude'], 'clock_in_longitude' => $data['longitude']]);
            $request->user()->update(['availability' => 'available', 'last_seen_at' => now()]);
            $this->event($request, $data, 'clock_in', $device, $shift);
            return $shift;
        });

        return response()->json(['data' => $this->payload($shift)], 201);
    }

    public function heartbeat(Request $request): JsonResponse
    {
        $data = $this->validatedEvent($request);
        $shift = TimekeepingLog::where('user_id', $request->user()->id)->where('status', 'clocked_in')->latest()->firstOrFail();
        $device = $this->device($request, $data['installation_id']);
        $shift->update(['last_heartbeat_at' => now()]);
        $request->user()->update(['last_seen_at' => now()]);
        $this->event($request, $data, 'heartbeat', $device, $shift);
        return response()->json(['data' => $this->payload($shift)]);
    }

    public function clockOut(Request $request): JsonResponse
    {
        $data = $this->validatedEvent($request);
        $shift = TimekeepingLog::where('user_id', $request->user()->id)->where('status', 'clocked_in')->latest()->firstOrFail();
        abort_if(FieldVisit::where('field_manager_id', $request->user()->id)->where('state', FieldVisit::STATE_ACTIVE)->exists(), 422, 'Finalize the active client visit before clocking out.');
        $device = $this->device($request, $data['installation_id']);

        DB::transaction(function () use ($request, $data, $device, $shift) {
            $shift->update(['status' => 'clocked_out', 'clocked_out_at' => $data['client_occurred_at'], 'clock_out_latitude' => $data['latitude'], 'clock_out_longitude' => $data['longitude'], 'last_heartbeat_at' => now()]);
            $request->user()->update(['availability' => 'unavailable', 'last_seen_at' => now()]);
            $this->event($request, $data, 'clock_out', $device, $shift);
        });
        return response()->json(['data' => $this->payload($shift->fresh())]);
    }

    private function validatedEvent(Request $request): array
    {
        return $request->validate(['installation_id' => ['required', 'uuid'], 'event_uuid' => ['required', 'uuid'], 'device_sequence' => ['required', 'integer', 'min:0'], 'client_occurred_at' => ['required', 'date'], 'latitude' => ['required', 'numeric', 'between:-90,90'], 'longitude' => ['required', 'numeric', 'between:-180,180']]);
    }

    private function device(Request $request, string $installationId): MobileDevice
    {
        return $request->user()->mobileDevices()->where('installation_id', $installationId)->whereNull('revoked_at')->firstOrFail();
    }

    private function event(Request $request, array $data, string $type, MobileDevice $device, TimekeepingLog $shift): void
    {
        MobileActivityEvent::firstOrCreate(['event_uuid' => $data['event_uuid']], ['user_id' => $request->user()->id, 'mobile_device_id' => $device->id, 'timekeeping_log_id' => $shift->id, 'device_sequence' => $data['device_sequence'], 'type' => $type, 'client_occurred_at' => $data['client_occurred_at'], 'server_received_at' => now(), 'latitude' => $data['latitude'], 'longitude' => $data['longitude']]);
    }

    private function payload(TimekeepingLog $shift): array
    {
        return ['id' => $shift->id, 'status' => $shift->status, 'clocked_in_at' => $shift->clocked_in_at?->toIso8601String(), 'clocked_out_at' => $shift->clocked_out_at?->toIso8601String(), 'last_heartbeat_at' => $shift->last_heartbeat_at?->toIso8601String()];
    }
}
