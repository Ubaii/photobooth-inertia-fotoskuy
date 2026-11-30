<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['room_id', 'user_id', 'path', 'mime_type', 'file_size'])]
class LdrRoomPhoto extends Model
{
    protected $table = 'fotoskuy_ldr_room_photos';

    public function room(): BelongsTo
    {
        return $this->belongsTo(LdrRoom::class, 'room_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
