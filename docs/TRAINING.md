# Gimnasio en Mi Vida.

Desde el bloque de entrenamiento de «Mi día» o la pestaña «Entrenar» se abre el gimnasio integrado. Incluye el plan original de cuatro semanas y tres rutinas, y permite crear rutinas propias.

## Ciclo de cuatro días · versión 0.11.0

Ajustes → Plan del mes ofrece una etapa nueva: martes superior A, jueves inferior A, viernes superior B y sábado inferior B. Se reservan 75 minutos; el lunes sin trabajo puede ofrecer una práctica opcional de 35 minutos. El primer ciclo de tres rutinas, el plan original y las rutinas personales permanecen disponibles. Los IDs del nuevo ciclo son independientes: la rotación A/B/C/D se basa sólo en sus sesiones con trabajo confirmado; el lunes opcional no la adelanta.

Las dominadas con bandas usan repeticiones y una nota de color, marca y combinación, sin kilos de contrapeso. La máquina asistida mantiene su registro separado. Remo con pecho apoyado y búlgara tienen identidades nuevas y no heredan las cargas de poleas ni de prensa. Los descansos efectivos siguen en 120 segundos y S0 usa hasta 60; el usuario puede ampliarlos.

### Aclaraciones personales, con originales conservados

Ajustes permite confirmar por cuenta y hasta una fecha que los antiguos goblet eran prensa 45°, que un press anotado en máquina era banca, que sus discos se anotaban por un lado (vista ×2, sin barra), o que las dominadas se hacían con bandas. Son proyecciones de lectura: `gymSessions` no se reescribe. Los reportes y las referencias de próximas cargas usan una sola proyección, y los registros del nuevo ciclo quedan excluidos para evitar conversiones dobles. Las aclaraciones pueden desactivarse.

Valores compuestos antiguos, como una carga escrita uniendo dos números, se conservan y se señalan. No se reconstruyen tramos ni repeticiones por inferencia. Su carga no se precarga ni entra en una curva de peso constante.

### Cambiar de carga dentro de una serie

«Cambiar peso dentro de esta serie» permite guardar de dos a cuatro tramos, cada uno con kg y repeticiones. El total se cuenta como una serie; el descanso empieza después de confirmarla completa. `segments` es opcional y las copias antiguas siguen siendo válidas. El volumen suma cada tramo, sin crear un peso promedio. Los tramos se conservan al recargar, exportar y sincronizar; la corrección del mismo día mantiene fechas y duración. Los días pasados siguen siendo de consulta.

Actualizá todos los dispositivos a 0.11.0 antes de registrar esta etapa. Una APK antigua puede ocultar variantes, día 4 y tramos que no reconoce; su exportación no representa el historial completo. La nueva APK se instala encima de la anterior, con la misma firma y cuenta.

## Registrar una sesión

### Primer ciclo mensual de dominadas y core · 0.10.0

Desde Ajustes → Plan del mes se puede activar una etapa de cuatro semanas con tres sesiones principales (martes, jueves y sábado) y una cuarta práctica opcional. El plan original y las rutinas personales siguen en el selector. Activarlo cambia únicamente los ajustes del plan: no reemplaza sesiones, cargas ni notas.

Se reservan 90 minutos para cada sesión principal. Martes y jueves se buscan por la mañana; con los ajustes actuales pueden quedar 08:30–10:00. El viernes conserva la tanda de cocina. La práctica opcional ocupa 35 minutos y se agrega por fecha desde Mi día, con sus viajes, ducha y cuidados; no adelanta la rotación A/B/C. Un lunes sin trabajo puede ofrecer esa práctica corta.

Las rutinas A/B/C combinan tren inferior, empuje, tirón y core. La dominada asistida usa un ejercicio separado: `loadKg` significa kg de asistencia en esa máquina. La interfaz y los reportes lo rotulan así; no suman esos kilos al volumen levantado ni los comparan con el jalón. Más asistencia facilita el movimiento. El tutorial de PureGym y su ilustración están disponibles desde el ejercicio.

Las nuevas sesiones usan 120 segundos de descanso efectivo; las aproximaciones usan hasta 60 segundos. Los botones incluyen 150 y 180 segundos para ajustar el contador. Las sesiones ya guardadas conservan su prescripción. «Usar 2 min en lo que falta» modifica sólo ejercicios pendientes de una sesión de hoy y conserva los plazos ya iniciados, series, kilos y notas. La importación de Plan Gym conserva sus descansos originales.

La semana sugerida se calcula desde el inicio del plan y queda en consolidación después de la cuarta; no cambia el número de semana de ninguna sesión guardada. La siguiente rutina se propone a partir del último bloque con series efectivas, aunque una sesión pasada haya quedado abierta. Esas sesiones siguen sin cierre, en consulta, y no se usan para inventar duraciones.

La revisión mensual se calcula por aniversario del inicio, con ajuste al último día de los meses cortos. En Android se preparan los tres próximos avisos con el ding de recordatorio, aparte de las alarmas de agenda de catorce días. El horario y la activación se ajustan en Plan del mes. La web muestra una revisión pendiente al llegar la fecha. Revisar el plan no genera otro ni cambia cargas automáticamente.

