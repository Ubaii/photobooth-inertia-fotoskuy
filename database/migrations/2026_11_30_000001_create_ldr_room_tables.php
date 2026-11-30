<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('fotoskuy_ldr_rooms', function (Blueprint $table) {
            $table->id();
            $table->foreignId('created_by')->constrained('users')->cascadeOnDelete();
            $table->string('code', 11)->unique();
            $table->string('status', 16)->default('open');
            $table->timestamp('expires_at');
            $table->timestamp('closed_at')->nullable();
            $table->timestamps();
            $table->index(['status', 'expires_at']);
        });

        Schema::create('fotoskuy_ldr_room_members', function (Blueprint $table) {
            $table->id();
            $table->foreignId('room_id')->constrained('fotoskuy_ldr_rooms')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('nickname', 24);
            $table->timestamp('joined_at');
            $table->timestamps();
            $table->unique(['room_id', 'user_id']);
            $table->index(['user_id', 'joined_at']);
        });

        Schema::create('fotoskuy_ldr_room_photos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('room_id')->constrained('fotoskuy_ldr_rooms')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('path')->unique();
            $table->string('mime_type', 32);
            $table->unsignedBigInteger('file_size');
            $table->timestamps();
            $table->index(['room_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('fotoskuy_ldr_room_photos');
        Schema::dropIfExists('fotoskuy_ldr_room_members');
        Schema::dropIfExists('fotoskuy_ldr_rooms');
    }
};
