<?php

namespace App\Http\Controllers;

use App\Models\Recurso;
use App\Services\Gamificacion;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class RecursoController extends Controller
{
    public function index()
    {
        return Recurso::all();
    }

    /** Registra que el estudiante consultó un recurso (una sola vez por recurso). */
    public function usar(Request $r, Recurso $recurso, Gamificacion $gami)
    {
        $nuevo = DB::table('recursos_usados')->insertOrIgnore([
            'user_id' => $r->user()->id, 'recurso_id' => $recurso->id, 'created_at' => now(), 'updated_at' => now(),
        ]);
        if ($nuevo) $gami->evento($r->user(), 'recursos_usados');
        return response()->json(['ok' => true]);
    }
}
