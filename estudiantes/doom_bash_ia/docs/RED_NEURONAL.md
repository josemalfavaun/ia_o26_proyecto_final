# Red neuronal de combate ajustada con CMA-ES

Código: `src/ai/neural/` (`mlp.ts`, `cmaes.ts`, `steer.ts`; pesos en `red-pesos.json`). Entrenamiento y medición:
`npm run bench:red` → `resultados/bench-red.md`, `bench-red.csv` y `red-curva.csv`. Pruebas: `src/tests/ai-neural.test.ts`.

## Qué decide la red

Cuando un enemigo cuerpo a cuerpo ya ve al jugador, el juego base elige su movimiento con una táctica escrita a mano
(`computeTacticalMoveDirection`: acercarse, rodear, mantener distancia según un perfil por tipo de enemigo). Aquí esa
decisión la toma una red: 12 entradas, una capa oculta de 8 neuronas con tanh y 4 salidas, una por maniobra (acercarse,
rodear por un lado, rodear por el otro, retroceder); gana la de mayor puntaje. Son 140 pesos, escritos en TypeScript
sin librerías. El ataque no cambia: si está en rango, ataca como siempre.

Entradas (todas entre −1 y 1): distancia al jugador, si está en rango de ataque, su vida, si el jugador le apunta
(coseno y seno del ángulo entre la mira del jugador y el enemigo), espacio libre hacia el jugador, a cada lado y hacia
atrás (con el `castRay` del juego), aliados a menos de 3 celdas y si acaba de recibir un golpe.

## Cómo se entrenó

**Por qué CMA-ES y no retropropagación.** Para un enemigo no hay "maniobra correcta" que sirva de etiqueta: solo se
sabe, al final de la partida, si le fue bien. Con retropropagación habría que copiar a un maestro (la táctica original)
y en el mejor caso solo se le imitaría. CMA-ES es una estrategia evolutiva: muestrea pesos alrededor de una media,
evalúa cada candidato jugando y mueve la media y la escala de búsqueda hacia los mejores. Se usó la versión
**separable** (sep-CMA-ES, covarianza diagonal), la recomendada con muchas dimensiones; λ = 18 candidatos por
generación, σ inicial 0.5, 40 generaciones. La implementación se probó maximizando una cuadrática en 10 dimensiones.

**Escenario y aptitud.** Jugador (bot guionado) invulnerable 60 s; enemigos con A\*, alertados cada 2 s y oleadas del
director del juego. Aptitud = daño medio que los enemigos le hacen al jugador. Sin las oleadas, el bot mata a los
enemigos de cada nivel casi sin recibir daño y no hay nada que aprender (se midió antes de diseñar el escenario).

**Semillas separadas** (lo que pide la unidad de aprendizaje de máquina): entrenamiento con 12 semillas nuevas por
generación (4 por nivel, las mismas para todos los candidatos de esa generación); validación con 5001–5012 en los tres
niveles para elegir la generación; prueba una sola vez con 10001–10100 en esos tres niveles y en uno que la red no vio
(`shard-vault`), contra el bot del entrenamiento y contra uno de habilidad 0.5 que tampoco vio.

## Resultados (100 semillas; diferencias pareadas de daño al jugador, media ± IC95)

| Comparación | Resultado en los 8 casos (4 niveles × 2 jugadores) |
|---|---|
| Red entrenada − red al azar (sin entrenar) | **Mejor en los 8**: +3.8 a +13.2, todos significativos, también en el nivel y el jugador no vistos |
| Red entrenada − táctica original | **Empate en los 8** (de −7.6 ± 9.7 a +2.3 ± 3.5; ningún intervalo excluye el 0) |
| Red entrenada − "siempre acercarse" | **Empate en los 8** (de −3.5 ± 4.1 a +1.0 ± 1.0) |

**Lectura: resultado neutro.** La red aprendió lo básico: una red al azar rodea y retrocede sin sentido y hace la mitad
de daño; la entrenada casi siempre elige acercarse. Pero no descubrió nada mejor que la táctica escrita a mano ni que la
regla trivial "siempre acercarse".

**Por qué, con lo que muestran los datos:**

- La aptitud es muy ruidosa. La validación de la media de la distribución brinca entre 7.7 y 19.6 de una generación a
  otra sin tendencia (`red-curva.csv`). La generación elegida (la 4, con 19.6) es casi seguro un pico de ruido: elegir
  el máximo de 40 mediciones ruidosas sobreestima (la prueba da entre 9 y 22 según el nivel).
- En este escenario, acercarse ya es casi óptimo: los enemigos cuerpo a cuerpo solo hacen daño en contacto, y el bot
  los mata a casi todos (unos 15 de cada oleada) sin importar la maniobra.

## En el juego

Tecla `U`: regla original → A\* → A\* + acechador → **A\* + red neuronal**. También `?ia=red`. El panel (`I`) muestra
de qué generación son los pesos y qué porcentaje de las veces eligió cada maniobra.

## Límites

- Un solo entrenamiento (una semilla de CMA-ES); no se estimó la varianza entre entrenamientos.
- 12 episodios por candidato es poco para tanto ruido; con más presupuesto (o un escenario menos ruidoso) el resultado
  podría cambiar, pero no se probó.
- Contra bots, no contra personas; la entrada "el jugador me apunta" probablemente importa más contra personas.
- La red solo controla el movimiento en combate con el jugador a la vista; la navegación (A\*) y el ataque son los de
  siempre.
