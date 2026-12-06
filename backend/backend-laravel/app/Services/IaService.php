<?php

namespace App\Services;

use App\Models\Actividad;
use App\Models\User;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Asistente conversacional (IA generativa).
 *
 * IMPORTANTE (coherencia con la tesis): la IA NO decide cuándo ni cuánto ayudar.
 * Eso lo decide el MotorAdaptativo (reglas + nivel de apoyo). La IA solo REDACTA el andamio
 * dentro de los límites del nivel de apoyo. Si no hay API key o falla la llamada, se usan
 * respuestas locales para que el prototipo siga funcionando.
 */
class IaService
{
    public function __construct(private MotorAdaptativo $motor) {}

    /** Instrucción pedagógica según el nivel de apoyo (0-3). */
    private function instruccionNivel(int $nivel): string
    {
        return [
            0 => 'NIVEL 0 (sin apoyo): no des soluciones ni listas. Haz UNA sola pregunta breve que invite al estudiante a decidir por sí mismo.',
            1 => 'NIVEL 1 (bajo): haz 1 o 2 preguntas orientadoras y, como máximo, una pista mínima.',
            2 => 'NIVEL 2 (medio): ofrece sugerencias breves (máximo 3) y pide al estudiante que elija o ajuste.',
            3 => 'NIVEL 3 (alto): propone una estructura guiada concreta y pide confirmación en cada paso.',
        ][$nivel] ?? '';
    }

    private function sistema(User $u, string $tarea): string
    {
        $ind = $this->motor->indicadores($u);
        $niveles = collect($this->motor->niveles($u))
            ->map(fn ($n, $d) => (config('andamiaje.dimensiones')[$d] ?? $d) . ': ' . MotorAdaptativo::nombreNivel($n))
            ->implode('; ');

        return "Eres el asistente de un sistema de andamiaje adaptativo para favorecer la autorregulación del aprendizaje "
            . "(modelo cíclico de Zimmerman: previsión, ejecución, autorreflexión). Hablas en español, con tono cercano y breve "
            . "(máximo 120 palabras salvo que se pida otra cosa).\n"
            . "REGLAS: nunca hagas la actividad por el estudiante; fomenta que decida y reflexione; no inventes datos; "
            . "no hagas diagnósticos psicológicos.\n"
            . "ESTUDIANTE: {$u->name}. Indicadores: " . json_encode($ind, JSON_UNESCAPED_UNICODE) . ". "
            . "Niveles de apoyo por dimensión: {$niveles}.\n{$tarea}";
    }

    /** Llamada a la API de Anthropic. Devuelve null si no hay clave o falla. */
    private function llamar(string $system, array $mensajes, int $maxTokens = 600): ?string
    {
        $key = config('andamiaje.ia.api_key');
        if (!$key) return null;

        try {
            $r = Http::withHeaders(['x-api-key' => $key, 'anthropic-version' => '2023-06-01'])
                ->timeout(40)
                ->post('https://api.anthropic.com/v1/messages', [
                    'model' => config('andamiaje.ia.modelo'),
                    'max_tokens' => $maxTokens,
                    'system' => $system,
                    'messages' => $mensajes,
                ]);
            if ($r->failed()) {
                Log::warning('IA fallo: ' . $r->body());
                return null;
            }
            return trim($r->json('content.0.text') ?? '') ?: null;
        } catch (\Throwable $e) {
            Log::warning('IA excepcion: ' . $e->getMessage());
            return null;
        }
    }

    // ---------------------------------------------------------------- DIVIDIR ACTIVIDAD (previsión)

    public function sugerirPasos(User $u, Actividad $a): array
    {
        $nivel = $this->motor->nivel($u, 'gestion_tiempo')->nivel;
        $cantidad = [0 => 0, 1 => 3, 2 => 4, 3 => 6][$nivel];
        $dias = $a->fecha_limite ? MotorAdaptativo::dias(today(), $a->fecha_limite) : null;

        $local = $this->pasosLocales($nivel, $dias);
        if ($nivel === 0) return $local; // sin apoyo: el estudiante propone sus pasos

        $tarea = "TAREA: dividir la actividad en {$cantidad} pasos concretos y ordenados, para que el estudiante los desarrolle y revise. "
            . $this->instruccionNivel($nivel) . "\n"
            . "Actividad: {$a->titulo}. Descripción: " . ($a->descripcion ?: 'sin descripción') . ". "
            . 'Fecha límite: ' . ($a->fecha_limite?->format('Y-m-d') ?? 'sin fecha') . ($dias !== null ? " (faltan {$dias} días)." : '.') . "\n"
            . 'Responde SOLO con JSON válido: {"mensaje":"texto breve para el estudiante","pasos":["paso 1","paso 2"]}';

        $txt = $this->llamar($this->sistema($u, $tarea), [['role' => 'user', 'content' => 'Ayúdame a dividir esta actividad.']]);
        if ($txt && preg_match('/\{.*\}/s', $txt, $m)) {
            $json = json_decode($m[0], true);
            if (!empty($json['pasos']) && is_array($json['pasos'])) {
                return [
                    'nivel' => $nivel,
                    'mensaje' => $json['mensaje'] ?? $local['mensaje'],
                    'pasos' => array_values(array_map('strval', array_slice($json['pasos'], 0, 8))),
                    'origen' => 'ia',
                ];
            }
        }
        return $local;
    }

