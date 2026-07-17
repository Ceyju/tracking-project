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
        return Inertia::render('Riders/Index', [
            'riders' => User::where('role', User::ROLE_RIDER)->withCount(['assignedDeliveryRecords as active_deliveries_count' => fn ($q) => $q->whereIn('status', [DeliveryRecord::STATUS_OFFERED, DeliveryRecord::STATUS_ACCEPTED, DeliveryRecord::STATUS_PICKED_UP, DeliveryRecord::STATUS_IN_TRANSIT])])->with(['riderLocations' => fn ($q) => $q->latest('captured_at')->limit(1)])->orderBy('name')->get(),
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate(['name' => ['required', 'string', 'max:255'], 'email' => ['required', 'email', 'unique:users,email'], 'password' => ['required', 'string', 'min:8'], 'availability' => ['required', Rule::in(['available', 'unavailable'])]]);
        User::create([...$data, 'role' => User::ROLE_RIDER, 'is_active' => true, 'email_verified_at' => now()]);
        return back()->with('success', 'Rider account created.');
    }

    public function update(Request $request, User $rider)
    {
        abort_unless($rider->isRider(), 404);
        $data = $request->validate(['name' => ['required', 'string', 'max:255'], 'email' => ['required', 'email', Rule::unique('users')->ignore($rider->id)], 'password' => ['nullable', 'string', 'min:8'], 'availability' => ['required', Rule::in(['available', 'unavailable'])], 'is_active' => ['boolean']]);
        if (blank($data['password'] ?? null)) unset($data['password']);
        $rider->update($data);
        return back()->with('success', 'Rider updated.');
    }
}
