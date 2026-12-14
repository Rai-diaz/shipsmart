# SHIPSMART — demo académica

Comparador inteligente de servicios de paquetería (simulación). **Datos simulados**: las tarifas, plazos, puntuaciones e indicadores de fiabilidad no representan condiciones comerciales ni estadísticas reales de los transportistas.

## Ejecutar
Sin dependencias ni compilación. Desde esta carpeta:

    python3 -m http.server 8000     # o: npx serve .
    # abrir http://localhost:8000

Tests del motor de cálculo (62 pruebas): `node tests/engine.test.js`

## Estructura
- `js/data.js` — dataset simulado (transportistas, servicios, tramos, zonas, fiabilidad, perfiles e historial demo).
- `js/engine.js` — lógica pura: zonas, peso volumétrico/facturable, tarifas y suplementos, tarifas negociadas, fiabilidad con fallback, sostenibilidad, modelo multicriterio, explicación, CSV.
- `js/store.js` — estado y persistencia en localStorage; estadísticas.
- `js/ui.js` — iconos, formato, modales, avisos.
- `js/app.js` — navegación por hash, perfiles, ilustraciones SVG.
- `js/views/*.js` — Inicio, Comparador, Resultados, Historial, Panel empresarial, Puntos/Configuración, Información.

## Migración a Next.js + TypeScript (siguiente paso)
1. `engine.js` y `data.js` → `lib/engine.ts` y `lib/data.ts` (añadir tipos `Service`, `Quote`, `Shipment`).
2. `store.js` → tablas en Supabase (`profiles`, `searches`, `negotiated_tariffs`, `overrides`) con RLS por usuario.
3. Cada vista → una ruta de `app/` con componentes React (ShipmentForm, CarrierCard, RecommendationPanel, PriceBreakdown, ReliabilityIndicator, TariffEditor…).
