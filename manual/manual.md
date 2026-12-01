# Manual de usuario de MetroLab

MetroLab es una aplicación web para las prácticas de metrología e instrumentación industrial. Reúne en un mismo lugar el instrumento que usaste, las lecturas originales, la gráfica y los cálculos, de modo que cada resultado se puede rastrear hasta la lectura que lo produjo.

Dirección: **https://metrolab-web.vercel.app**. Funciona en computador y en celular, sin instalar nada.

## Antes de empezar

- **No hay cuentas ni inicio de sesión.** Profesor y estudiantes usan las mismas funciones.
- **Los datos se guardan solo en tu navegador.** No se envían a ningún servidor. Si cambias de computador o de navegador, o si borras los datos del navegador, no los verás. En un computador compartido, otras personas que usen el mismo perfil del navegador pueden verlos.
- **Los registros guardados no se sobrescriben.** Para cambiar un ensayo o una calibración se usa «Duplicar y modificar», que crea una copia identificada y deja intacto el original.
- **Los números aceptan coma o punto decimal.** Puedes escribir 28,1 o 28.1.
- **«Ver procedimiento»** está en todos los cálculos y muestra la fórmula, la sustitución con tus valores y su interpretación.

## Estados que verás

| Indicador | Significado |
|---|---|
| Calibración vigente / vence hoy / vencida / sin fecha | Fecha de la próxima calibración del instrumento, calculada con la última calibración y el intervalo. |
| Operativo / En calibración / Fuera de servicio | Estado de uso del instrumento. Es independiente de la fecha de calibración. |
| Archivado | Instrumento retirado que conserva sus ensayos y calibraciones. |
| Copia | Ensayo o calibración creado con «Duplicar y modificar». |
| Explorando | Estás moviendo puntos en la gráfica; el ensayo guardado no cambia. |
| Extrapolado | La entrada está fuera del intervalo configurado de la señal. |

---

## 1. Primeros pasos

1. Abre MetroLab. La primera vez el navegador no tiene datos.

   ![Inicio sin datos](capturas/F1-01-inicio-vacio.png)

2. Pulsa **«Cargar datos de ejemplo»**. Se crean cuatro instrumentos (calibrador CAL-001, termómetro TER-001, manómetro MAN-001 y multímetro MUL-001), dos ensayos y una calibración. Puedes trabajar sobre ellos o empezar desde cero.
3. En el inicio hay una **serie de ejemplo** que puedes manipular. Arrastra un punto con el mouse o el dedo, o selecciónalo y usa las flechas del teclado. El promedio, la desviación estándar s y la incertidumbre tipo A u<sub>A</sub> cambian al instante. **«Restablecer»** vuelve a la serie original.

   ![Serie de ejemplo con un punto movido](capturas/F1-02-serie-de-ejemplo-explorada.png)

4. Más abajo están los accesos a cada módulo, los **ensayos recientes** y las **calibraciones por atender** (instrumentos con la calibración vencida o que vence hoy).

   ![Ensayos recientes y calibraciones por atender](capturas/F1-03-ensayos-recientes-y-calibraciones.png)

5. El menú superior lleva a cada módulo: Ensayos, Calibraciones, Instrumentos, Señales y Disponibilidad.

   ![Menú](capturas/F1-04-menu.png)

## 2. Registrar un ensayo

Un ensayo es una serie de lecturas de una magnitud, en el orden en que se tomaron.

1. Entra a **Ensayos** y pulsa **«Nuevo ensayo»**. La lista muestra cada ensayo con su número (E-0001), su magnitud, sus lecturas en miniatura y su promedio.

   ![Lista de ensayos](capturas/F2-01-lista-de-ensayos.png)

2. Si guardas sin completar los datos, cada campo te dice qué falta.

   ![Validación del formulario](capturas/F2-02-validacion.png)

3. Completa el **título**, la **fecha** y la **magnitud**; la unidad se llena sola. El **instrumento** es opcional y la lista muestra los de esa magnitud. Si el instrumento no está operativo, aparece un aviso.
4. Escribe o pega las **lecturas en orden de adquisición**: una por línea, o separadas por espacio, «;» o «/». A la derecha, la **vista previa en vivo** dibuja la gráfica y calcula n, promedio, s y u<sub>A</sub> mientras escribes.

   ![Formulario con vista previa en vivo](capturas/F2-03-formulario-con-vista-previa.png)

