<?php

use App\Http\Controllers\ClientController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DeliveryRecordController;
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

Route::middleware(['auth', 'verified', 'admin'])->group(function () {
    Route::get('/dashboard', DashboardController::class)->name('dashboard');
    Route::resource('records', DeliveryRecordController::class)
        ->only(['index', 'store', 'show', 'update', 'destroy'])
        ->parameters(['records' => 'deliveryRecord']);
    Route::resource('clients', ClientController::class)->only(['index', 'store', 'update', 'destroy']);
    Route::resource('riders', RiderController::class)->only(['index', 'store', 'update'])->parameters(['riders' => 'rider']);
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
