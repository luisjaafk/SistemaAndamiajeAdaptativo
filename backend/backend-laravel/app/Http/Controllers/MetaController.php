<?php

namespace App\Http\Controllers;

use App\Models\Meta;
use App\Services\Gamificacion;
use Illuminate\Http\Request;

class MetaController extends Controller
{
    public function index(Request $r)
    {
        return Meta::where('user_id', $r->user()->id)->orderBy('progreso')->get();
    }

    public function store(Request $r, Gamificacion $gami)
    {
        $d = $r->validate([
            'titulo' => 'required|string|max:150', 'especifica' => 'nullable|string|max:255',
            'medible' => 'nullable|string|max:255', 'fecha_limite' => 'nullable|date',
        ]);
        $meta = Meta::create($d + ['user_id' => $r->user()->id]);
        $gami->evento($r->user(), 'metas_creadas');
        return response()->json($meta, 201);
    }

    public function update(Request $r, Meta $meta)
    {
        abort_unless($meta->user_id === $r->user()->id, 403, 'No autorizado.');
        $meta->update($r->validate(['progreso' => 'required|integer|min:0|max:100']));
        return $meta;
    }

    public function destroy(Request $r, Meta $meta)
    {
        abort_unless($meta->user_id === $r->user()->id, 403, 'No autorizado.');
        $meta->delete();
        return response()->json(['message' => 'Meta eliminada.']);
    }
}