5. Si escribes mal una lectura, el formulario te dice cuál corregir, por ejemplo «Revisa la lectura 3: “abc” debe ser un número». Las demás lecturas se conservan y siguen apareciendo en la vista previa: corrige solo ese dato y guarda. El mensaje desaparece en cuanto lo corriges.

   ![Lectura no válida](capturas/F2-04-lectura-no-valida.png)

6. Si el ejercicio tiene un **valor de referencia** (por ejemplo, un bloque patrón), escríbelo y elige si se compara con el promedio o con una lectura. Agrega condiciones y observaciones si quieres, y pulsa **«Guardar ensayo»**.

## 3. Analizar un ensayo

1. Al abrir un ensayo ves la **gráfica de lecturas en orden de adquisición**: cada punto es una lectura, la línea discontinua es el promedio y la franja es la banda ±s. A la derecha están n, el promedio, s y u<sub>A</sub> con su fórmula.

   ![Análisis de un ensayo](capturas/F3-01-analisis.png)

2. Pasa el cursor por un punto para ver su valor y su **desviación** respecto del promedio. Su fila en «Datos originales» y su término en el procedimiento se resaltan.

   ![Desviación de una lectura](capturas/F3-02-desviacion-de-una-lectura.png)

3. **Explora** arrastrando un punto (o con las flechas). Aparece el aviso «Explorando: el ensayo guardado no cambia». Pulsa **«Restablecer»** para volver, o **«Guardar como copia»** si quieres conservar la versión explorada como un ensayo nuevo.

   ![Explorando un punto](capturas/F3-03-explorando.png)

4. **«Ver procedimiento»** despliega los pasos: promedio, varianza muestral, desviación estándar e incertidumbre tipo A, con tus valores sustituidos.

   ![Procedimiento](capturas/F3-04-procedimiento.png)

5. El **simulador de n** responde «¿y si tomaras más lecturas con la misma dispersión?». Al mover el control, la curva muestra cómo baja u<sub>A</sub>; la línea punteada marca tu ensayo.

   ![Simulador de n](capturas/F3-05-simulador-de-n.png)

6. **«Datos originales»** conserva las lecturas tal como se guardaron, con su desviación y una barra que muestra hacia dónde y cuánto se alejan del promedio.

   ![Datos originales](capturas/F3-06-datos-originales.png)

7. Si el ensayo tiene referencia, se muestran el **error** (valor comparado − referencia), la **corrección** (con signo contrario), el error absoluto y el porcentual. Con referencia cero o en °C, la app explica por qué el porcentaje no se calcula.

   ![Comparación con la referencia](capturas/F3-07-comparacion-con-referencia.png)

8. **Incertidumbre del resultado.** Debajo del análisis puedes armar el presupuesto de incertidumbre con las fuentes que tengas:
   - **Lecturas repetidas (tipo A):** s/√n, calculado con tus lecturas. Con una sola lectura la app explica que hacen falta al menos dos.
   - **Resolución del instrumento (tipo B):** si el instrumento digital redondea a una resolución d, su aporte es d/√12. «Usar la del instrumento» toma la resolución de la ficha.
   - **Certificado de calibración (tipo B):** escribe la incertidumbre expandida del certificado y su factor k; su aporte es U/k.

   La tabla muestra cuánto aporta cada fuente (u<sub>i</sub> y su porcentaje de u<sub>c</sub>²). La incertidumbre combinada es u<sub>c</sub> = √(Σ u<sub>i</sub>²) y la expandida es U = k·u<sub>c</sub>, con el factor k que elijas. Por ejemplo, aportes de 0,03 y 0,04 mm dan u<sub>c</sub> = 0,05 mm y, con k = 2, U = 0,10 mm. El resultado se informa como promedio ± U, con U redondeada a dos cifras significativas. «Ver cálculo de la incertidumbre» muestra cada fórmula con tus valores. Esta versión supone aportes independientes y en la misma unidad. Los datos del presupuesto se guardan con el ensayo, sin modificar las lecturas.

   ![Incertidumbre del resultado](capturas/F3-08-incertidumbre.png)

## 4. Duplicar y modificar un ensayo

