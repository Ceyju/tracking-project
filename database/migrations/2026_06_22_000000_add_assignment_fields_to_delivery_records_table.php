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
            if (! Schema::hasColumn('delivery_records', 'date')) {
                $table->date('date')->nullable()->after('id');
            }

            if (! Schema::hasColumn('delivery_records', 'campaign')) {
                $table->string('campaign')->nullable()->after('date');
            }

            if (! Schema::hasColumn('delivery_records', 'client_name')) {
                $table->string('client_name')->nullable()->after('campaign');
            }

            if (! Schema::hasColumn('delivery_records', 'account_number')) {
                $table->string('account_number')->nullable()->after('client_name');
            }

            if (! Schema::hasColumn('delivery_records', 'address')) {
                $table->string('address', 500)->nullable()->after('account_number');
            }

            if (! Schema::hasColumn('delivery_records', 'informant_name')) {
                $table->string('informant_name')->nullable()->after('address');
            }

            if (! Schema::hasColumn('delivery_records', 'remarks')) {
                $table->text('remarks')->nullable()->after('informant_name');
            }

            if (! Schema::hasColumn('delivery_records', 'new_info_gathered')) {
                $table->text('new_info_gathered')->nullable()->after('remarks');
            }

            if (! Schema::hasColumn('delivery_records', 'assigned_rider')) {
                $table->string('assigned_rider')->nullable()->after('new_info_gathered');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        $columns = collect([
            'date',
            'campaign',
            'client_name',
            'account_number',
            'address',
            'informant_name',
            'remarks',
            'new_info_gathered',
            'assigned_rider',
        ])->filter(fn (string $column) => Schema::hasColumn('delivery_records', $column))->all();

        if ($columns === []) {
            return;
        }

        Schema::table('delivery_records', function (Blueprint $table) use ($columns) {
            $table->dropColumn($columns);
        });
    }
};
