<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreWalletRequest;
use App\Models\Wallet;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WalletController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        return response()->json([
            'data' => $request->user()->wallets()->orderBy('id')->get(),
        ]);
    }

    public function store(StoreWalletRequest $request): JsonResponse
    {
        $wallet = Wallet::create([
            ...$request->validated(),
            'user_id' => $request->user()->id,
        ]);

        return response()->json([
            'message' => 'Cartera creada correctamente.',
            'data' => $wallet,
        ], 201);
    }
}
