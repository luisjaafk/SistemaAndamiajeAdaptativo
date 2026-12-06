<?php

namespace App\Http\Controllers;

use App\Models\SesionEstudio;
use App\Services\Gamificacion;
use Illuminate\Http\Request;

class SesionController extends Controller
{
    /** Registra una sesión de estudio (p. ej. un Pomodoro de 25 min). */
    public function store(Request $r, Gamificacion $gami)
    {
        $d = $r->validate(['minutos' => 'required|integer|min:1|max:600', 'actividad_id' => 'nullable|exists:actividades,id']);
        $s = SesionEstudio::create($d + ['user_id' => $r->user()->id, 'inicio' => now()]);
        $gami->evento($r->user(), 'sesiones');
        $gami->puntos($r->user(), 5);
        return response()->json($s, 201);
    }
}
