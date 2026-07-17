<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('delivery_records', function (Blueprint $table) {
            if (! Schema::hasColumn('delivery_records', 'tracking_number')) {
                $table->string('tracking_number')->nullable()->unique()->after('id');
            }

            if (! Schema::hasColumn('delivery_records', 'tracking_token')) {
                $table->string('tracking_token', 64)->nullable()->unique()->after('tracking_number');
            }

            if (! Schema::hasColumn('delivery_records', 'status')) {
                $table->string('status')->default('assigned')->after('assigned_rider');
            }

            if (! Schema::hasColumn('delivery_records', 'assigned_rider_id')) {
                $table->foreignId('assigned_rider_id')
                    ->nullable()
                    ->after('assigned_rider')
                    ->constrained('users')
                    ->nullOnDelete();
            }

            if (! Schema::hasColumn('delivery_records', 'delivered_at')) {
                $table->timestamp('delivered_at')->nullable()->after('status');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('delivery_records', function (Blueprint $table) {
            if (Schema::hasColumn('delivery_records', 'assigned_rider_id')) {
                $table->dropConstrainedForeignId('assigned_rider_id');
            }

            foreach (['tracking_number', 'tracking_token', 'status', 'delivered_at'] as $column) {
                if (Schema::hasColumn('delivery_records', $column)) {
                    $table->dropColumn($column);
                }
            }
        });
    }
};
