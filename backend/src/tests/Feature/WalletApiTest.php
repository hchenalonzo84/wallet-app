<?php

namespace Tests\Feature;

use App\Models\Movement;
use App\Models\Pocket;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class WalletApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_new_user_has_principal_wallet_and_existing_pocket_contract_uses_it(): void
    {
        $user = User::factory()->create();
        $wallet = $user->wallets()->sole();

        $this->assertSame('Cartera Principal', $wallet->name);

        Sanctum::actingAs($user);

        $this->postJson('/api/pockets', ['name' => 'Ahorros familiares'])
            ->assertCreated()
            ->assertJsonPath('data.wallet_id', $wallet->id);

        $this->postJson('/api/pockets', ['name' => 'Dinero Propio'])
            ->assertCreated()
            ->assertJsonPath('data.wallet_id', $wallet->id);

        $this->assertSame(2, $wallet->pockets()->count());
    }

    public function test_wallets_and_pockets_are_isolated_by_user(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();
        $otherWallet = $other->wallets()->sole();

        Sanctum::actingAs($user);

        $this->getJson('/api/wallets')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonMissing(['id' => $otherWallet->id]);

        $this->postJson('/api/pockets', [
            'name' => 'No permitido',
            'wallet_id' => $otherWallet->id,
        ])->assertUnprocessable()->assertJsonValidationErrors('wallet_id');
    }

    public function test_user_can_create_wallet_and_assign_pocket_with_server_calculated_balance(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $walletId = $this->postJson('/api/wallets', ['name' => 'Viajes'])
            ->assertCreated()
            ->assertJsonPath('data.name', 'Viajes')
            ->json('data.id');

        $pocketId = $this->postJson('/api/pockets', [
            'name' => 'Vacaciones',
            'wallet_id' => $walletId,
        ])->assertCreated()->assertJsonPath('data.wallet_id', $walletId)
            ->json('data.id');

        Movement::create([
            'user_id' => $user->id,
            'pocket_id' => $pocketId,
            'type' => 'deposit',
            'amount' => '125.50',
            'description' => null,
            'occurred_at' => now(),
        ]);

        $this->getJson('/api/balances')
            ->assertOk()
            ->assertJsonPath('data.0.wallet_id', $walletId)
            ->assertJsonPath('wallets.0.name', 'Cartera Principal')
            ->assertJsonPath('wallets.0.balance', '0.00')
            ->assertJsonPath('wallets.1.name', 'Viajes')
            ->assertJsonPath('wallets.1.balance', '125.50')
            ->assertJsonPath('meta.total_balance', '125.50');
    }

    public function test_wallet_name_is_unique_per_user(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/wallets', ['name' => 'Cartera Principal'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('name');
    }

    public function test_migration_assigns_all_existing_pockets_to_their_owners_principal_wallet(): void
    {
        $migration = require database_path(
            'migrations/2026_12_13_000000_create_wallets_and_assign_pockets.php'
        );

        $migration->down();

        $userId = DB::table('users')->insertGetId([
            'name' => 'Usuario existente',
            'email' => 'existing@example.test',
            'password' => 'unused',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $otherId = DB::table('users')->insertGetId([
            'name' => 'Otro usuario',
            'email' => 'other-existing@example.test',
            'password' => 'unused',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        foreach (['Ahorros familiares', 'Dinero Propio'] as $name) {
            DB::table('pockets')->insert([
                'user_id' => $userId,
                'name' => $name,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        DB::table('pockets')->insert([
            'user_id' => $otherId,
            'name' => 'Privado',
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $migration->up();

        $principalId = DB::table('wallets')
            ->where('user_id', $userId)
            ->where('name', 'Cartera Principal')
            ->value('id');

        $this->assertNotNull($principalId);
        $this->assertSame(2, DB::table('pockets')
            ->where('user_id', $userId)
            ->where('wallet_id', $principalId)
            ->count());
        $this->assertSame(1, DB::table('pockets')
            ->where('user_id', $otherId)
            ->whereNot('wallet_id', $principalId)
            ->count());
    }
}
