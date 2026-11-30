<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\GalleryController;
use App\Http\Controllers\LdrRoomController;

Route::inertia('/', 'Home')->name('home');
Route::inertia('/about', 'About')->name('about');
Route::inertia('/features', 'Features')->name('features');
Route::inertia('/booth', 'Booth')->name('booth');
Route::inertia('/quick-camera', 'QuickCamera')->name('quick-camera');
Route::redirect('/pro', '/ldr')->name('pro.redirect');
Route::inertia('/profile', 'Profile')->name('profile');
Route::inertia('/unauthorized', 'Unauthorized')->name('unauthorized');
Route::redirect('/dashboard', '/')->name('dashboard');

Route::middleware('auth')->group(function () {
    Route::get('/gallery', [GalleryController::class, 'index'])->name('gallery.index');
    Route::post('/gallery', [GalleryController::class, 'store'])->name('gallery.store');
    Route::get('/gallery/{galleryPhoto}/file', [GalleryController::class, 'file'])
        ->whereNumber('galleryPhoto')
        ->name('gallery.photos.file');
    Route::delete('/gallery/{galleryPhoto}', [GalleryController::class, 'destroy'])
        ->whereNumber('galleryPhoto')
        ->name('gallery.photos.destroy');
    Route::get('/ldr', [LdrRoomController::class, 'index'])->name('ldr');
    Route::post('/ldr/rooms', [LdrRoomController::class, 'store'])
        ->middleware('throttle:10,1')
        ->name('ldr.rooms.store');
    Route::post('/ldr/rooms/join', [LdrRoomController::class, 'join'])
        ->middleware('throttle:5,1')
        ->name('ldr.rooms.join');
    Route::get('/ldr/rooms/{room:code}', [LdrRoomController::class, 'show'])
        ->name('ldr.rooms.show');
    Route::get('/ldr/rooms/{room:code}/state', [LdrRoomController::class, 'state'])
        ->name('ldr.rooms.state');
    Route::get('/ldr/rooms/{room:code}/signals', [LdrRoomController::class, 'signals'])
        ->middleware('throttle:120,1')
        ->name('ldr.rooms.signals.index');
    Route::post('/ldr/rooms/{room:code}/signals', [LdrRoomController::class, 'storeSignal'])
        ->middleware('throttle:120,1')
        ->name('ldr.rooms.signals.store');
    Route::post('/ldr/rooms/{room:code}/photos', [LdrRoomController::class, 'storePhoto'])
        ->middleware('throttle:10,1')
        ->name('ldr.rooms.photos.store');
    Route::get('/ldr/rooms/{room:code}/photos/{photo}/file', [LdrRoomController::class, 'file'])
        ->whereNumber('photo')
        ->name('ldr.rooms.photos.file');
    Route::post('/ldr/rooms/{room:code}/leave', [LdrRoomController::class, 'leave'])
        ->name('ldr.rooms.leave');
    Route::inertia('/camera', 'Camera')->name('camera');
    Route::inertia('/preview', 'Preview')->name('preview');
});

require __DIR__.'/settings.php';
