<?php

namespace App\Http\Controllers;

use App\Models\DeliveryRecord;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class RiderController extends Controller
{
    public function index()
    {
        $activeStatuses = [DeliveryRecord::STATUS_OFFERED, DeliveryRecord::STATUS_ACCEPTED, DeliveryRecord::STATUS_PICKED_UP, DeliveryRecord::STATUS_IN_TRANSIT];
        return Inertia::render('Riders/Index', [
            'riders' => User::where('role', User::ROLE_RIDER)->withCount(['assignedDeliveryRecords as active_deliveries_count' => fn ($q) => $q->whereIn('status', $activeStatuses)])->with(['riderLocations' => fn ($q) => $q->latest('captured_at')->limit(1), 'shifts' => fn ($q) => $q->latest('clocked_in_at')])->orderByRaw("CASE WHEN approval_status = 'pending' THEN 0 ELSE 1 END")->orderBy('name')->get()->map(fn (User $rider) => [
                ...$rider->toArray(),
                'current_shift' => optional($rider->shifts->firstWhere('status', 'clocked_in'), fn ($shift) => ['id' => $shift->id, 'clocked_in_at' => $shift->clocked_in_at?->toIso8601String(), 'last_heartbeat_at' => $shift->last_heartbeat_at?->toIso8601String()]),
            ]),
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate(['name' => ['required', 'string', 'max:255'], 'email' => ['required', 'email', 'unique:users,email'], 'password' => ['required', 'string', 'min:8'], 'availability' => ['required', Rule::in(['available', 'unavailable'])]]);
        User::create([...$data, 'role' => User::ROLE_RIDER, 'is_active' => true, 'approval_status' => 'approved', 'approved_at' => now(), 'approved_by' => $request->user()->id]);
        return back()->with('success', 'Field manager account created.');
    }

    public function update(Request $request, User $rider)
    {
        abort_unless($rider->isRider(), 404);
        $data = $request->validate(['name' => ['required', 'string', 'max:255'], 'email' => ['required', 'email', Rule::unique('users')->ignore($rider->id)], 'password' => ['nullable', 'string', 'min:8'], 'availability' => ['required', Rule::in(['available', 'unavailable'])], 'is_active' => ['boolean']]);
        if (blank($data['password'] ?? null)) unset($data['password']);
        $rider->update($data);
        return back()->with('success', 'Field manager updated.');
    }

    public function approve(Request $request, User $rider)
    {
        abort_unless($rider->isRider(), 404);
        $rider->update(['approval_status' => 'approved', 'approved_at' => now(), 'approved_by' => $request->user()->id, 'rejected_at' => null, 'rejection_reason' => null, 'is_active' => true]);
        return back()->with('success', "{$rider->name} is approved for mobile field operations.");
    }

    public function reject(Request $request, User $rider)
    {
        abort_unless($rider->isRider(), 404);
        $data = $request->validate(['reason' => ['required', 'string', 'max:1000']]);
        $rider->tokens()->delete();
        $rider->mobileDevices()->update(['revoked_at' => now(), 'push_token' => null]);
        $rider->update(['approval_status' => 'rejected', 'rejected_at' => now(), 'rejection_reason' => $data['reason'], 'is_active' => false, 'availability' => 'unavailable']);
        return back()->with('success', "{$rider->name}'s registration was rejected.");
    }

    public function suspend(Request $request, User $rider)
    {
        abort_unless($rider->isRider(), 404);
        $rider->tokens()->delete();
        $rider->mobileDevices()->update(['revoked_at' => now(), 'push_token' => null]);
        $rider->update(['approval_status' => 'suspended', 'is_active' => false, 'availability' => 'unavailable']);
        return back()->with('success', "{$rider->name}'s mobile access was suspended.");
    }
}
