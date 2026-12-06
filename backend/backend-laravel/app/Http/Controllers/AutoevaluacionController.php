<?php

namespace App\Http\Controllers;

use App\Models\Autoevaluacion;
use App\Services\Gamificacion;
use Illuminate\Http\Request;

class AutoevaluacionController extends Controller
{
    /** Preguntas de la autoevaluación (como en el mockup). */
    private const PREGUNTAS = [
        ['texto' => '¿Cumplí con las metas que me propuse?', 'dimension' => 'busqueda_metas'],
        ['texto' => '¿Me enfoqué en mis tareas sin distracciones?', 'dimension' => 'gestion_tiempo'],
        ['texto' => '¿Utilicé estrategias efectivas de aprendizaje?', 'dimension' => 'estrategias'],
        ['texto' => '¿Reflexioné sobre mi progreso académico?', 'dimension' => 'autoevaluacion'],
        ['texto' => '¿Administré mi tiempo de estudio eficientemente?', 'dimension' => 'gestion_tiempo'],
    ];

    public function index(Request $r)
    {
        return [
            'preguntas' => self::PREGUNTAS,
            'historial' => Autoevaluacion::where('user_id', $r->user()->id)->latest()->take(10)->get(),
        ];
    }

    public function store(Request $r, Gamificacion $gami)
    {
        $d = $r->validate([
            'respuestas' => 'required|array|size:' . count(self::PREGUNTAS),
            'respuestas.*' => 'required|integer|min:1|max:5',
            'reflexion' => 'nullable|string|max:500',
        ]);
        $ev = Autoevaluacion::create([
            'user_id' => $r->user()->id, 'respuestas' => $d['respuestas'],
            'promedio' => round(array_sum($d['respuestas']) / count($d['respuestas']), 1),
            'reflexion' => $d['reflexion'] ?? null,
        ]);
        $gami->evento($r->user(), 'autoevaluaciones');
        $gami->puntos($r->user(), 10);
        return response()->json($ev, 201);
    }
}