1. En un ensayo, pulsa **«Duplicar y modificar»**. Se abre el formulario con los datos del original y el aviso de que los cambios se guardan como un ensayo nuevo.

   ![Copia en edición](capturas/F4-01-copia-en-edicion.png)

2. Cambia lo que necesites y guarda. La copia indica «Copia modificada de…» con un enlace al original, que no cambia.

   ![Copia guardada](capturas/F4-02-copia-guardada.png)

## 5. Instrumentos

1. **Instrumentos** muestra cada ficha con su código, magnitud, rango, una **regla de calibración** (avance entre la última y la próxima calibración), el estado de calibración y el estado operativo. Puedes buscar por código, nombre, marca, serie o ubicación.

   ![Lista de instrumentos](capturas/F5-01-lista-de-instrumentos.png)

2. Los botones de calibración filtran la lista (todas, vencidas, vencen hoy, vigentes, sin fecha) y muestran cuántos hay en cada grupo. También puedes filtrar por categoría y estado, y mostrar los archivados.

   ![Filtro de calibraciones vencidas](capturas/F5-02-filtro-vencidas.png)

3. **«Registrar instrumento»** pide identificación, características metrológicas y calibración. La **próxima calibración** se calcula sola a partir de la última fecha y el intervalo en meses. El código debe ser único; si ya existe, el formulario lo indica.

   ![Registro y código repetido](capturas/F5-03-registro-y-codigo-repetido.png)

4. La **ficha** reúne la calibración, la ficha técnica y los ensayos y calibraciones hechos con el instrumento. Desde aquí puedes crear un **nuevo ensayo** o una **nueva calibración** ya vinculados.

   ![Ficha del instrumento](capturas/F5-04-ficha.png)

5. Un instrumento **sin** ensayos ni calibraciones se puede **eliminar**. Si ya tiene registros, se **archiva** para conservar el vínculo. Ambas acciones piden confirmación; «Restaurar» devuelve un instrumento archivado a la lista.

   ![Botón Archivar](capturas/F5-05-archivar-sin-confirmar.png)

## 6. Calibración multipunto

Compara la indicación del instrumento con un patrón en varios puntos del intervalo, subiendo y bajando, para obtener su error y su histéresis.

1. Entra a **Calibraciones** (o pulsa «Nueva calibración» desde Ensayos o desde la ficha del instrumento). La lista muestra cada calibración con su intervalo, número de puntos e histéresis.

   ![Lista de calibraciones](capturas/F6-01-lista-de-calibraciones.png)

2. En **«Nueva calibración»**, elige el instrumento (completa la magnitud, la unidad y el intervalo con su rango) y escribe el patrón. Si el ejercicio fija un error máximo, escribe la **tolerancia ±** en la misma unidad; si la dejas vacía, solo se muestra el error. Luego registra los **puntos de subida**: referencia x, indicación y y sentido. El error y − x aparece en cada fila y, con tolerancia, también si el punto queda **dentro**, **en el límite** o **fuera**.

   ![Puntos de subida](capturas/F6-02-puntos-de-subida.png)

3. **«Agregar recorrido de bajada»** crea las filas de bajada con las mismas referencias en orden inverso; solo escribes las indicaciones. La **vista previa en vivo** muestra la gráfica, el error máximo y la histéresis. «Cargar ejemplo del manómetro» llena el ejercicio de la guía.

   ![Recorrido de bajada y vista previa](capturas/F6-03-recorrido-de-bajada-y-vista-previa.png)

4. Al guardar ves el resultado: la gráfica **«Indicación»** frente a la referencia con la recta ideal y = x, el **error máximo**, la **histéresis H** (la mayor diferencia entre subida y bajada en una misma referencia) y H en % del intervalo. Si hay tolerancia, el resumen cuenta cuántos puntos quedan dentro, en el límite y fuera. Por ejemplo, con ±0,10 bar, un error de −0,08 bar está dentro, +0,10 bar está justo en el límite y +0,12 bar está fuera. El signo se conserva: positivo si el instrumento indica más que el patrón y negativo si indica menos. La comparación usa el error observado, sin considerar la incertidumbre.

   ![Resultado de la calibración](capturas/F6-04-resultado.png)

