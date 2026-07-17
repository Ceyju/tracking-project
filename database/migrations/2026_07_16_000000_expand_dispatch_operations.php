<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('clients', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('account_number')->nullable()->index();
            $table->string('contact_name')->nullable();
            $table->string('contact_email')->nullable();
            $table->string('contact_phone', 50)->nullable();
            $table->string('address', 500);
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->text('notes')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::table('delivery_records', function (Blueprint $table) {
            $table->foreignId('client_id')->nullable()->after('campaign')->constrained()->nullOnDelete();
            $table->string('priority', 20)->default('normal')->after('date');
            $table->timestamp('scheduled_at')->nullable()->after('date');
            $table->string('origin_address', 500)->nullable()->after('address');
            $table->decimal('origin_latitude', 10, 7)->nullable()->after('origin_address');
            $table->decimal('origin_longitude', 10, 7)->nullable()->after('origin_latitude');
            $table->decimal('destination_latitude', 10, 7)->nullable()->after('origin_longitude');
            $table->decimal('destination_longitude', 10, 7)->nullable()->after('destination_latitude');
            $table->timestamp('offered_at')->nullable()->after('status');
            $table->timestamp('accepted_at')->nullable()->after('offered_at');
            $table->timestamp('picked_up_at')->nullable()->after('accepted_at');
            $table->timestamp('failed_at')->nullable()->after('delivered_at');
            $table->timestamp('cancelled_at')->nullable()->after('failed_at');
        });

        Schema::create('delivery_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('delivery_record_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('reference')->nullable();
            $table->unsignedInteger('quantity')->default(1);
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('delivery_offers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('delivery_record_id')->constrained()->cascadeOnDelete();
            $table->foreignId('rider_id')->constrained('users')->cascadeOnDelete();
            $table->string('status', 20)->default('pending')->index();
            $table->timestamp('offered_at');
            $table->timestamp('expires_at')->nullable();
            $table->timestamp('responded_at')->nullable();
            $table->text('response_note')->nullable();
            $table->timestamps();
        });

        Schema::create('rider_locations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('rider_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('delivery_record_id')->nullable()->constrained()->cascadeOnDelete();
            $table->decimal('latitude', 10, 7);
            $table->decimal('longitude', 10, 7);
            $table->decimal('accuracy', 8, 2)->nullable();
            $table->string('source', 20)->default('mobile');
            $table->timestamp('captured_at')->index();
            $table->timestamps();
            $table->index(['rider_id', 'captured_at']);
        });

        Schema::create('operational_settings', function (Blueprint $table) {
            $table->id();
            $table->string('office_name')->default('MK Geo Office');
            $table->string('office_address', 500)->default('Manila, Philippines');
            $table->decimal('office_latitude', 10, 7)->default(14.5995000);
            $table->decimal('office_longitude', 10, 7)->default(120.9842000);
            $table->string('tile_url')->default('https://tile.openstreetmap.org/{z}/{x}/{y}.png');
            $table->string('tile_attribution')->default('© OpenStreetMap contributors');
            $table->unsignedInteger('poll_seconds')->default(15);
            $table->unsignedInteger('stale_seconds')->default(60);
            $table->unsignedInteger('offline_seconds')->default(300);
            $table->unsignedInteger('location_retention_days')->default(90);
            $table->boolean('mock_mode')->default(false);
            $table->timestamps();
        });

        Schema::table('users', function (Blueprint $table) {
            $table->string('availability', 20)->default('available')->after('role');
            $table->boolean('is_active')->default(true)->after('availability');
            $table->timestamp('last_seen_at')->nullable()->after('is_active');
        });

        Schema::table('delivery_proofs', function (Blueprint $table) {
            $table->string('recipient_name')->nullable()->after('uploaded_by');
            $table->string('signature_disk')->nullable()->after('path');
            $table->string('signature_path')->nullable()->after('signature_disk');
        });

        Schema::table('delivery_events', function (Blueprint $table) {
            $table->string('source', 20)->default('system')->after('label');
            $table->text('notes')->nullable()->after('source');
        });

        DB::table('delivery_records')->orderBy('id')->get()->each(function ($record) {
            $clientId = DB::table('clients')->where('name', $record->client_name)->where('address', $record->address)->value('id');
            if (! $clientId) {
                $clientId = DB::table('clients')->insertGetId([
                    'name' => $record->client_name ?: 'Legacy client',
                    'account_number' => $record->account_number,
                    'address' => $record->address ?: 'Address not recorded',
                    'is_active' => true,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }

            DB::table('delivery_records')->where('id', $record->id)->update([
                'client_id' => $clientId,
                'status' => $record->status === 'assigned' ? 'offered' : $record->status,
                'offered_at' => $record->assigned_rider_id ? ($record->created_at ?: now()) : null,
            ]);

            DB::table('delivery_items')->insert([
                'delivery_record_id' => $record->id,
                'name' => $record->campaign ?: 'Legacy file package',
                'quantity' => 1,
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            if ($record->assigned_rider_id) {
                DB::table('delivery_offers')->insert([
                    'delivery_record_id' => $record->id,
                    'rider_id' => $record->assigned_rider_id,
                    'status' => in_array($record->status, ['in_transit', 'delivered'], true) ? 'accepted' : 'pending',
                    'offered_at' => $record->created_at ?: now(),
                    'responded_at' => in_array($record->status, ['in_transit', 'delivered'], true) ? ($record->updated_at ?: now()) : null,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        });
    }

    public function down(): void
    {
        Schema::table('delivery_events', fn (Blueprint $table) => $table->dropColumn(['source', 'notes']));
        Schema::table('delivery_proofs', fn (Blueprint $table) => $table->dropColumn(['recipient_name', 'signature_disk', 'signature_path']));
        Schema::table('users', fn (Blueprint $table) => $table->dropColumn(['availability', 'is_active', 'last_seen_at']));
        Schema::dropIfExists('operational_settings');
        Schema::dropIfExists('rider_locations');
        Schema::dropIfExists('delivery_offers');
        Schema::dropIfExists('delivery_items');
        Schema::table('delivery_records', function (Blueprint $table) {
            $table->dropConstrainedForeignId('client_id');
            $table->dropColumn(['priority', 'scheduled_at', 'origin_address', 'origin_latitude', 'origin_longitude', 'destination_latitude', 'destination_longitude', 'offered_at', 'accepted_at', 'picked_up_at', 'failed_at', 'cancelled_at']);
        });
        Schema::dropIfExists('clients');
    }
};
