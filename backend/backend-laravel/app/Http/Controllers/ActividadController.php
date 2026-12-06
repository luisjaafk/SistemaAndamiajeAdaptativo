<?php

namespace App\Http\Controllers;

use App\Models\Actividad;
use App\Models\Notificacion;
use App\Models\Paso;
use App\Services\Gamificacion;
use App\Services\IaService;
use Illuminate\Http\Request;

class ActividadController extends Controller
{
    public function __construct(private Gamificacion $gami, private IaService $ia) {}

    private function propia(Request $r, Actividad $a): Actividad
    {
        abort_unless($a->user_id === $r->user()->id, 403, 'No autorizado.');
        return $a->load('pasos');
    }

    public function index(Request $r)
    {
        return Actividad::where('user_id', $r->user()->id)->with('pasos')
            ->orderByRaw("CASE estado WHEN 'completada' THEN 1 ELSE 0 END")
            ->orderBy('fecha_limite')->get();
    }

    public function store(Request $r)
    {
        $d = $r->validate([
            'titulo' => 'required|string|max:150', 'descripcion' => 'nullable|string|max:1000',
            'fecha_limite' => 'nullable|date',
        ]);
        $a = Actividad::create($d + ['user_id' => $r->user()->id]);
        return response()->json($a->load('pasos'), 201);
    }

    public function show(Request $r, Actividad $actividad)
    {
        return $this->propia($r, $actividad);
    }

    public function update(Request $r, Actividad $actividad)
    {
        $this->propia($r, $actividad);
        $d = $r->validate([
            'titulo' => 'sometimes|string|max:150', 'descripcion' => 'nullable|string|max:1000',
            'fecha_limite' => 'nullable|date', 'estado' => 'sometimes|in:pendiente,en_progreso,completada',
        ]);
        if (($d['estado'] ?? null) === 'completada' && $actividad->estado !== 'completada') {
            $this->marcarCompletada($r, $actividad);
        }
        $actividad->update($d);
        return $actividad->fresh('pasos');
    }

    public function destroy(Request $r, Actividad $actividad)
    {
        $this->propia($r, $actividad)->delete();
        return response()->json(['message' => 'Actividad eliminada.']);
    }

    /** El chat/IA propone cómo dividir la actividad. NO guarda nada: el estudiante decide. */
    public function sugerirPasos(Request $r, Actividad $actividad)
    {
        $this->propia($r, $actividad);
        return $this->ia->sugerirPasos($r->user(), $actividad);
    }

    /** Guarda los pasos que el estudiante aceptó/editó. */
    public function guardarPasos(Request $r, Actividad $actividad)
    {
        $this->propia($r, $actividad);
        $d = $r->validate(['pasos' => 'required|array|min:1|max:12', 'pasos.*' => 'required|string|max:200']);

        $eraSinPlan = $actividad->pasos->isEmpty();
        $orden = $actividad->pasos->count();
        foreach ($d['pasos'] as $titulo) {
            Paso::create(['actividad_id' => $actividad->id, 'titulo' => $titulo, 'orden' => ++$orden]);
        }
        if ($eraSinPlan) $this->gami->evento($r->user(), 'actividad_planificada');

        return $actividad->fresh('pasos');
    }

    /** Marca/desmarca un paso (monitoreo del progreso). */
    public function alternarPaso(Request $r, Paso $paso)
    {
        $actividad = $this->propia($r, $paso->actividad);
        $paso->completado = !$paso->completado;
        $paso->completado_at = $paso->completado ? now() : null;
        $paso->save();

        if ($paso->completado) {
            $this->gami->evento($r->user(), 'pasos_completados');
            $this->gami->puntos($r->user(), 5);
        }

        $actividad = $actividad->fresh('pasos');
        $todos = $actividad->pasos->every(fn ($p) => $p->completado);
        if ($todos && $actividad->estado !== 'completada') {
            $this->marcarCompletada($r, $actividad);
            $actividad->update(['estado' => 'completada']);
        } elseif (!$todos) {
            $actividad->update([
                'estado' => $actividad->pasos->where('completado', true)->count() ? 'en_progreso' : 'pendiente',
                'completada_at' => null,
            ]);
        }
        return $actividad->fresh('pasos');
    }

    /** Retroalimentación: qué tal fue el progreso, qué mejorar y qué llevar a las siguientes actividades. */
    public function revisar(Request $r, Actividad $actividad)
    {
        $this->propia($r, $actividad);
        $texto = $this->ia->revisar($r->user(), $actividad);
        $actividad->update(['revision' => $texto]);
        return response()->json(['revision' => $texto]);
    }

    private function marcarCompletada(Request $r, Actividad $actividad): void
    {
        $actividad->completada_at = now();
        $actividad->save();
        $this->gami->evento($r->user(), 'actividades_completadas');
        $this->gami->puntos($r->user(), 20);
        Notificacion::create([
            'user_id' => $r->user()->id, 'tipo' => 'logro', 'titulo' => '¡Actividad completada!',
            'mensaje' => "Terminaste '{$actividad->titulo}'. Pide tu revisión para ver qué puedes mejorar.",
        ]);
    }
}
