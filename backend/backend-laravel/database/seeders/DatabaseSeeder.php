<?php

namespace Database\Seeders;

use App\Models\Recurso;
use App\Models\Reto;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $retos = [
            ['Planificación Semanal', 'Organiza tus tareas académicas para toda la semana usando el planificador', 'gestion_tiempo', 50, 'actividad_planificada', 5],
            ['Técnica Pomodoro', 'Completa 5 sesiones de estudio usando la técnica Pomodoro', 'estrategias', 40, 'sesiones', 5],
            ['Mapas Conceptuales', 'Consulta 3 recursos de la ruta de aprendizaje y aplica mapas conceptuales en tu materia', 'estrategias', 60, 'recursos_usados', 3],
            ['Autoevaluación Diaria', 'Completa 3 autoevaluaciones para reflexionar sobre tu aprendizaje', 'autoevaluacion', 70, 'autoevaluaciones', 3],
            ['Definir Metas del Mes', 'Define tu primera meta SMART del mes', 'busqueda_metas', 50, 'metas_creadas', 1],
        ];
        foreach ($retos as [$t, $d, $dim, $p, $tipo, $n]) {
            Reto::updateOrCreate(['titulo' => $t], ['descripcion' => $d, 'dimension' => $dim, 'puntos' => $p, 'tipo' => $tipo, 'meta_cantidad' => $n]);
        }

        $recursos = [
            ['Técnica Pomodoro', 'Gestiona tu tiempo en bloques de 25 minutos con descansos cortos.', 'gestion_tiempo', 5, 'timer-outline'],
            ['Mapas Conceptuales', 'Organiza ideas y conceptos de forma visual para mejorar tu comprensión.', 'estrategias', 10, 'git-network-outline'],
            ['Método Cornell', 'Toma notas estructuradas: apuntes, preguntas clave y resumen.', 'estrategias', 8, 'document-text-outline'],
            ['Planificación Semanal', 'Organiza tus tareas y prioridades de toda la semana.', 'gestion_tiempo', 15, 'calendar-outline'],
            ['Autoevaluación Reflexiva', 'Técnicas para reflexionar sobre tu proceso de aprendizaje.', 'autoevaluacion', 7, 'bulb-outline'],
            ['Metas SMART', 'Aprende a definir objetivos específicos, medibles y alcanzables.', 'busqueda_metas', 12, 'flag-outline'],
        ];
        foreach ($recursos as [$t, $d, $dim, $m, $ic]) {
            Recurso::updateOrCreate(['titulo' => $t], ['descripcion' => $d, 'dimension' => $dim, 'minutos' => $m, 'icono' => $ic]);
        }

        // Usuario de prueba
        User::firstOrCreate(['email' => 'estudiante@udenar.edu.co'], [
            'name' => 'Luis', 'apellido' => 'Salazar', 'password' => '123456',
        ]);
    }
}
