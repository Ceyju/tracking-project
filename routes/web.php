<?php

use App\Http\Controllers\ClientController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DeliveryRecordController;
use App\Http\Controllers\EvidenceController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\PublicTrackingController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\RiderController;
use App\Http\Controllers\SettingsController;
use App\Http\Controllers\SimulatorController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', fn () => Inertia::render('Welcome', ['canLogin' => Route::has('login'), 'canRegister' => Route::has('register')]))->name('home');
Route::get('/track', [PublicTrackingController::class, 'lookup'])->name('tracking.lookup');
Route::post('/track', [PublicTrackingController::class, 'search'])->name('tracking.search');
Route::get('/track/{trackingToken}', [PublicTrackingController::class, 'show'])->name('tracking.show');
Route::get('/track/{trackingToken}/evidence/{deliveryProof}/{kind}', [EvidenceController::class, 'public'])
    ->where('kind', 'photo|signature')->name('tracking.evidence');

Route::middleware(['auth', 'admin'])->group(function () {
    Route::get('/dashboard', DashboardController::class)->name('dashboard');
    Route::resource('records', DeliveryRecordController::class)
        ->only(['index', 'store', 'show', 'update', 'destroy'])
        ->parameters(['records' => 'deliveryRecord']);
    Route::get('/evidence/{deliveryProof}/{kind}', [EvidenceController::class, 'admin'])
        ->where('kind', 'photo|signature')->name('evidence.show');
    Route::resource('clients', ClientController::class)->only(['index', 'store', 'update', 'destroy']);
    Route::resource('riders', RiderController::class)->only(['index', 'store', 'update'])->parameters(['riders' => 'rider']);
    Route::patch('/riders/{rider}/approve', [RiderController::class, 'approve'])->name('riders.approve');
    Route::patch('/riders/{rider}/reject', [RiderController::class, 'reject'])->name('riders.reject');
    Route::patch('/riders/{rider}/suspend', [RiderController::class, 'suspend'])->name('riders.suspend');
    Route::get('/reports', [ReportController::class, 'index'])->name('reports.index');
    Route::get('/reports.csv', [ReportController::class, 'csv'])->name('reports.csv');
    Route::get('/reports.pdf', [ReportController::class, 'pdf'])->name('reports.pdf');
    Route::get('/settings', [SettingsController::class, 'index'])->name('settings.index');
    Route::patch('/settings', [SettingsController::class, 'update'])->name('settings.update');
    Route::post('/simulator/{deliveryRecord}', [SimulatorController::class, 'update'])->name('simulator.update');
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

require __DIR__.'/auth.php';
