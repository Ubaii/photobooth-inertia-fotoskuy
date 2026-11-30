<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('fotoskuy_ldr_room_signals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('room_id')
                ->constrained('fotoskuy_ldr_rooms')
                ->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->uuid('call_id');
            $table->string('type', 16);
            $table->json('payload');
            $table->timestamps();
            $table->index(['room_id', 'call_id', 'id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('fotoskuy_ldr_room_signals');
    }
};
