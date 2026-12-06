<?php

namespace App\Http\Controllers;

use App\Models\AndamioEvento;
use App\Services\MotorAdaptativo;
use Illuminate\Http\Request;

class AndamioController extends Controller
{
    /** Andamios sin respuesta del estudiante, con el título de su regla. */
    public static function pendientes(int $userId, int $limite = 5)
    {
        return AndamioEvento::where('user_id', $userId)->whereNull('respuesta')->latest()->take($limite)->get()
            ->map(fn ($e) => self::formato($e));
    }

    private static function formato(AndamioEvento $e): array
    {
        $regla = collect(config('andamiaje.reglas'))->firstWhere('id', $e->regla);
        return [
            'id' => $e->id, 'regla' => $e->regla, 'andamio' => $e->andamio, 'dimension' => $e->dimension,
            'titulo' => $regla['titulo'] ?? $e->andamio, 'mensaje' => $e->mensaje, 'pregunta' => $regla['pregunta'] ?? null,
            'indicador' => $e->indicador, 'valor' => $e->valor,
            'nivel_apoyo' => $e->nivel_apoyo, 'nivel_nombre' => MotorAdaptativo::nombreNivel($e->nivel_apoyo),
            'respuesta' => $e->respuesta, 'fecha' => $e->created_at,
        ];
    }

    public function evaluar(Request $r, MotorAdaptativo $motor)
    {
        $motor->evaluar($r->user());
        return self::pendientes($r->user()->id);
    }

    /** El estudiante responde al andamio: util | no_util | aplicado | ignorado. */
    public function responder(Request $r, AndamioEvento $evento)
    {
        abort_unless($evento->user_id === $r->user()->id, 403, 'No autorizado.');
        $evento->update($r->validate(['respuesta' => 'required|in:util,no_util,aplicado,ignorado']));
        return self::formato($evento);
    }

    /** TRAZABILIDAD (para el análisis de la tesis): indicador -> regla -> andamio -> respuesta. */
    public function historial(Request $r, MotorAdaptativo $motor)
    {
        return [
            'niveles_apoyo' => $motor->niveles($r->user()),
            'eventos' => AndamioEvento::where('user_id', $r->user()->id)->latest()->take(100)->get()
                ->map(fn ($e) => self::formato($e)),
        ];
    }
}
