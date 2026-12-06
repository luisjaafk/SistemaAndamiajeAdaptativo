<?php

namespace App\Http\Controllers;

use App\Models\Actividad;
use App\Models\AndamioEvento;
use App\Models\Autoevaluacion;
use App\Models\Paso;
use App\Models\Reto;
use App\Models\RetoUsuario;
use App\Models\SesionEstudio;
use App\Services\Gamificacion;
use App\Services\MotorAdaptativo;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ProgresoController extends Controller
{
    public function __construct(private MotorAdaptativo $motor, private Gamificacion $gami) {}

    /** Datos del dashboard. Al abrirlo se evalúa el motor adaptativo. */
    public function inicio(Request $r)
    {
        $u = $r->user();
        $this->motor->evaluar($u);

        $acts = Actividad::where('user_id', $u->id)->with('pasos')->get();
        $totalPasos = $acts->sum(fn ($a) => $a->pasos->count());
        $hechos = $acts->sum(fn ($a) => $a->pasos->where('completado', true)->count());
        $general = $totalPasos
            ? (int) round($hechos / $totalPasos * 100)
            : ($acts->count() ? (int) round($acts->where('estado', 'completada')->count() / $acts->count() * 100) : 0);

        // Reto activo: el no completado con mayor avance
        $mios = RetoUsuario::where('user_id', $u->id)->get()->keyBy('reto_id');
        $reto = Reto::all()->filter(fn ($x) => !$mios->get($x->id)?->completado_at)
            ->sortByDesc(fn ($x) => $mios->get($x->id)?->progreso ?? 0)->first();

        $minutosSemana = SesionEstudio::where('user_id', $u->id)->where('inicio', '>=', now()->startOfWeek())->sum('minutos');

        return [
            'usuario' => ['nombre' => $u->name, 'puntos' => $u->puntos, 'nivel' => $this->gami->nivel($u->puntos)],
            'progreso_general' => $general,
            'reto_activo' => $reto ? [
                'titulo' => $reto->titulo, 'descripcion' => $reto->descripcion, 'dimension' => $reto->dimension,
                'puntos' => $reto->puntos,
                'porcentaje' => (int) round(($mios->get($reto->id)?->progreso ?? 0) / $reto->meta_cantidad * 100),
            ] : null,
            'recursos_usados' => DB::table('recursos_usados')->where('user_id', $u->id)->count(),
            'horas_semana' => round($minutosSemana / 60, 1),
            'andamios' => AndamioController::pendientes($u->id, 3),
            'niveles_apoyo' => $this->motor->niveles($u),
        ];
    }

    /** Pantalla "Mi Progreso". */
    public function resumen(Request $r)
    {
        $u = $r->user();
        $hoy = Carbon::today();

        $sesiones = SesionEstudio::where('user_id', $u->id)->where('inicio', '>=', now()->startOfWeek())->get();
        $minutos = $sesiones->sum('minutos');

        $acts = Actividad::where('user_id', $u->id)->with('pasos')->get();
        $conFecha = $acts->filter(fn ($a) => $a->fecha_limite);
        $bien = $conFecha->filter(function ($a) use ($hoy) {
            if ($a->estado === 'completada') return !$a->completada_at || $a->completada_at->copy()->startOfDay()->lte($a->fecha_limite);
            return $a->fecha_limite->gte($hoy);
        })->count();

        $usados = DB::table('recursos_usados')->where('user_id', $u->id)->count();
        $prom = Autoevaluacion::where('user_id', $u->id)->latest()->take(3)->get()->avg('promedio');
        $metas = $u->metas()->get();

        // Valores PROVISIONALES: sustituir por la matriz de indicadores definida en la tesis.
        $competencias = [
            'gestion_tiempo'  => $conFecha->count() ? (int) round($bien / $conFecha->count() * 100) : 0,
            'estrategias'     => min(100, $usados * 15 + $sesiones->count() * 10),
            'autoevaluacion'  => $prom ? (int) round($prom / 5 * 100) : 0,
            'busqueda_metas'  => $metas->count() ? (int) round($metas->avg('progreso')) : 0,
        ];
        arsort($competencias);
        $mejor = array_key_first($competencias);
        $nombre = config('andamiaje.dimensiones')[$mejor];

        $activasConPasos = $acts->where('estado', '!=', 'completada')->filter(fn ($a) => $a->pasos->isNotEmpty())->count();
        $porRevisar = $acts->where('estado', 'completada')->whereNull('revision')->count();
        $ciclo = $activasConPasos ? 'ejecuta' : ($porRevisar ? 'reflexiona' : 'planifica');

        return [
            'semana' => [
                'minutos_total' => (int) $minutos, 'sesiones' => $sesiones->count(),
                'promedio_dia_min' => (int) round($minutos / 7),
            ],
            'competencias' => $competencias,
            'destacado' => $competencias[$mejor] > 0
                ? ['titulo' => "¡Excelente {$nombre}!", 'texto' => "Has alcanzado el {$competencias[$mejor]} % en {$nombre}. Sigue reflexionando sobre tu aprendizaje."]
                : ['titulo' => '¡Empieza hoy!', 'texto' => 'Agrega una actividad o registra una sesión de estudio para ver tu progreso.'],
            'ciclo_actual' => $ciclo,
            'racha' => $this->racha($u->id),
            'actividades_completadas' => $acts->where('estado', 'completada')->count(),
        ];
    }

    private function racha(int $userId): int
    {
        $dias = SesionEstudio::where('user_id', $userId)->pluck('inicio')
            ->merge(Paso::whereHas('actividad', fn ($q) => $q->where('user_id', $userId))->whereNotNull('completado_at')->pluck('completado_at'))
            ->map(fn ($d) => Carbon::parse($d)->toDateString())->unique()->flip();

        $dia = Carbon::today();
        if (!$dias->has($dia->toDateString())) $dia->subDay();
        $racha = 0;
        while ($dias->has($dia->toDateString())) { $racha++; $dia->subDay(); }
        return $racha;
    }
}
