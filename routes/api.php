<?php

use App\Http\Controllers\Api\RiderAssignmentController;
use App\Http\Controllers\Api\MobileAssignmentController;
use App\Http\Controllers\Api\MobileAuthController;
use App\Http\Controllers\Api\MobileShiftController;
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

Route::prefix('v2/mobile')->name('api.v2.mobile.')->group(function () {
    Route::post('/auth/register', [MobileAuthController::class, 'register'])->middleware('throttle:6,1')->name('auth.register');
    Route::post('/auth/login', [MobileAuthController::class, 'login'])->middleware('throttle:10,1')->name('auth.login');
    Route::post('/auth/refresh', [MobileAuthController::class, 'refresh'])->middleware('throttle:20,1')->name('auth.refresh');

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/me', [MobileAuthController::class, 'me'])->name('me');
        Route::post('/auth/logout', [MobileAuthController::class, 'logout'])->name('auth.logout');

        Route::middleware('approved.field')->group(function () {
            Route::get('/shifts/current', [MobileShiftController::class, 'current'])->name('shifts.current');
            Route::post('/shifts/clock-in', [MobileShiftController::class, 'clockIn'])->name('shifts.clock-in');
            Route::post('/shifts/heartbeat', [MobileShiftController::class, 'heartbeat'])->name('shifts.heartbeat');
            Route::post('/shifts/clock-out', [MobileShiftController::class, 'clockOut'])->name('shifts.clock-out');
            Route::get('/queue', [MobileAssignmentController::class, 'index'])->name('queue');
            Route::get('/assignments/{fieldVisit}', [MobileAssignmentController::class, 'show'])->name('assignments.show');
            Route::post('/assignments/{fieldVisit}/start', [MobileAssignmentController::class, 'start'])->name('assignments.start');
            Route::post('/assignments/{fieldVisit}/responses', [MobileAssignmentController::class, 'responses'])->name('assignments.responses');
            Route::post('/assignments/{fieldVisit}/evidence', [MobileAssignmentController::class, 'evidence'])->name('assignments.evidence');
            Route::post('/assignments/{fieldVisit}/finalize', [MobileAssignmentController::class, 'finalize'])->name('assignments.finalize');
            Route::post('/locations/batch', [MobileAssignmentController::class, 'locations'])->name('locations.batch');
        });
    });
});