El contenido es una propuesta editable, con progreso gradual y margen de repeticiones, sin aumentos automáticos ni promesa de lograr una dominada en un mes. Fuentes: [ACSM, actualización de fuerza 2026](https://acsm.org/resistance-training-guidelines-update-2026/) y [PureGym, máquina asistida](https://www.puregym.com/blog/how-to-use-gym-equipment/).

Elegí rutina y semana, revisá la variante de cada ejercicio y empezá. La sesión conserva las series de aproximación indicadas por el plan. Registrá los kilos y las repeticiones o segundos que realmente hiciste y completá cada serie. Las aproximaciones se distinguen de las series efectivas.

Los descansos y las series cronometradas se calculan a partir de una hora de finalización. Podés pausarlos, ajustar el tiempo y saltarlos. Al volver, el contador recupera el tiempo correspondiente.

En la APK, los contadores que iniciás se programan también en Android para avisar con el celular bloqueado o Mi Vida en segundo plano. Usan el canal **Entrenamiento · tono suave**, con el ding de recordatorios. No usan el sonido de despertar. Pausar, saltar, cambiar variante o terminar la sesión cancela los contadores correspondientes; cambiar de ejercicio cancela el de serie, y explorar otra página no cancela el descanso. Los avisos nunca marcan series como realizadas.

Requieren notificaciones habilitadas, permiso de **Alarmas y recordatorios** y sonido en ese canal. La app muestra una ayuda si falta alguno. El volumen es el de alarmas del dispositivo y Android conserva los ajustes de sonido o No molestar elegidos por la persona. Una app detenida explícitamente desde los ajustes de Android necesita volver a abrirse. No se prometen avisos después de ese cierre forzado. La web conserva el bip de descanso mientras su pantalla permanece abierta.

También hay un aviso al **fin previsto del bloque de entrenamiento** de la agenda. Se activa por defecto al actualizar y se puede desactivar por separado en Alarmas → **Avisar al terminar el bloque de entrenamiento**. Programa hasta 14 días y se renueva al usar Mi Vida. Se omite cuando el bloque ya está marcado como completo. Es una referencia del plan, sin duración real inferida ni finalización automática de la sesión.

Los contadores activos corresponden a la fecha local de hoy; no se vuelven a hacer sonar al consultar registros vencidos ni después de medianoche. Los plazos del contador se guardan sólo en el dispositivo para la entrega del aviso. Las sesiones continúan usando Firebase como antes.

## Entrenamiento por la mañana

Miércoles y viernes buscan el primer hueco matutino a partir de las 08:30, después de las obligaciones del jardín. Con los traslados actuales y entrega propia: regreso a casa 08:20, ida al gimnasio 15 minutos y sesión **08:35–09:50**. Regreso y ducha terminan 10:20, antes de la cocina del viernes a las 10:30. Cuando otra persona se encarga de la entrega y los cuidados lo permiten, la sesión queda **08:30–09:45**.

Si un compromiso o el cuidado de Almendra impiden completar sesión, ida, regreso y ducha por la mañana, la agenda muestra el aviso y deja el bloque sin ubicar. No lo pasa a la tarde ni desplaza los horarios fijos. El despertar y el descanso propuestos se recalculan con esos compromisos.

Cada variante recupera sus propias cargas registradas. No se mezclan cargas entre máquina y mancuernas, ni se suben pesos automáticamente. La referencia anterior no se registra como una serie nueva hasta completarla. En los ejercicios con mancuernas, mantené siempre la misma convención de kilos al registrar para poder comparar.

La sesión permite guardar RPE, molestias, notas y estados de cada ejercicio, y conservar una sesión parcial. El historial conserva lo efectivamente registrado. Una marca genérica de «hecho» en la agenda no inventa series ni cargas.

## Datos y sincronización

Las secciones `gymSessions` y `gymRoutines` usan el mismo almacenamiento local y la misma colección privada por cuenta de Firebase que el diario y la agenda. Los borradores y registros se guardan durante la sesión. Iniciá sesión con la misma cuenta en PC y APK, y comprobá el estado de sincronización. Las reglas existentes sólo permiten leer y escribir al dueño de la cuenta.

El respaldo de Ajustes incluye todo el gimnasio. Se conservan las copias anteriores de Mi Vida: restaurar una copia que no incluya gimnasio deja los registros de gimnasio actuales sin cambios.

El almacenamiento privado de la antigua APK «Plan Gym» pertenece a otra aplicación: Android no permite leerlo automáticamente desde Mi Vida. La importación del formato original `gym-training-tracker:v1` permite migrar una copia JSON disponible sin reemplazar el resto de Mi Vida. Los registros antiguos no tienen repeticiones ni duración real, por lo que esos datos permanecen sin registrar y no se inventan en el reporte.

## Reporte semanal

El archivo descargable incluye las sesiones por fecha, sus series completadas, cargas, repeticiones o segundos registrados, aproximaciones, RPE, molestias y notas. Distingue sesiones finalizadas, parciales y antiguas importadas. Los bloques planificados y las marcas de agenda se presentan separados de estos registros reales.

Los tutoriales se abren al elegirlos. Las ilustraciones se incluyen en la app; los videos y sus miniaturas pertenecen a sus respectivos autores. El catálogo y sus fuentes están en [tutoriales](training-tutorials.md).
