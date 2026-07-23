<?php

namespace Tests\Feature;

use App\Models\DeliveryProof;
use App\Models\DeliveryRecord;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class DeliveryWorkflowTest extends TestCase
{
    use RefreshDatabase;

    public function test_team_lead_can_create_assignment_with_tracking_link(): void
    {
        $teamLead = User::factory()->teamLead()->create();
        $rider = User::factory()->rider()->create(['name' => 'Rider One']);

        $response = $this
            ->actingAs($teamLead)
            ->post(route('records.store'), [
                'date' => '2026-06-22',
                'campaign' => 'Field verification',
                'client_name' => 'Client A',
                'account_number' => 'ACCT-10001',
                'address' => '123 Main Street',
                'informant_name' => 'Informant',
                'remarks' => 'Internal remark',
                'new_info_gathered' => 'Private new info',
                'assigned_rider' => $rider->name,
                'assigned_rider_id' => $rider->id,
            ]);

        $response->assertRedirect(route('records.index'));

        $record = DeliveryRecord::first();

        $this->assertNotNull($record->tracking_number);
        $this->assertNotNull($record->tracking_token);
        $this->assertSame(DeliveryRecord::STATUS_ACCEPTED, $record->status);
        $this->assertSame($rider->id, $record->assigned_rider_id);
        $this->assertDatabaseHas('field_visits', ['delivery_record_id' => $record->id, 'field_manager_id' => $rider->id, 'state' => 'queued']);
    }

    public function test_rider_api_only_returns_assigned_jobs(): void
    {
        $rider = User::factory()->rider()->create();
        $otherRider = User::factory()->rider()->create();
        $assigned = DeliveryRecord::factory()->create(['assigned_rider_id' => $rider->id]);
        DeliveryRecord::factory()->create(['assigned_rider_id' => $otherRider->id]);

        $response = $this
            ->actingAs($rider, 'sanctum')
            ->getJson('/api/rider/assignments');

        $response
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $assigned->id);
    }

    public function test_rider_can_move_assignment_in_transit(): void
    {
        $rider = User::factory()->rider()->create();
        $record = DeliveryRecord::factory()->create(['assigned_rider_id' => $rider->id]);

        $response = $this
            ->actingAs($rider, 'sanctum')
            ->patchJson("/api/rider/assignments/{$record->id}/status", [
                'status' => DeliveryRecord::STATUS_IN_TRANSIT,
                'latitude' => 14.5995,
                'longitude' => 120.9842,
            ]);

        $response
            ->assertOk()
            ->assertJsonPath('data.status', DeliveryRecord::STATUS_IN_TRANSIT);

        $this->assertDatabaseHas('delivery_events', [
            'delivery_record_id' => $record->id,
            'status' => DeliveryRecord::STATUS_IN_TRANSIT,
        ]);
    }

    public function test_rider_must_upload_proof_before_marking_delivered(): void
    {
        $rider = User::factory()->rider()->create();
        $record = DeliveryRecord::factory()->create(['assigned_rider_id' => $rider->id]);

        $response = $this
            ->actingAs($rider, 'sanctum')
            ->patchJson("/api/rider/assignments/{$record->id}/delivered");

        $response->assertStatus(422);
        $this->assertNotSame(DeliveryRecord::STATUS_DELIVERED, $record->fresh()->status);
    }

    public function test_rider_can_upload_proof_and_mark_delivered(): void
    {
        Storage::fake('public');

        $rider = User::factory()->rider()->create();
        $record = DeliveryRecord::factory()->create(['assigned_rider_id' => $rider->id]);

        $uploadResponse = $this
            ->actingAs($rider, 'sanctum')
            ->postJson("/api/rider/assignments/{$record->id}/proofs", [
                'photo' => UploadedFile::fake()->image('proof.jpg'),
                'latitude' => 14.5995,
                'longitude' => 120.9842,
            ]);

        $uploadResponse->assertCreated();
        $this->assertDatabaseCount('delivery_proofs', 1);

        $deliveredResponse = $this
            ->actingAs($rider, 'sanctum')
            ->patchJson("/api/rider/assignments/{$record->id}/delivered");

        $deliveredResponse
            ->assertOk()
            ->assertJsonPath('data.status', DeliveryRecord::STATUS_DELIVERED);

        $this->assertNotNull($record->fresh()->delivered_at);
    }

    public function test_public_tracking_hides_internal_fields(): void
    {
        Storage::fake('public');

        $rider = User::factory()->rider()->create();
        $record = DeliveryRecord::factory()->create([
            'assigned_rider_id' => $rider->id,
            'remarks' => 'Secret internal remark',
            'new_info_gathered' => 'Private field intelligence',
            'status' => DeliveryRecord::STATUS_DELIVERED,
            'delivered_at' => now(),
        ]);

        DeliveryProof::factory()->create([
            'delivery_record_id' => $record->id,
            'uploaded_by' => $rider->id,
            'latitude' => 14.5995,
            'longitude' => 120.9842,
        ]);

        $response = $this->get(route('tracking.show', $record->tracking_token));

        $response
            ->assertOk()
            ->assertDontSee('Secret internal remark')
            ->assertDontSee('Private field intelligence')
            ->assertSee($record->tracking_number);
    }
}
