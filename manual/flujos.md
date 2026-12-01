# Flujos del manual de MetroLab (propuesta, pendiente de aprobación)

Aplicación web para prácticas de metrología e instrumentación industrial. Los datos se guardan solo en el navegador (IndexedDB), así que todos los flujos se pueden recorrer con los datos de ejemplo sin afectar a nadie.

## Rol

Hay un solo rol: **profesor y estudiantes tienen las mismas funciones**. No hay inicio de sesión.

## Datos de prueba

- Se crean desde Inicio con «Cargar datos de ejemplo»: CAL-001 (calibrador), TER-001 (termómetro, calibración vencida), MAN-001 (manómetro), MUL-001 (multímetro fuera de servicio), dos ensayos y una calibración multipunto.
- Los valores de los ejercicios son los de la guía de integración: serie de temperatura 28,1 / 28,3 / 28,2 / 28,4 / 28,0 °C, bloque patrón 10,02 frente a 10,00 mm, turno 480 / 60 min, tanque 0–5 m con 4–20 mA y manómetro 0–10 bar.

## Puntos de parada

Se captura el botón o el cuadro de confirmación y se cancela, sin confirmar:
- «Eliminar» y «Archivar» un instrumento (cuadro de confirmación).
- Eliminar una configuración de señal guardada.

Todo lo demás (crear, guardar, duplicar) es local y se puede ejecutar.

---

## F1. Primeros pasos

Pantalla: Inicio.
1. Leer qué es MetroLab y el aviso de que los datos viven en el navegador.
2. Pulsar «Cargar datos de ejemplo».
3. Arrastrar un punto de la serie de ejemplo y ver cambiar el promedio, s y u_A. Pulsar «Restablecer».
4. Ver «Calibraciones por atender» (TER-001 vencida) y «Ensayos recientes».
5. Recorrer el menú: Ensayos, Calibraciones, Instrumentos, Señales, Disponibilidad.

## F2. Registrar un ensayo

Pantalla: Ensayos → Nuevo ensayo.
1. Título, fecha y magnitud (Temperatura); la unidad se completa sola.
2. Elegir instrumento TER-001 (aparece el aviso si no está operativo).
3. Pegar las cinco lecturas con coma decimal y ver la vista previa en vivo (gráfica y estadísticos).
4. Referencia opcional y «Comparar con» (promedio o una lectura).
5. Condiciones y observaciones. «Guardar ensayo».
6. Errores: título vacío y una lectura no numérica («Revisa la lectura 3: “abc” debe ser un número»); se corrige solo ese dato y se guarda.

## F3. Analizar un ensayo

Pantalla: Ensayos → un ensayo.
1. Gráfica de lecturas en orden de adquisición, banda ±s y promedio; panel de n, x̄, s y u_A.
2. Pasar el cursor por un punto: se resaltan su desviación, su fila en «Datos originales» y su término en la suma.
3. Explorar arrastrando un punto (o con las flechas): aviso «Explorando», «Restablecer» y «Guardar como copia».
4. «Ver procedimiento»: fórmulas con valores sustituidos y simulador de n para la incertidumbre tipo A.
5. Ensayo con referencia (bloque patrón 10 mm): error, corrección, error absoluto y porcentual.
6. Incertidumbre del resultado: tipo A, resolución (d/√12) y certificado (U/k); combinada, expandida con k y aporte de cada fuente.

## F4. Duplicar y modificar un ensayo

1. «Duplicar y modificar» abre el formulario con los datos del original.
2. Cambiar una lectura y guardar: queda una copia enlazada («Copia modificada de…») y el original no cambia.

## F5. Instrumentos

Pantalla: Instrumentos.
1. Lista con regla de calibración, estado de calibración y estado operativo; búsqueda y filtros (calibración, categoría, estado, archivados).
2. «Registrar instrumento»: identificación, características metrológicas y calibración (la próxima fecha se calcula con el intervalo).
3. Error de código repetido.
4. Ficha: calibración, ficha técnica, ensayos y calibraciones del instrumento; «Nuevo ensayo» y «Nueva calibración» desde la ficha.
5. Parada: «Eliminar» (sin ensayos) o «Archivar» (con ensayos), sin confirmar.

## F6. Calibración multipunto

Pantalla: Calibraciones → Nueva calibración.
1. Instrumento (MAN-001: completa magnitud, unidad e intervalo), patrón, tolerancia ± opcional y condiciones.
2. Tabla de puntos: referencia, indicación y sentido; el error aparece al escribir. «Cargar ejemplo del manómetro» y «Agregar recorrido de bajada».
3. Vista previa en vivo. «Guardar calibración».
4. Resultado: gráfica «Indicación» (con y = x) y «Error» (en unidades o % del intervalo), error máximo, histéresis H y H en % del intervalo.
5. «Ver procedimiento» y pregunta para discutir; tablas de datos originales y de pares.
6. «Duplicar y modificar».

## F7. Señales industriales

Pantalla: Señales.
1. Plantillas (nivel 4–20 mA, presión 0–10 V, temperatura 4–20 mA) y configuración del canal.
2. Señal → magnitud (12 mA → 2,5 m, 50 %) y magnitud → señal (3,75 m → 16 mA).
3. Modo práctica: escribir la predicción y «Revelar».
4. Entrada fuera del intervalo: aviso de extrapolación.
5. «Investigar una diferencia»: patrón 3,75 m y señal medida 15,8 mA → PLC 3,6875 m, error −0,0625 m.
6. «Guardar configuración».

## F8. Disponibilidad de una máquina

Pantalla: Disponibilidad.
1. «Cargar ejemplo 480 / 60» o ingresar el tiempo planificado.
2. Agregar paradas con duración, inicio opcional y motivo.
3. Resultado: frase con el porcentaje, tiempos, cinta del turno (paradas a escala) y cálculo explicado.
4. Errores: duración negativa, paradas que se solapan o que superan el tiempo planificado.
5. «Continuar con OEE»: ciclo ideal (s, min o h por pieza), piezas producidas y buenas; disponibilidad, rendimiento, calidad y OEE con cálculo, cascada de pérdidas y capacidad programada; datos faltantes, G > N, división por cero y rendimiento > 100 %.

## F9. Prácticas de clase

Pantalla: Prácticas.
1. Lista con el estado de cada práctica en este navegador.
2. Nivel de un tanque: datos, pregunta, respuesta del estudiante, «Revelar resultado» (2,50 m; −0,50 m), evaluación y explicación.
3. Calibración de un manómetro: tabla y gráfica de subida y bajada, respuesta y explicación del estudiante, resultado (5 bar; 0,06 bar).
4. Nombre, conclusión, guardado automático y «Empezar de nuevo».

---

## Videos propuestos (uno por flujo principal, 1 a 2 minutos)

1. Primeros pasos (F1)
2. Registrar y analizar un ensayo (F2 + F3)
3. Calibración multipunto (F6)
4. Señales industriales (F7)
5. Disponibilidad y OEE (F8)
6. Prácticas de clase (F9)

Los seis se unen en un video final (`manual/video/unificar.js`).

F4 y F5 quedan solo en el manual con capturas.
