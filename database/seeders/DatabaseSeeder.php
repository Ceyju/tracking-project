<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Client;
use App\Models\DeliveryOffer;
use App\Models\DeliveryRecord;
use App\Models\OperationalSetting;
use App\Models\InterviewTemplate;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // User::factory(10)->create();

        User::updateOrCreate(['email' => 'test@example.com'], [
            'name' => 'Test User',
            'role' => User::ROLE_TEAM_LEAD,
            'password' => Hash::make('password'),
        ]);

        $riders = collect([
            ['name' => 'Demo Field Manager', 'email' => 'rider@example.com'],
            ['name' => 'Mika Santos', 'email' => 'mika@example.com'],
            ['name' => 'Joel Reyes', 'email' => 'joel@example.com'],
        ])->map(fn ($data) => User::updateOrCreate(['email' => $data['email']], [...$data, 'role' => User::ROLE_RIDER, 'availability' => 'available', 'password' => Hash::make('password')]));

        $clients = collect([
            ['name' => 'Northstar Legal', 'account_number' => 'NS-2048', 'contact_name' => 'Ana Cruz', 'address' => 'Makati Avenue, Makati City', 'latitude' => 14.5547, 'longitude' => 121.0244],
            ['name' => 'Harbor Finance', 'account_number' => 'HF-8810', 'contact_name' => 'Marco Lim', 'address' => 'Bonifacio Global City, Taguig', 'latitude' => 14.5508, 'longitude' => 121.0500],
            ['name' => 'Civic Records Office', 'account_number' => 'CR-1092', 'contact_name' => 'Liza Ramos', 'address' => 'Manila City Hall, Ermita', 'latitude' => 14.5906, 'longitude' => 120.9816],
        ])->map(fn ($data) => Client::updateOrCreate(['account_number' => $data['account_number']], $data));

        OperationalSetting::current()->update(['mock_mode' => true]);

        $interviewTemplate = InterviewTemplate::updateOrCreate(['name' => 'Client field interview'], ['description' => 'Standard client verification and interview record.', 'is_active' => true]);
        collect([
            ['label' => 'Purpose of the visit confirmed?', 'type' => 'yes_no', 'position' => 1],
            ['label' => 'Interview outcome', 'type' => 'single_choice', 'options' => ['completed', 'rescheduled', 'declined'], 'position' => 2],
            ['label' => 'Information gathered', 'type' => 'long_text', 'position' => 3],
        ])->each(fn ($question) => $interviewTemplate->questions()->updateOrCreate(['position' => $question['position']], [...$question, 'is_required' => true]));

        if (DeliveryRecord::count() === 0) foreach ([
            [DeliveryRecord::STATUS_OFFERED, 0, 0],
            [DeliveryRecord::STATUS_ACCEPTED, 1, 1],
            [DeliveryRecord::STATUS_PICKED_UP, 2, 2],
            [DeliveryRecord::STATUS_IN_TRANSIT, 0, 1],
            [DeliveryRecord::STATUS_DELIVERED, 1, 2],
            [DeliveryRecord::STATUS_NEEDS_REASSIGNMENT, null, 0],
        ] as $index => [$status, $riderIndex, $clientIndex]) {
            $client = $clients[$clientIndex];
            $rider = $riderIndex === null ? null : $riders[$riderIndex];
            $record = DeliveryRecord::create([
                'date' => now()->subDays($index)->toDateString(), 'scheduled_at' => now()->subDays($index)->setHour(9),
                'campaign' => ['Contract delivery', 'Account verification', 'Signed forms', 'Compliance packet', 'Records return', 'Urgent reassignment'][$index],
                'client_id' => $client->id, 'client_name' => $client->name, 'account_number' => $client->account_number, 'address' => $client->address,
                'destination_latitude' => $client->latitude, 'destination_longitude' => $client->longitude,
                'origin_address' => 'MK Geo Office, Manila', 'origin_latitude' => 14.5995, 'origin_longitude' => 120.9842,
                'assigned_rider_id' => $rider?->id, 'assigned_rider' => $rider?->name ?? 'Unassigned', 'status' => $status,
                'priority' => $index === 5 ? 'urgent' : 'normal', 'offered_at' => $rider ? now()->subHours(2) : null,
                'accepted_at' => in_array($status, [DeliveryRecord::STATUS_ACCEPTED, DeliveryRecord::STATUS_PICKED_UP, DeliveryRecord::STATUS_IN_TRANSIT, DeliveryRecord::STATUS_DELIVERED]) ? now()->subHour() : null,
                'picked_up_at' => in_array($status, [DeliveryRecord::STATUS_PICKED_UP, DeliveryRecord::STATUS_IN_TRANSIT, DeliveryRecord::STATUS_DELIVERED]) ? now()->subMinutes(45) : null,
                'delivered_at' => $status === DeliveryRecord::STATUS_DELIVERED ? now()->subMinutes(5) : null,
            ]);
            $record->items()->createMany([['name' => 'Client file envelope', 'reference' => 'FILE-'.str_pad($index + 1, 3, '0', STR_PAD_LEFT), 'quantity' => 1], ['name' => 'Supporting documents', 'quantity' => 2]]);
            if ($rider) $record->offers()->create(['rider_id' => $rider->id, 'status' => $status === DeliveryRecord::STATUS_OFFERED ? DeliveryOffer::PENDING : DeliveryOffer::ACCEPTED, 'offered_at' => now()->subHours(2), 'responded_at' => $status === DeliveryRecord::STATUS_OFFERED ? null : now()->subHour()]);
            if ($rider && in_array($status, [DeliveryRecord::STATUS_ACCEPTED, DeliveryRecord::STATUS_PICKED_UP, DeliveryRecord::STATUS_IN_TRANSIT], true)) {
                $record->locations()->create(['rider_id' => $rider->id, 'latitude' => 14.5995 + ($index * .003), 'longitude' => 120.9842 + ($index * .004), 'accuracy' => 8, 'source' => 'mock', 'captured_at' => now()->subSeconds($index * 20)]);
                $rider->update(['last_seen_at' => now()->subSeconds($index * 20), 'availability' => 'busy']);
            }
        }
    }
}
