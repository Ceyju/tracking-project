<?php

namespace App\Http\Controllers;

use App\Models\DeliveryRecord;
use App\Models\OperationalSetting;
use App\Models\RiderLocation;
use App\Models\User;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function __invoke()
    {
        $activeStatuses = [DeliveryRecord::STATUS_OFFERED, DeliveryRecord::STATUS_ACCEPTED, DeliveryRecord::STATUS_PICKED_UP, DeliveryRecord::STATUS_IN_TRANSIT];
        $deliveries = DeliveryRecord::query()->with(['assignedRider', 'client', 'locations' => fn ($q) => $q->latest('captured_at')->limit(1)])->latest()->limit(30)->get();

        return Inertia::render('Dashboard', [
            'metrics' => [
                'attention' => DeliveryRecord::whereIn('status', [DeliveryRecord::STATUS_NEEDS_REASSIGNMENT, DeliveryRecord::STATUS_FAILED])->count(),
                'offered' => DeliveryRecord::where('status', DeliveryRecord::STATUS_OFFERED)->count(),
                'active' => DeliveryRecord::whereIn('status', $activeStatuses)->count(),
                'completed' => DeliveryRecord::where('status', DeliveryRecord::STATUS_DELIVERED)->whereDate('delivered_at', today())->count(),
            ],
            'deliveries' => $deliveries->map(fn ($record) => [
                'id' => $record->id,
                'tracking_number' => $record->tracking_number,
                'client_name' => $record->client?->name ?? $record->client_name,
                'assigned_rider' => $record->assignedRider?->name ?? $record->assigned_rider,
                'status' => $record->status,
                'priority' => $record->priority,
                'latitude' => $record->locations->first()?->latitude,
                'longitude' => $record->locations->first()?->longitude,
                'destination_latitude' => $record->destination_latitude,
                'destination_longitude' => $record->destination_longitude,
                'updated_at' => $record->updated_at?->diffForHumans(),
            ]),
            'riders' => User::query()->where('role', User::ROLE_RIDER)
                ->withCount(['assignedDeliveryRecords as active_deliveries_count' => fn ($q) => $q->whereIn('status', $activeStatuses)])
                ->with(['riderLocations' => fn ($q) => $q->latest('captured_at')->limit(1)])->get()->map(fn ($rider) => [
                'id' => $rider->id,
                'name' => $rider->name,
                'availability' => $rider->availability,
                'last_seen_at' => $rider->last_seen_at?->toIso8601String(),
                'location' => $rider->riderLocations->first(),
                'active_deliveries_count' => $rider->active_deliveries_count,
            ]),
            'settings' => OperationalSetting::current(),
        ]);
    }
}
