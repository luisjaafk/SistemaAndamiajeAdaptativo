<?php

namespace App\Http\Controllers;

use App\Models\Reto;
use App\Models\RetoUsuario;
use Illuminate\Http\Request;

class RetoController extends Controller
{
    public function index(Request $r)
    {
        $mios = RetoUsuario::where('user_id', $r->user()->id)->get()->keyBy('reto_id');
        $retos = Reto::all()->map(function ($reto) use ($mios) {
            $ru = $mios->get($reto->id);
            $progreso = $ru?->progreso ?? 0;
            return [
                'id' => $reto->id, 'titulo' => $reto->titulo, 'descripcion' => $reto->descripcion,
                'dimension' => $reto->dimension, 'puntos' => $reto->puntos, 'meta_cantidad' => $reto->meta_cantidad,
                'progreso' => $progreso, 'porcentaje' => (int) round($progreso / $reto->meta_cantidad * 100),
                'completado' => (bool) $ru?->completado_at,
            ];
        });
        return [
            'activos' => $retos->where('completado', false)->values(),
            'completados' => $retos->where('completado', true)->values(),
            'puntos' => $r->user()->puntos,
        ];
    }
}