5. La vista **«Error»** amplía las diferencias alrededor de cero, en unidades o en % del intervalo, y dibuja las líneas de +tolerancia y −tolerancia cuando el ejercicio las tiene.

   ![Gráfica de error](capturas/F6-05-grafica-de-error.png)

6. **«Ver procedimiento»** muestra el error y la corrección del punto de mayor error, el cálculo de la histéresis y una pregunta para discutir en clase.

   ![Procedimiento de la calibración](capturas/F6-06-procedimiento.png)

7. Abajo están los **datos originales** con error, corrección, % del intervalo y, si hay tolerancia, el estado de cada punto; y los **pares para histéresis**, que promedian las repeticiones por sentido. Una referencia medida en un solo sentido aparece como «pendiente».

   ![Tablas de la calibración](capturas/F6-07-tablas.png)

## 7. Señales industriales

Un transmisor convierte la magnitud física en una señal lineal (4–20 mA o 0–10 V) que lee el PLC.

1. Elige una **plantilla** (nivel, presión o temperatura) o configura el canal: magnitud, unidad, extremos físicos X<sub>0</sub> y X<sub>1</sub> y extremos de señal S<sub>0</sub> y S<sub>1</sub>. La escala puede ser descendente. **«Guardar configuración»** la deja como plantilla en tu navegador.
2. En **«Señal → magnitud»**, escribe la señal recibida y obtén la indicación del PLC y el % del intervalo. La gráfica muestra la recta del canal y el punto calculado.

   ![Señal a magnitud](capturas/F7-01-senales.png)

3. En **«Magnitud → señal»**, escribe el valor físico y obtén la señal que debería llegar. Al cambiar de sentido, el campo conserva el mismo punto (12 mA se convierte en 2,5 m).

   ![Magnitud a señal](capturas/F7-02-magnitud-a-senal.png)

4. **Modo práctica:** activa la casilla, escribe tu predicción y pulsa **«Revelar»**. La app muestra el resultado y la diferencia con tu predicción.

   ![Predicción antes de revelar](capturas/F7-03-modo-practica-antes.png)

   ![Resultado revelado](capturas/F7-04-modo-practica-revelado.png)

5. Si la entrada está fuera del intervalo configurado, el resultado aparece como **extrapolado**.

   ![Extrapolación](capturas/F7-05-extrapolacion.png)

6. **«Investigar una diferencia»** compara el valor de un patrón con la señal que realmente llega: muestra la señal esperada, la indicación del PLC y el error, y marca en la gráfica la señal medida y la esperada.

   ![Investigar una diferencia](capturas/F7-06-investigar-diferencia.png)

7. **«Ver procedimiento»** muestra la fracción del intervalo y la recta con tus valores.

   ![Procedimiento de la señal](capturas/F7-07-procedimiento.png)

## 8. Disponibilidad de una máquina

1. Escribe el **tiempo planificado** del turno y elige la unidad (minutos u horas), o pulsa **«Cargar ejemplo 480 / 60»**.

   ![Disponibilidad sin datos](capturas/F8-01-disponibilidad-vacia.png)

2. **«Agregar parada»** por cada interrupción: duración, inicio (opcional) y motivo. El resultado se actualiza mientras escribes: la frase con el porcentaje disponible, los tiempos operativo y en parada, y la **cinta del turno**, donde cada parada ocupa exactamente su duración. Las paradas sin inicio se dibujan rayadas al final. El **cálculo explicado** muestra la fórmula y cuántos puntos porcentuales resta cada parada.

   ![Resultado y cinta del turno](capturas/F8-02-resultado-y-cinta.png)

3. Si hay datos imposibles (duración negativa, paradas que se solapan o que superan el tiempo planificado), la app indica qué revisar y no muestra el resultado.

   ![Validación de disponibilidad](capturas/F8-03-validacion.png)

4. Con el resultado de disponibilidad a la vista, pulsa **«Continuar con OEE»**. La app reutiliza el tiempo planificado y las paradas que ya escribiste; «Editar las paradas» te lleva de vuelta a ellas.

   ![Continuar con OEE](capturas/F8-04-continuar-con-oee.png)

