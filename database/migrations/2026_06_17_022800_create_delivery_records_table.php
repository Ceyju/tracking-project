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
        if (Schema::hasTable('delivery_records')) {
            return;
        }

        Schema::create('delivery_records', function (Blueprint $table) {
            $table->id();
            $table->date('date');
            $table->string('campaign');
            $table->string('client_name');
            $table->string('account_number');
            $table->string('address', 500);
            $table->string('informant_name')->nullable();
            $table->text('remarks')->nullable();
            $table->text('new_info_gathered')->nullable();
            $table->string('assigned_rider');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('delivery_records');
    }
};
