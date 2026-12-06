<?php

/**
 * CATÁLOGO DE REGLAS Y CONFIGURACIÓN DEL SISTEMA ADAPTATIVO
 *
 * Cadena de la tesis:
 *   dato -> indicador -> necesidad -> REGLA -> andamio -> respuesta -> mantener/modificar/desvanecer
 *
 * Para cambiar el comportamiento del motor solo se edita este archivo (no hay que tocar código).
 */
return [

    'dimensiones' => [
        'gestion_tiempo'  => 'Gestión de tiempo',
        'estrategias'     => 'Estrategias',
        'autoevaluacion'  => 'Autoevaluación',
        'busqueda_metas'  => 'Búsqueda de metas',
    ],

    /**
     * Niveles de apoyo (andamiaje):
     *  0 = sin apoyo (el estudiante decide solo)   1 = bajo (preguntas orientadoras)
     *  2 = medio (sugerencias breves)              3 = alto (propuesta guiada paso a paso)
     *
     * FADING: si pasan "racha_para_reducir" evaluaciones (una por día) sin que la dimensión
     * active ninguna regla, el nivel baja 1. Si una regla se activa, el nivel sube 1.
     */
    'fading' => [
        'nivel_inicial'      => 2,
        'nivel_maximo'       => 3,
        'racha_para_reducir' => 3,
    ],

    // Niveles de gamificación del estudiante (por puntos)
    'niveles_usuario' => [
        ['nombre' => 'Aprendiz',    'desde' => 0],
        ['nombre' => 'Explorador',  'desde' => 300],
        ['nombre' => 'Estratega',   'desde' => 700],
        ['nombre' => 'Maestro',     'desde' => 1500],
    ],

    /**
     * REGLAS. Cada regla compara un INDICADOR (calculado en MotorAdaptativo::indicadores)
     * contra un umbral. Si se cumple, se activa el ANDAMIO.
     */
    'reglas' => [
        [
            'id' => 'R1', 'dimension' => 'gestion_tiempo', 'fase' => 'ejecucion',
            'indicador' => 'actividades_vencidas', 'operador' => '>=', 'umbral' => 2,
            'andamio' => 'reorganizacion',
            'titulo' => 'Reorganicemos tus actividades',
            'mensaje' => 'Tienes varias actividades con fecha vencida. Revisa tu carga y decide cuál es la más importante hoy.',
            'pregunta' => '¿Cuál de tus actividades vencidas es la más urgente y qué parte pequeña puedes avanzar hoy?',
        ],
        [
            'id' => 'R2', 'dimension' => 'gestion_tiempo', 'fase' => 'prevision',
            'indicador' => 'actividades_sin_plan', 'operador' => '>=', 'umbral' => 1,
            'andamio' => 'planificacion_pasos',
            'titulo' => 'Divide tu actividad en pasos',
            'mensaje' => 'Tienes actividades sin pasos definidos. Dividirlas en partes pequeñas hace más fácil avanzar.',
            'pregunta' => '¿En qué partes dividirías tu actividad más próxima?',
        ],
        [
            'id' => 'R3', 'dimension' => 'gestion_tiempo', 'fase' => 'ejecucion',
            'indicador' => 'actividades_en_riesgo', 'operador' => '>=', 'umbral' => 1,
            'andamio' => 'monitoreo_avance',
            'titulo' => 'Una entrega se acerca',
            'mensaje' => 'Tienes una actividad que vence pronto y su avance es menor al 50 %. Es buen momento para revisar tu progreso.',
            'pregunta' => '¿Qué te está impidiendo avanzar en esa actividad y qué puedes hacer hoy al respecto?',
        ],
        [
            'id' => 'R4', 'dimension' => 'estrategias', 'fase' => 'ejecucion',
            'indicador' => 'dias_inactividad', 'operador' => '>=', 'umbral' => 3,
            'andamio' => 'reactivacion',
            'titulo' => '¡Te extrañamos!',
            'mensaje' => 'Llevas varios días sin registrar avances. Retomar con una sesión corta ayuda a recuperar el ritmo.',
            'pregunta' => '¿Qué estrategia de estudio te funcionó mejor la última vez que avanzaste con constancia?',
        ],
        [
            'id' => 'R5', 'dimension' => 'autoevaluacion', 'fase' => 'autorreflexion',
            'indicador' => 'autoeval_promedio', 'operador' => '<', 'umbral' => 3,
            'andamio' => 'reflexion_guiada',
            'titulo' => 'Reflexionemos sobre tu proceso',
            'mensaje' => 'Tu última autoevaluación muestra aspectos por fortalecer. Identificarlos es el primer paso para mejorar.',
            'pregunta' => '¿Cuál fue la dificultad principal de esta semana y qué harías distinto la próxima?',
        ],
        [
            'id' => 'R6', 'dimension' => 'busqueda_metas', 'fase' => 'prevision',
            'indicador' => 'metas_activas', 'operador' => '<', 'umbral' => 1,
            'andamio' => 'definicion_metas',
            'titulo' => 'Define una meta',
            'mensaje' => 'Aún no tienes metas activas. Una meta específica y medible orienta tu estudio.',
            'pregunta' => '¿Qué te gustaría lograr este mes y cómo sabrías que lo lograste?',
        ],
    ],

    'ia' => [
        'api_key' => env('ANTHROPIC_API_KEY'),
        'modelo'  => env('ANTHROPIC_MODEL', 'claude-sonnet-5-5'),
    ],
];