5. Escribe solo tres datos más: el **tiempo de ciclo ideal por pieza** (en s, min o h por pieza; se convierte a la unidad del turno), las **piezas producidas (N)** y las **piezas buenas a la primera (G)**. Verás por separado:
   - **Disponibilidad** A = O/T: fracción del tiempo planificado en la que hubo operación.
   - **Rendimiento** R = c·N/O: tiempo ideal de las piezas producidas frente al tiempo que la máquina operó.
   - **Calidad** Q = G/N: piezas buenas a la primera; también muestra los rechazos o reprocesos.

   Al final aparece el **OEE = A × R × Q**, con la comprobación c·G/T. Por ejemplo, con 480 min planificados, 60 min de parada, ciclo ideal de 1 min/pieza, 350 piezas y 336 buenas: A = 87,50 %, R = 83,33 %, Q = 96,00 % y OEE = 70,00 %. Las barras de **«Dónde se pierde el tiempo»** muestran cuánto se pierde por paradas, por rendimiento y por calidad, y la tarjeta **«Producción frente a capacidad programada»** compara las piezas fabricadas con las que cabían en el turno.

   La app avisa si falta un dato, si las piezas buenas superan las producidas, si los conteos no son enteros, si una división sería por cero (sin piezas o sin tiempo operativo) o si el rendimiento supera el 100 %, lo que suele indicar un ciclo o una unidad mal escritos.

   ![OEE](capturas/F8-05-oee.png)

## 9. Prácticas de clase

Ejercicios listos para usar en clase. Profesor y estudiantes abren la misma práctica en la misma dirección, sin crear cuentas: el enunciado y los datos son iguales para todos, y las respuestas y la conclusión de cada uno quedan guardadas en su navegador.

1. Entra a **Prácticas** desde el menú. Cada práctica muestra si en ese navegador está sin empezar, en curso, con el resultado revelado o con conclusión.

   ![Prácticas de clase](capturas/F9-01-practicas.png)

2. **Nivel de un tanque.** Un transmisor de 4 a 20 mA mide el nivel de un tanque de 0 a 5 m. La pregunta es: «Si el patrón indica 3,00 m y al PLC llegan 12 mA, ¿qué nivel mostrará el PLC y cuánto difiere del patrón?». Escribe tu nombre (opcional), tu respuesta y cómo la calculaste. «Revelar resultado» se activa cuando hayas escrito el nivel.

   ![Pregunta del tanque](capturas/F9-02-tanque-pregunta.png)

3. Al revelar, la app muestra que el PLC indica **2,50 m**, es decir, **0,50 m por debajo** del patrón, y señala si tus valores coinciden. El procedimiento explica el cálculo, la gráfica marca lo que indica el patrón y lo que indica el PLC, y una pregunta invita a discutir qué revisar primero.

   ![Resultado del tanque](capturas/F9-03-tanque-resultado.png)

4. **Calibración de un manómetro.** Con las lecturas de subida y bajada del ejemplo, identifica a qué presión se da la mayor diferencia y explica cómo la encontraste usando la tabla y la gráfica. Al revelar, la tabla resalta el punto (5 bar, 0,06 bar) y muestra la diferencia en cada presión.

   ![Práctica del manómetro](capturas/F9-04-manometro.png)

5. Al final de cada práctica hay un espacio para la **conclusión**. Todo se guarda al instante en el navegador, así que puedes cerrar y volver. **«Empezar de nuevo»** borra tus respuestas de esa práctica en ese navegador, después de confirmar.

---

## Preguntas frecuentes

**¿Por qué no veo mis datos en otro computador?** Porque se guardan solo en el navegador donde los creaste. Esta versión no tiene cuentas ni sincronización.

**¿Cómo corrijo un ensayo ya guardado?** Con «Duplicar y modificar». El original no se borra, así se conserva la evidencia de lo medido.

**¿Por qué no aparece el error porcentual?** Porque la referencia es cero (el porcentaje queda indefinido) o la escala es de temperatura en °C, cuyo cero es arbitrario.

**¿Qué diferencia hay entre s y u<sub>A</sub>?** s describe cuánto se dispersan las lecturas individuales; u<sub>A</sub> = s/√n describe la incertidumbre del promedio y disminuye al tomar más lecturas.

**¿Qué diferencia hay entre u<sub>c</sub> y U?** u<sub>c</sub> combina todas las fuentes como una incertidumbre estándar; U = k·u<sub>c</sub> la amplía con el factor de cobertura k para informar el resultado.
