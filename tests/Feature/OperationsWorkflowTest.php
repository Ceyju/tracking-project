<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\DeliveryOffer;
use App\Models\DeliveryRecord;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class OperationsWorkflowTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_create_client_and_multi_file_offer(): void
    {
        $admin = User::factory()->teamLead()->create();
        $rider = User::factory()->rider()->create();
        $client = Client::create(['name' => 'Client North', 'account_number' => 'CL-100', 'address' => '100 North Road', 'latitude' => 14.6, 'longitude' => 120.98]);

        $response = $this->actingAs($admin)->post(route('records.store'), [
            'date' => now()->toDateString(), 'campaign' => 'Contract delivery', 'client_id' => $client->id,
            'assigned_rider_id' => $rider->id, 'assigned_rider' => $rider->name,
            'items' => [['name' => 'Signed contract', 'reference' => 'DOC-01', 'quantity' => 1], ['name' => 'Disclosure pack', 'quantity' => 2]],
        ]);

        $response->assertRedirect(route('records.index'));
        $record = DeliveryRecord::first();
        $this->assertSame(DeliveryRecord::STATUS_ACCEPTED, $record->status);
        $this->assertCount(2, $record->items);
        $this->assertDatabaseHas('delivery_offers', ['delivery_record_id' => $record->id, 'rider_id' => $rider->id, 'status' => DeliveryOffer::ACCEPTED]);
        $this->assertDatabaseHas('field_visits', ['delivery_record_id' => $record->id, 'field_manager_id' => $rider->id, 'queue_position' => 1]);

        $visit = $record->fieldVisit()->firstOrFail();
        $this->actingAs($rider, 'sanctum')
            ->getJson("/api/v2/mobile/assignments/{$visit->id}")
            ->assertOk()
            ->assertJsonPath('data.client_name', 'Client North')
            ->assertJsonPath('data.items.0.name', 'Signed contract');
    }

    public function test_rider_can_accept_offer_and_follow_custody_sequence(): void
    {
        $rider = User::factory()->rider()->create();
        $record = DeliveryRecord::factory()->create(['assigned_rider_id' => $rider->id, 'status' => DeliveryRecord::STATUS_OFFERED]);
        $record->offers()->create(['rider_id' => $rider->id, 'status' => DeliveryOffer::PENDING, 'offered_at' => now()]);

        $this->actingAs($rider, 'sanctum')->postJson("/api/v1/rider/assignments/{$record->id}/accept")->assertOk()->assertJsonPath('data.status', DeliveryRecord::STATUS_ACCEPTED);
        $this->actingAs($rider, 'sanctum')->patchJson("/api/v1/rider/assignments/{$record->id}/status", ['status' => DeliveryRecord::STATUS_PICKED_UP])->assertOk();
        $this->actingAs($rider, 'sanctum')->patchJson("/api/v1/rider/assignments/{$record->id}/status", ['status' => DeliveryRecord::STATUS_IN_TRANSIT])->assertOk();
    }

    public function test_v1_location_rejects_duplicates_and_out_of_order_samples(): void
    {
        $rider = User::factory()->rider()->create();
        $record = DeliveryRecord::factory()->create(['assigned_rider_id' => $rider->id, 'status' => DeliveryRecord::STATUS_ACCEPTED]);
        $captured = now()->startOfSecond();

        $this->actingAs($rider, 'sanctum')->postJson("/api/v1/rider/assignments/{$record->id}/locations", ['latitude' => 14.6, 'longitude' => 120.98, 'accuracy' => 8, 'captured_at' => $captured->toIso8601String()])->assertCreated();
        $this->actingAs($rider, 'sanctum')->postJson("/api/v1/rider/assignments/{$record->id}/locations", ['latitude' => 14.6, 'longitude' => 120.98, 'captured_at' => $captured->toIso8601String()])->assertConflict();
        $this->actingAs($rider, 'sanctum')->postJson("/api/v1/rider/assignments/{$record->id}/locations", ['latitude' => 14.6, 'longitude' => 120.98, 'captured_at' => $captured->copy()->subMinute()->toIso8601String()])->assertStatus(422);
    }

    public function test_v1_completion_requires_recipient_photo_and_signature(): void
    {
        Storage::fake('public');
        $rider = User::factory()->rider()->create();
        $record = DeliveryRecord::factory()->create(['assigned_rider_id' => $rider->id, 'status' => DeliveryRecord::STATUS_IN_TRANSIT]);

        $this->actingAs($rider, 'sanctum')->postJson("/api/v1/rider/assignments/{$record->id}/proofs", ['photo' => UploadedFile::fake()->image('proof.jpg')])->assertStatus(422);
        $this->actingAs($rider, 'sanctum')->postJson("/api/v1/rider/assignments/{$record->id}/proofs", ['recipient_name' => 'A. Recipient', 'photo' => UploadedFile::fake()->image('proof.jpg'), 'signature' => UploadedFile::fake()->image('signature.png', 600, 200)])->assertCreated();
        $this->actingAs($rider, 'sanctum')->patchJson("/api/v1/rider/assignments/{$record->id}/delivered")->assertOk()->assertJsonPath('data.status', DeliveryRecord::STATUS_DELIVERED);
    }

    public function test_rider_cannot_open_administration(): void
    {
        $this->actingAs(User::factory()->rider()->create())->get(route('dashboard'))->assertForbidden();
    }
}
