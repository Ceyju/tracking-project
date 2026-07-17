<?php

use App\Http\Controllers\Api\RiderAssignmentController;
use Illuminate\Support\Facades\Route;

$riderRoutes = function () {
    Route::get('/assignments', [RiderAssignmentController::class, 'index'])->name('assignments.index');
    Route::get('/assignments/{deliveryRecord}', [RiderAssignmentController::class, 'show'])->name('assignments.show');
    Route::post('/assignments/{deliveryRecord}/accept', [RiderAssignmentController::class, 'acceptOffer'])->name('assignments.accept');
    Route::post('/assignments/{deliveryRecord}/reject', [RiderAssignmentController::class, 'rejectOffer'])->name('assignments.reject');
    Route::patch('/assignments/{deliveryRecord}/status', [RiderAssignmentController::class, 'updateStatus'])->name('assignments.status');
    Route::post('/assignments/{deliveryRecord}/locations', [RiderAssignmentController::class, 'storeLocation'])->name('assignments.locations.store');
    Route::post('/assignments/{deliveryRecord}/proofs', [RiderAssignmentController::class, 'storeProof'])->name('assignments.proofs.store');
    Route::patch('/assignments/{deliveryRecord}/delivered', [RiderAssignmentController::class, 'markDelivered'])->name('assignments.delivered');
};

Route::middleware('auth:sanctum')->prefix('rider')->name('api.rider.')->group($riderRoutes);
Route::middleware('auth:sanctum')->prefix('v1/rider')->name('api.v1.rider.')->group($riderRoutes);
