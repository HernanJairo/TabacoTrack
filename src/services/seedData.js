import { round2 } from '../utils/calculations';

export function buildInitialSeedData() {
  const now = new Date().toISOString();

  const estufas = [
    {
      id: 'estufa-18',
      nro_orden: '00000133',
      estufa_nro: '18',
      fecha_carga: '2026-12-01',
      fecha_descarga: '2026-12-02',
      total_cajas_boleta: 28,
      total_kg_boleta: 1047,
      promedio_kg_caja: round2(1047 / 28), // 37.39 kg/caja
      cajas_acumuladas: 27,
      updatedAt: now,
    },
    {
      id: 'estufa-8',
      nro_orden: '00000134',
      estufa_nro: '8',
      fecha_carga: '2026-12-02',
      fecha_descarga: '2026-12-03',
      total_cajas_boleta: 28,
      total_kg_boleta: 1084,
      promedio_kg_caja: round2(1084 / 28), // 38.71 kg/caja
      cajas_acumuladas: 28,
      updatedAt: now,
    },
    {
      id: 'estufa-2',
      nro_orden: '00000135',
      estufa_nro: '2',
      fecha_carga: '2026-12-03',
      fecha_descarga: '2026-12-04',
      total_cajas_boleta: 19,
      total_kg_boleta: 701,
      promedio_kg_caja: round2(701 / 19), // 36.89 kg/caja
      cajas_acumuladas: 15,
      updatedAt: now,
    },
  ];

  const jornadas = [
    {
      id: 'jornada-miercoles',
      fecha: '2026-12-02',
      etiqueta_dia: 'Miércoles',
      integrantes_dia: 8,
      transporte: 'Moto 110',
      gasto_viaje: 500,
      precio_kg_aplicado: 250,
      items: [
        {
          estufa_id: 'estufa-18',
          estufa_nro: '18',
          nro_orden: '00000133',
          cajas_hechas: 27,
          total_cajas_boleta: 28,
          promedio_kg_caja: round2(1047 / 28),
          kilos_equipo_item: round2(27 * (1047 / 28)),
          cajas_acumuladas_post: 27,
        },
        {
          estufa_id: 'estufa-8',
          estufa_nro: '8',
          nro_orden: '00000134',
          cajas_hechas: 6,
          total_cajas_boleta: 28,
          promedio_kg_caja: round2(1084 / 28),
          kilos_equipo_item: round2(6 * (1084 / 28)),
          cajas_acumuladas_post: 6,
        },
      ],
      total_cajas_dia: 28,
      kilos_equipo_dia: 1054.9,
      mis_kilos_dia: round2(1054.9 / 8), // 131.86 kg
      ganancia_bruta_dia: Math.round((1054.9 / 8) * 250),
      notas: 'Semana inicial — Estufa 18 (27/28) + Estufa 8 inicio (6/28)',
      createdAt: '2026-12-02T18:00:00.000Z',
    },
    {
      id: 'jornada-jueves',
      fecha: '2026-12-03',
      etiqueta_dia: 'Jueves',
      integrantes_dia: 8,
      transporte: 'Moto 110',
      gasto_viaje: 500,
      precio_kg_aplicado: 250,
      items: [
        {
          estufa_id: 'estufa-8',
          estufa_nro: '8',
          nro_orden: '00000134',
          cajas_hechas: 22,
          total_cajas_boleta: 28,
          promedio_kg_caja: round2(1084 / 28),
          kilos_equipo_item: round2(22 * (1084 / 28)),
          cajas_acumuladas_post: 28,
        },
        {
          estufa_id: 'estufa-2',
          estufa_nro: '2',
          nro_orden: '00000135',
          cajas_hechas: 15,
          total_cajas_boleta: 19,
          promedio_kg_caja: round2(701 / 19),
          kilos_equipo_item: round2(15 * (701 / 19)),
          cajas_acumuladas_post: 15,
        },
      ],
      total_cajas_dia: 37,
      kilos_equipo_dia: 1405.1,
      mis_kilos_dia: round2(1405.1 / 8), // 175.64 kg
      ganancia_bruta_dia: Math.round((1405.1 / 8) * 250),
      notas: 'Semana inicial — Estufa 8 completada (22 restantes) + Estufa 2 (15/19, faltan 4)',
      createdAt: '2026-12-03T18:00:00.000Z',
    },
  ];

  return { estufas, jornadas };
}