    private function pasosLocales(int $nivel, ?int $dias): array
    {
        $tiempo = $dias === null ? '' : ($dias <= 0 ? ' La fecha límite es hoy, prioriza lo esencial.' : " Tienes {$dias} día(s): reparte los pasos en ese tiempo.");
        $planes = [
            0 => ['mensaje' => 'Esta vez propón tú los pasos. ¿En qué partes dividirías la actividad y cuál harías primero?', 'pasos' => []],
            1 => ['mensaje' => 'Te propongo tres etapas generales. Detalla tú qué harías en cada una.' . $tiempo,
                  'pasos' => ['Planear: ¿qué debo hacer exactamente?', 'Hacer: desarrollar la actividad', 'Revisar: comprobar contra la consigna']],
            2 => ['mensaje' => 'Esta podría ser una forma de dividirla. Ajústala como prefieras.' . $tiempo,
                  'pasos' => ['Leer la consigna y definir qué se pide', 'Reunir materiales y hacer un esquema', 'Desarrollar la primera versión', 'Revisar y entregar']],
            3 => ['mensaje' => 'Vamos paso a paso. Marca cada uno al terminarlo y revisa tu avance antes de seguir.' . $tiempo,
                  'pasos' => ['Leer la consigna y anotar qué se pide', 'Reunir materiales y fuentes', 'Hacer un esquema o borrador', 'Desarrollar la actividad por partes', 'Revisar el resultado contra la consigna', 'Entregar y anotar qué aprendí']],
        ];
        return $planes[$nivel] + ['nivel' => $nivel, 'origen' => 'local'];
    }

    // ---------------------------------------------------------------- REVISIÓN (autorreflexión)

    public function revisar(User $u, Actividad $a): string
    {
        $a->load('pasos');
        $total = $a->pasos->count();
        $hechos = $a->pasos->where('completado', true)->count();
        $aTiempo = !$a->fecha_limite || !$a->completada_at || $a->completada_at->copy()->startOfDay()->lte($a->fecha_limite);
        $nivel = $this->motor->nivel($u, 'autoevaluacion')->nivel;

        $tarea = "TAREA: dar retroalimentación sobre el progreso en esta actividad. Estructura en 3 partes cortas: "
            . "1) Cómo te fue, 2) Qué mejorar, 3) Qué dejar o llevar a tus próximas actividades. "
            . "Incluye una pregunta de reflexión al final. " . $this->instruccionNivel($nivel) . "\n"
            . "Actividad: {$a->titulo}. Estado: {$a->estado}. Pasos completados: {$hechos} de {$total}. "
            . 'Entregada ' . ($aTiempo ? 'a tiempo' : 'con retraso') . '. Fecha límite: ' . ($a->fecha_limite?->format('Y-m-d') ?? 'sin fecha') . '.';

        $txt = $this->llamar($this->sistema($u, $tarea), [['role' => 'user', 'content' => 'Dame retroalimentación sobre mi progreso.']], 500);
        if ($txt) return $txt;

        // Respaldo local
        $bien = $total > 0 && $hechos === $total && $aTiempo;
        $t = $bien
            ? "¡Buen trabajo! Completaste todos los pasos de '{$a->titulo}' dentro del plazo.\n\n"
            : "Terminaste {$hechos} de {$total} pasos de '{$a->titulo}'" . ($aTiempo ? '.' : ' y la entrega tuvo retraso.') . "\n\n";
        $t .= "Qué mejorar: " . ($aTiempo ? 'revisa si los pasos que definiste eran del tamaño adecuado.' : 'intenta empezar antes y dejar margen para imprevistos.') . "\n";
        $t .= "Para tus próximas actividades: conserva lo que te funcionó y ajusta lo que te costó más trabajo.\n\n";
        $t .= "Pregunta para reflexionar: ¿qué fue lo que más ayudó a que avanzaras y cómo lo repetirías?";
        return $t;
    }

    // ---------------------------------------------------------------- CHAT

    public function conversar(User $u, array $historial, string $mensaje): string
    {
        $nivel = max($this->motor->niveles($u));
        $actividades = Actividad::where('user_id', $u->id)->where('estado', '!=', 'completada')->with('pasos')->take(8)->get()
            ->map(fn ($a) => "- {$a->titulo} (límite " . ($a->fecha_limite?->format('Y-m-d') ?? 'sin fecha') . ", avance {$a->progreso}%)")->implode("\n");

        $tarea = "TAREA: conversar con el estudiante para ayudarle a planificar, monitorear y reflexionar sobre sus actividades. "
            . $this->instruccionNivel($nivel) . "\nActividades pendientes:\n" . ($actividades ?: '(ninguna registrada)');

        $mensajes = collect($historial)->map(fn ($m) => ['role' => $m['rol'] === 'user' ? 'user' : 'assistant', 'content' => $m['contenido']])->all();
        $mensajes[] = ['role' => 'user', 'content' => $mensaje];

        return $this->llamar($this->sistema($u, $tarea), $mensajes) ?? $this->respuestaLocal($u, $nivel);
    }

    private function respuestaLocal(User $u, int $nivel): string
    {
        $pend = \App\Models\AndamioEvento::where('user_id', $u->id)->whereNull('respuesta')->latest()->first();
        if ($pend) {
            $regla = collect(config('andamiaje.reglas'))->firstWhere('id', $pend->regla);
            if ($regla) return $regla['mensaje'] . "\n\n" . $regla['pregunta'];
        }
        $preguntas = [
            0 => '¿Qué quieres lograr hoy y cómo lo vas a organizar?',
            1 => '¿Cuál es tu prioridad de hoy y qué primer paso pequeño puedes dar?',
            2 => 'Puedes empezar eligiendo tu actividad más próxima, dividirla en partes y definir cuál harás primero. ¿Cuál escoges?',
            3 => "Vamos paso a paso:\n1) Elige tu actividad más próxima.\n2) Divídela en partes pequeñas.\n3) Decide cuál haces hoy.\n¿Con cuál empezamos?",
        ];
        return $preguntas[$nivel] . "\n\n(Modo sin conexión con la IA: respuesta basada en reglas.)";
    }
}
