<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LdrAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_redirected_to_login_before_opening_ldr(): void
    {
        $this->get(route('ldr'))
            ->assertRedirect(route('login'));
    }

    public function test_authenticated_users_can_open_ldr_without_email_verification(): void
    {
        $user = User::factory()->unverified()->create();

        $this->actingAs($user)
            ->get(route('ldr'))
            ->assertOk();
    }
}
