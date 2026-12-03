import { describe, expect, it } from 'vitest';
import {
  avanzarCreencia,
  crearCreenciaInicial
} from '../ai/memoria/creencia';

describe('memoria probabilística del jugador', () => {
  // 0 = casilla libre; 1 = pared.
  //
  // Hay tres casillas libres en una fila:
  //     x=1  x=2  x=3
  //       .    .    .
  const mapa = [
    [1, 1, 1, 1, 1],
    [1, 0, 0, 0, 1],
    [1, 1, 1, 1, 1]
  ];

  it('coloca toda la probabilidad en la última posición observada', () => {
    const creencia = crearCreenciaInicial(mapa, 2, 1);

    expect(creencia[1][2]).toBe(1);
    expect(creencia[1][1]).toBe(0);
    expect(creencia[1][3]).toBe(0);
  });

  it('reparte la probabilidad entre quedarse, ir a izquierda o derecha', () => {
    const inicial = crearCreenciaInicial(mapa, 2, 1);
    const siguiente = avanzarCreencia(mapa, inicial);

    expect(siguiente[1][1]).toBeCloseTo(1 / 3);
    expect(siguiente[1][2]).toBeCloseTo(1 / 3);
    expect(siguiente[1][3]).toBeCloseTo(1 / 3);
  });

  it('no asigna probabilidad a las paredes', () => {
    const inicial = crearCreenciaInicial(mapa, 2, 1);
    const siguiente = avanzarCreencia(mapa, inicial);

    expect(siguiente[0][2]).toBe(0);
    expect(siguiente[2][2]).toBe(0);
  });

  it('conserva probabilidad total 1 durante varios pasos', () => {
    let creencia = crearCreenciaInicial(mapa, 2, 1);

    for (let paso = 0; paso < 5; paso += 1) {
      creencia = avanzarCreencia(mapa, creencia);
    }

    const total = creencia.reduce(
      (sumaFilas, fila) =>
        sumaFilas + fila.reduce((suma, valor) => suma + valor, 0),
      0
    );

    expect(total).toBeCloseTo(1);
  });

  it('rechaza una posición inicial sobre una pared', () => {
    expect(() => crearCreenciaInicial(mapa, 0, 0)).toThrow();
  });
});