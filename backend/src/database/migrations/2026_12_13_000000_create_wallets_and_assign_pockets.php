<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('wallets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('name', 100);
            $table->string('description', 500)->nullable();
            $table->timestamps();
            $table->unique(['user_id', 'name']);
            $table->unique(['id', 'user_id']);
        });

        Schema::table('pockets', function (Blueprint $table) {
            $table->foreignId('wallet_id')->nullable()->after('user_id');
        });

        DB::table('users')->orderBy('id')->chunkById(100, function ($users): void {
            foreach ($users as $user) {
                $walletId = DB::table('wallets')->insertGetId([
                    'user_id' => $user->id,
                    'name' => 'Cartera Principal',
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);

                DB::table('pockets')
                    ->where('user_id', $user->id)
                    ->update(['wallet_id' => $walletId]);
            }
        });

        DB::statement('ALTER TABLE pockets ALTER COLUMN wallet_id SET NOT NULL');

        Schema::table('pockets', function (Blueprint $table) {
            $table->foreign(['wallet_id', 'user_id'])
                ->references(['id', 'user_id'])
                ->on('wallets');
            $table->index('wallet_id');
        });
    }

    public function down(): void
    {
        Schema::table('pockets', function (Blueprint $table) {
            $table->dropForeign(['wallet_id', 'user_id']);
            $table->dropIndex(['wallet_id']);
            $table->dropColumn('wallet_id');
        });

        Schema::dropIfExists('wallets');
    }
};
