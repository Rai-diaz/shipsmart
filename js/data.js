/* SHIPSMART · data.js
 * Dataset SIMULADO y estable para la demo académica.
 * Ninguna tarifa, plazo, indicador de fiabilidad ni emisión representa
 * condiciones comerciales o estadísticas reales de los transportistas.
 */
(function (root) {
  'use strict';
  const SS = root.SS = root.SS || {};

  SS.DISCLAIMER = 'Datos simulados. Las tarifas, plazos, puntuaciones e indicadores de fiabilidad no representan condiciones comerciales ni estadísticas reales de los transportistas.';
  SS.DATA_PERIOD = 'Periodo ficticio: ene–jun 2026';

  /* ---------- Geografía (estructura ampliable a otros países) ---------- */
  SS.COUNTRIES = [
    { code: 'ES', name: 'España', active: true, postalPattern: '^\\d{5}$' },
    { code: 'PT', name: 'Portugal (próximamente)', active: false },
    { code: 'FR', name: 'Francia (próximamente)', active: false }
  ];

  SS.REGIONS = {
    NE: 'Noreste (Cataluña y Aragón)',
    ESTE: 'Levante (C. Valenciana y Murcia)',
    CENTRO: 'Centro (Madrid y Castilla-La Mancha)',
    CYL: 'Castilla y León',
    NORTE: 'Norte (País Vasco, Navarra, La Rioja, Cantabria)',
    NOROESTE: 'Noroeste (Galicia y Asturias)',
    SUR: 'Sur (Andalucía)',
    OESTE: 'Oeste (Extremadura)',
    BAL: 'Illes Balears',
    CAN: 'Canarias',
    CEU: 'Ceuta',
    MEL: 'Melilla'
  };

  // código provincial (2 primeros dígitos del CP) → [nombre, región]
  SS.PROVINCES = {
    '01': ['Araba/Álava', 'NORTE'], '02': ['Albacete', 'CENTRO'], '03': ['Alicante', 'ESTE'],
    '04': ['Almería', 'SUR'], '05': ['Ávila', 'CYL'], '06': ['Badajoz', 'OESTE'],
    '07': ['Illes Balears', 'BAL'], '08': ['Barcelona', 'NE'], '09': ['Burgos', 'CYL'],
    '10': ['Cáceres', 'OESTE'], '11': ['Cádiz', 'SUR'], '12': ['Castellón', 'ESTE'],
    '13': ['Ciudad Real', 'CENTRO'], '14': ['Córdoba', 'SUR'], '15': ['A Coruña', 'NOROESTE'],
    '16': ['Cuenca', 'CENTRO'], '17': ['Girona', 'NE'], '18': ['Granada', 'SUR'],
    '19': ['Guadalajara', 'CENTRO'], '20': ['Gipuzkoa', 'NORTE'], '21': ['Huelva', 'SUR'],
    '22': ['Huesca', 'NE'], '23': ['Jaén', 'SUR'], '24': ['León', 'CYL'],
    '25': ['Lleida', 'NE'], '26': ['La Rioja', 'NORTE'], '27': ['Lugo', 'NOROESTE'],
    '28': ['Madrid', 'CENTRO'], '29': ['Málaga', 'SUR'], '30': ['Murcia', 'ESTE'],
    '31': ['Navarra', 'NORTE'], '32': ['Ourense', 'NOROESTE'], '33': ['Asturias', 'NOROESTE'],
    '34': ['Palencia', 'CYL'], '35': ['Las Palmas', 'CAN'], '36': ['Pontevedra', 'NOROESTE'],
    '37': ['Salamanca', 'CYL'], '38': ['S.C. de Tenerife', 'CAN'], '39': ['Cantabria', 'NORTE'],
    '40': ['Segovia', 'CYL'], '41': ['Sevilla', 'SUR'], '42': ['Soria', 'CYL'],
    '43': ['Tarragona', 'NE'], '44': ['Teruel', 'NE'], '45': ['Toledo', 'CENTRO'],
    '46': ['Valencia', 'ESTE'], '47': ['Valladolid', 'CYL'], '48': ['Bizkaia', 'NORTE'],
    '49': ['Zamora', 'CYL'], '50': ['Zaragoza', 'NE'], '51': ['Ceuta', 'CEU'], '52': ['Melilla', 'MEL']
  };

  SS.ZONES = {
    provincial: { label: 'Provincial', km: 35 },
    regional: { label: 'Regional', km: 200 },
    peninsular: { label: 'Nacional peninsular', km: 550 },
    baleares: { label: 'Baleares', km: 450 },
    canarias: { label: 'Canarias', km: 2000 },
    ceutamelilla: { label: 'Ceuta y Melilla', km: 650 }
  };
  SS.ZONE_KEYS = Object.keys(SS.ZONES);

  /* ---------- Catálogos ---------- */
  SS.GOODS = [
    { id: 'docs', label: 'Documentación' },
    { id: 'ropa', label: 'Ropa y textil' },
    { id: 'electronica', label: 'Electrónica' },
    { id: 'fragil', label: 'Productos frágiles' },
    { id: 'alimentacion', label: 'Alimentación no perecedera' },
    { id: 'otros', label: 'Otros (no peligrosos)' }
  ];

  SS.PICKUP_MODES = {
    home: { label: 'Recogida en domicilio', short: 'Recogida domicilio', comfort: 100 },
    point: { label: 'Depósito en punto de conveniencia', short: 'Depósito en punto', comfort: 65 },
    locker: { label: 'Depósito en locker', short: 'Depósito en locker', comfort: 75 },
    office: { label: 'Depósito en oficina del transportista', short: 'Depósito en oficina', comfort: 50 }
  };
  SS.DELIVERY_MODES = {
    home: { label: 'Entrega a domicilio', short: 'Entrega domicilio', comfort: 100, lastMileG: 190 },
    point: { label: 'Entrega en punto de recogida', short: 'Entrega en punto', comfort: 70, lastMileG: 70 },
    locker: { label: 'Entrega en locker', short: 'Entrega en locker', comfort: 80, lastMileG: 45 },
    office: { label: 'Entrega en oficina', short: 'Entrega en oficina', comfort: 55, lastMileG: 60 }
  };

  SS.CRITERIA = {
    price: { label: 'Precio', dir: -1 },
    time: { label: 'Rapidez', dir: -1 },
    reliability: { label: 'Fiabilidad', dir: 1 },
    insurance: { label: 'Seguro', dir: 1 },
    comfort: { label: 'Comodidad', dir: 1 },
    eco: { label: 'Sostenibilidad', dir: -1 }
  };
  SS.CRITERIA_KEYS = Object.keys(SS.CRITERIA);
  SS.PRIORITY_LEVELS = [
    { v: 0, label: 'Nada' }, { v: 1, label: 'Baja' }, { v: 2, label: 'Media' }, { v: 3, label: 'Alta' }
  ];
  SS.PRESETS = {
    equilibrado: { label: 'Equilibrado', w: { price: 2, time: 2, reliability: 2, insurance: 1, comfort: 1, eco: 1 } },
    barato: { label: 'Lo más económico', w: { price: 3, time: 1, reliability: 1, insurance: 0, comfort: 0, eco: 0 } },
    urgente: { label: 'Urgente', w: { price: 1, time: 3, reliability: 2, insurance: 0, comfort: 1, eco: 0 } },
    seguro: { label: 'Seguro y fiable', w: { price: 1, time: 1, reliability: 3, insurance: 3, comfort: 1, eco: 0 } },
    eco: { label: 'Sostenible', w: { price: 1, time: 0, reliability: 1, insurance: 0, comfort: 1, eco: 3 } }
  };

  /* ---------- Transportistas ----------
   * Los nombres se usan solo para identificar a los transportistas dentro de la
   * simulación. Los colores son de la interfaz, no de las marcas.
   */
  SS.CARRIERS = [
    { id: 'correos', name: 'Correos', trade: 'Correos', color: '#0a5cff', abbr: 'CO' },
    { id: 'cex', name: 'Correos Express', trade: 'Correos Express', color: '#7a3cf0', abbr: 'CX' },
    { id: 'seur', name: 'SEUR', trade: 'SEUR', color: '#e6261f', abbr: 'SE' },
    { id: 'mrw', name: 'MRW', trade: 'MRW', color: '#00a05a', abbr: 'MR' },
    { id: 'gls', name: 'GLS', trade: 'GLS', color: '#ffb400', abbr: 'GL' },
    { id: 'dhl', name: 'DHL', trade: 'DHL', color: '#00a3b4', abbr: 'DH' },
    { id: 'ups', name: 'UPS', trade: 'UPS', color: '#8a5a2b', abbr: 'UP' },
    { id: 'nacex', name: 'NACEX', trade: 'NACEX', color: '#e0457b', abbr: 'NX' },
    { id: 'fedex', name: 'FedEx', trade: 'FedEx', color: '#4b5563', abbr: 'FX' }
  ];

  SS.BRACKETS = [1, 3, 5, 10, 20, 30];
  const ALLZ = { provincial: 1, regional: 1, peninsular: 1, baleares: 1, canarias: 1, ceutamelilla: 1 };
  const brk = (prices) => prices.map((p, i) => ({ upTo: SS.BRACKETS[i], price: p }));
  const zf = (bal, can, cm) => ({ provincial: 0.85, regional: 0.94, peninsular: 1, baleares: bal, canarias: can, ceutamelilla: cm });
  const tr = (p, r, n, b, c, m) => ({ provincial: p, regional: r, peninsular: n, baleares: b, canarias: c, ceutamelilla: m });

  const DEFAULTS = {
    divisor: 5000, billing: 'max', rounding: 0.5, maxKg: 30, maxSide: 150, maxGirth: 300,
    fuelPct: 4, oversizeSide: 100, oversizeFee: 6, heavyKg: 20, heavyFee: 4, fragileFee: 2.5,
    acceptsFragile: true,
    insurance: { included: 50, ratePct: 1.0, minFee: 1.5, maxCover: 3000 },
    features: { attempts: 2, saturday: false, slot: false, notify: true },
    pointDelay: 0, transport: 'road', ecoFleet: false, relAdj: 0
  };

  function svc(o) {
    const s = Object.assign({}, DEFAULTS, o);
    s.insurance = Object.assign({}, DEFAULTS.insurance, o.insurance || {});
    s.features = Object.assign({}, DEFAULTS.features, o.features || {});
    return s;
  }

  // transit: null = zona sin cobertura. pickup/delivery: precio (€) o ausente = no ofrecido.
  SS.SERVICES = [
    svc({ id: 'cor-std', carrier: 'correos', name: 'Estándar 48–72 h', type: 'Económico', divisor: 6000,
      brackets: brk([4.2, 5.1, 6.0, 8.1, 11.6, 15.4]), extraKg: 0.48, zoneFactor: zf(1.40, 1.95, 1.60),
      transit: tr(2, 2, 3, 4, 5, 4), fuelPct: 2,
      pickup: { home: 3.0, office: 0, point: 0.2, locker: 0 }, delivery: { home: 0, office: -0.5, point: -0.4, locker: -0.6 },
      insurance: { included: 50, ratePct: 1.0, minFee: 1.2, maxCover: 3000 },
      features: { attempts: 2, saturday: false, slot: false, notify: true }, pointDelay: 1, ecoFleet: true, transport: 'mixed' }),
    svc({ id: 'cor-urg', carrier: 'correos', name: 'Urgente 24–48 h', type: 'Urgente', divisor: 6000,
      brackets: brk([5.6, 6.7, 7.9, 10.6, 15.2, 19.9]), extraKg: 0.6, zoneFactor: zf(1.45, 2.05, 1.65),
      transit: tr(1, 1, 2, 3, 4, 3), fuelPct: 3,
      pickup: { home: 2.5, office: 0, point: 0.2, locker: 0 }, delivery: { home: 0, office: -0.4, point: -0.3, locker: -0.5 },
      insurance: { included: 100, ratePct: 1.0, minFee: 1.2, maxCover: 3000 },
      features: { attempts: 2, saturday: false, slot: false, notify: true }, ecoFleet: true, transport: 'air' }),

    svc({ id: 'cex-24', carrier: 'cex', name: 'Urgente 24 h', type: 'Urgente', divisor: 5000,
      brackets: brk([6.4, 7.6, 8.9, 11.8, 16.7, 22.1]), extraKg: 0.7, zoneFactor: zf(1.50, 2.20, 1.80),
      transit: tr(1, 1, 1, 2, 3, 3),
      pickup: { home: 0, office: -0.6 }, delivery: { home: 0, office: -0.5, point: -0.4 },
      insurance: { included: 300, ratePct: 1.2, minFee: 2, maxCover: 6000 },
      features: { attempts: 2, saturday: false, slot: true, notify: true }, transport: 'air' }),
    svc({ id: 'cex-eco', carrier: 'cex', name: 'Economy 48–72 h', type: 'Económico', divisor: 5000,
      brackets: brk([4.9, 5.8, 6.8, 9.0, 12.8, 16.9]), extraKg: 0.5, zoneFactor: zf(1.40, 1, 1),
      transit: tr(2, 2, 3, 4, null, null), maxKg: 40,
      pickup: { home: 1.5, office: 0 }, delivery: { home: 0, office: -0.5, point: -0.4 },
      insurance: { included: 100, ratePct: 1.2, minFee: 2, maxCover: 3000 } }),

    svc({ id: 'seur-24', carrier: 'seur', name: 'Urgente 24 h', type: 'Urgente', divisor: 4000,
      brackets: brk([6.9, 7.9, 9.2, 12.3, 17.5, 23.4]), extraKg: 0.75, zoneFactor: zf(1.45, 2.10, 1.85),
      transit: tr(1, 1, 1, 2, 3, 3), fuelPct: 5,
      pickup: { home: 0, point: -0.8, locker: -0.9 }, delivery: { home: 0, point: -0.7, locker: -0.8 },
      insurance: { included: 200, ratePct: 1.3, minFee: 2.5, maxCover: 6000 },
      features: { attempts: 2, saturday: true, slot: true, notify: true }, ecoFleet: true, transport: 'air', relAdj: 1 }),
    svc({ id: 'seur-10', carrier: 'seur', name: 'Express antes de las 10:00', type: 'Express', divisor: 4000,
      brackets: brk([11.9, 13.4, 15.2, 19.8, 27.1, 34.9]), extraKg: 1.1, zoneFactor: zf(1.50, 1, 1),
      transit: tr(1, 1, 1, 2, null, null), fuelPct: 5,
      pickup: { home: 0 }, delivery: { home: 0 },
      insurance: { included: 300, ratePct: 1.3, minFee: 2.5, maxCover: 6000 },
      features: { attempts: 3, saturday: true, slot: true, notify: true }, transport: 'air', relAdj: 2.5 }),

    svc({ id: 'mrw-24', carrier: 'mrw', name: 'Urgente 24 h', type: 'Urgente', divisor: 5000,
      brackets: brk([6.6, 7.7, 9.0, 12.0, 17.0, 22.6]), extraKg: 0.72, zoneFactor: zf(1.45, 2.15, 1.80),
      transit: tr(1, 1, 1, 2, 3, 3),
      pickup: { home: 0, office: -0.9 }, delivery: { home: 0, office: -0.7 },
      insurance: { included: 150, ratePct: 1.1, minFee: 2, maxCover: 5000 },
      features: { attempts: 3, saturday: true, slot: false, notify: true }, transport: 'air' }),
    svc({ id: 'mrw-eco', carrier: 'mrw', name: 'Económico 48 h', type: 'Económico', divisor: 5000,
      brackets: brk([5.1, 6.0, 7.1, 9.4, 13.4, 17.6]), extraKg: 0.55, zoneFactor: zf(1.40, 1.90, 1),
      transit: tr(2, 2, 2, 3, 5, null),
      pickup: { home: 1.2, office: 0 }, delivery: { home: 0, office: -0.6 },
      insurance: { included: 100, ratePct: 1.1, minFee: 2, maxCover: 3000 }, transport: 'mixed', acceptsFragile: false }),

    svc({ id: 'gls-bus', carrier: 'gls', name: 'Business 24–48 h', type: 'Estándar', divisor: 4000,
      brackets: brk([5.3, 6.2, 7.3, 9.7, 13.9, 18.4]), extraKg: 0.58, zoneFactor: zf(1.40, 1.95, 1.75),
      transit: tr(1, 2, 2, 3, 5, 4),
      pickup: { home: 1.0, point: 0 }, delivery: { home: 0, point: -0.5 },
      insurance: { included: 100, ratePct: 1.0, minFee: 1.8, maxCover: 4000 },
      features: { attempts: 2, saturday: false, slot: false, notify: true }, ecoFleet: true, transport: 'mixed' }),
    svc({ id: 'gls-exp', carrier: 'gls', name: 'Express 24 h', type: 'Urgente', divisor: 4000,
      brackets: brk([6.8, 7.8, 9.1, 12.1, 17.2, 22.8]), extraKg: 0.74, zoneFactor: zf(1.45, 1, 1),
      transit: tr(1, 1, 1, 2, null, null),
      pickup: { home: 0, point: -0.5 }, delivery: { home: 0, point: -0.5 },
      insurance: { included: 200, ratePct: 1.0, minFee: 1.8, maxCover: 5000 },
      features: { attempts: 2, saturday: false, slot: true, notify: true }, transport: 'air' }),

    svc({ id: 'dhl-par', carrier: 'dhl', name: 'Parcel 24–72 h', type: 'Económico', divisor: 5000,
      brackets: brk([4.5, 5.4, 6.3, 8.4, 12.1, 16.0]), extraKg: 0.5, zoneFactor: zf(1.45, 1, 1),
      transit: tr(1, 2, 2, 3, null, null), maxKg: 31.5, fuelPct: 3,
      pickup: { home: 2.0, point: 0, locker: -0.2 }, delivery: { home: 0, point: -0.6, locker: -0.8 },
      insurance: { included: 50, ratePct: 1.2, minFee: 1.5, maxCover: 2500 },
      features: { attempts: 2, saturday: true, slot: false, notify: true }, pointDelay: 1, ecoFleet: true }),
    svc({ id: 'dhl-exp', carrier: 'dhl', name: 'Express nacional 24 h', type: 'Express', divisor: 5000,
      brackets: brk([12.5, 14.2, 16.0, 20.9, 28.7, 37.2]), extraKg: 1.2, zoneFactor: zf(1.30, 1.55, 1.50),
      transit: tr(1, 1, 1, 1, 2, 2), maxKg: 70, maxSide: 120,
      pickup: { home: 0 }, delivery: { home: 0 },
      insurance: { included: 500, ratePct: 1.5, minFee: 3, maxCover: 10000 },
      features: { attempts: 3, saturday: true, slot: true, notify: true }, transport: 'air', relAdj: 2 }),

    svc({ id: 'ups-std', carrier: 'ups', name: 'Standard', type: 'Estándar', divisor: 5000,
      brackets: brk([6.1, 7.1, 8.3, 11.0, 15.8, 20.9]), extraKg: 0.66, zoneFactor: zf(1.50, 2.25, 1.90),
      transit: tr(1, 2, 2, 3, 4, 4), maxKg: 70, maxSide: 270, maxGirth: 400, fuelPct: 6,
      pickup: { home: 1.5, point: 0 }, delivery: { home: 0, point: -0.5 },
      insurance: { included: 100, ratePct: 1.3, minFee: 2.5, maxCover: 8000 },
      features: { attempts: 3, saturday: false, slot: false, notify: true } }),
    svc({ id: 'ups-sav', carrier: 'ups', name: 'Express Saver', type: 'Express', divisor: 5000,
      brackets: brk([10.9, 12.4, 14.1, 18.6, 25.9, 33.8]), extraKg: 1.05, zoneFactor: zf(1.40, 1.70, 1.60),
      transit: tr(1, 1, 1, 2, 2, 3), maxKg: 70, maxSide: 270, maxGirth: 400, fuelPct: 6,
      pickup: { home: 0, point: 0 }, delivery: { home: 0, point: -0.5 },
      insurance: { included: 300, ratePct: 1.3, minFee: 2.5, maxCover: 8000 },
      features: { attempts: 3, saturday: false, slot: true, notify: true }, transport: 'air', relAdj: 1.5 }),

    svc({ id: 'nac-19', carrier: 'nacex', name: 'Urgente antes de las 19:00', type: 'Urgente', divisor: 4000,
      brackets: brk([7.1, 8.2, 9.6, 12.7, 18.0, 23.9]), extraKg: 0.78, zoneFactor: zf(1.45, 2.10, 1.85),
      transit: tr(1, 1, 1, 2, 3, 3),
      pickup: { home: 0, point: -0.7 }, delivery: { home: 0, point: -0.6 },
      insurance: { included: 300, ratePct: 1.2, minFee: 2.2, maxCover: 6000 },
      features: { attempts: 3, saturday: true, slot: true, notify: true }, transport: 'air', relAdj: 1 }),
    svc({ id: 'nac-10', carrier: 'nacex', name: 'Express antes de las 10:00', type: 'Express', divisor: 4000,
      brackets: brk([12.2, 13.8, 15.6, 20.3, 27.8, 35.9]), extraKg: 1.15, zoneFactor: zf(1.50, 1, 1),
      transit: tr(1, 1, 1, 2, null, null),
      pickup: { home: 0 }, delivery: { home: 0 },
      insurance: { included: 300, ratePct: 1.2, minFee: 2.2, maxCover: 6000 },
      features: { attempts: 3, saturday: true, slot: true, notify: true }, transport: 'air', relAdj: 2 }),

    svc({ id: 'fdx-eco', carrier: 'fedex', name: 'Economy', type: 'Estándar', divisor: 5000,
      brackets: brk([7.4, 8.4, 9.7, 12.6, 17.6, 23.0]), extraKg: 0.8, zoneFactor: zf(1.50, 2.30, 1),
      transit: tr(2, 2, 2, 3, 5, null), maxKg: 68, maxSide: 274, maxGirth: 400,
      pickup: { home: 0 }, delivery: { home: 0 },
      insurance: { included: 100, ratePct: 1.4, minFee: 3, maxCover: 10000 },
      features: { attempts: 3, saturday: false, slot: false, notify: true }, transport: null }),
    svc({ id: 'fdx-pri', carrier: 'fedex', name: 'Priority', type: 'Express', divisor: 5000,
      brackets: brk([13.1, 14.9, 16.8, 21.9, 30.1, 39.0]), extraKg: 1.25, zoneFactor: zf(1.35, 1.60, 1),
      transit: tr(1, 1, 1, 1, 2, null), maxKg: 68, maxSide: 274, maxGirth: 400,
      pickup: { home: 0 }, delivery: { home: 0 },
      insurance: { included: 300, ratePct: 1.4, minFee: 3, maxCover: 10000 },
      features: { attempts: 3, saturday: true, slot: true, notify: true }, transport: null, relAdj: 2 })
  ];
  SS.SERVICE_DEFAULTS = DEFAULTS;
  SS.makeService = svc;
  SS.ALL_ZONES_FLAG = ALLZ;

  /* ---------- Sostenibilidad (factores ficticios) ----------
   * g CO2e por kg facturable y km de referencia de la zona, según modo de transporte troncal.
   * transport = null → sin datos de sostenibilidad para ese servicio.
   */
  SS.ECO = {
    factors: { road: 0.11, mixed: 0.08, air: 0.55 },
    airOnlyFor: ['baleares', 'canarias', 'ceutamelilla'], // los servicios 'air' solo vuelan en trayectos insulares/largos
    pickupG: { home: 120, point: 30, locker: 25, office: 30 },
    ecoFleetCut: 0.4
  };

  /* ---------- Fiabilidad territorial (simulada) ----------
   * Nivel nacional: base por transportista.
   * Nivel regional: generado de forma determinista a partir de deltas fijos.
   * Nivel provincial y de código postal (3 dígitos): registros explícitos.
   */
  // onTime %, retraso medio (días), incidencias %, fallidas %, calidad (1-5), observaciones
  SS.REL_NATIONAL = {
    correos: [90.5, 0.6, 3.1, 2.6, 3.8, 5200], cex: [92.0, 0.5, 2.7, 2.2, 3.9, 3100],
    seur: [93.1, 0.4, 2.4, 2.0, 4.0, 4400], mrw: [91.6, 0.5, 2.6, 2.1, 3.9, 3600],
    gls: [90.8, 0.6, 2.9, 2.5, 3.8, 3300], dhl: [91.9, 0.5, 2.6, 2.3, 3.9, 3800],
    ups: [93.4, 0.4, 2.2, 1.9, 4.1, 2600], nacex: [93.0, 0.4, 2.3, 1.8, 4.0, 2400],
    fedex: [92.2, 0.5, 2.5, 2.0, 3.9, 1500]
  };
  // delta de puntos porcentuales de entregas en plazo por región (null = sin datos regionales)
  SS.REL_REGION_DELTA = {
    //          NE    ESTE  CENTRO CYL   NORTE NOROE SUR   OESTE BAL   CAN   CEU   MEL
    correos: [ 0.5,  1.8,  1.0,  1.2,  0.6,  2.4, -0.4,  1.5, -0.8,  0.9,  1.6,  1.4],
    cex:     [ 0.8,  1.2,  1.5,  0.2, -0.3,  0.9, -0.9, -1.2, -1.5, -2.8, null, null],
    seur:    [ 1.2,  0.4,  1.6, -0.6,  0.8, -1.4,  1.1, -2.0, -0.9, -2.1, -3.0, null],
    mrw:     [ 1.6,  2.1,  0.6, -0.3,  0.4, -0.8,  0.2, -1.5, -0.4, -1.8, null, null],
    gls:     [ 0.6, -0.9,  1.1,  0.9,  1.8, -0.2, -1.6, -2.4, -1.0, -3.2, -2.6, -2.9],
    dhl:     [ 1.0,  0.3,  1.4, -1.1,  0.2, -1.7,  0.5, -2.6, -0.6, -1.0, null, null],
    ups:     [ 0.7,  0.1,  1.2, -0.5,  0.9, -1.9, -0.6, null, -1.3, -2.4, null, null],
    nacex:   [ 2.0, -0.6,  0.8,  0.3,  1.0, -0.4, -1.2, -1.9, -0.7, -2.2, null, null],
    fedex:   [ 0.4, -1.0,  1.3, null, -0.2, null, -0.9, null, -1.6, -3.0, null, null]
  };
  SS.REGION_ORDER = ['NE', 'ESTE', 'CENTRO', 'CYL', 'NORTE', 'NOROESTE', 'SUR', 'OESTE', 'BAL', 'CAN', 'CEU', 'MEL'];

  // registros provinciales explícitos: [onTime, retraso, incidencias, fallidas, calidad, n]
  SS.REL_PROVINCE = {
    '46': { correos: [94.1, 0.4, 2.2, 1.8, 4.1, 640], seur: [91.2, 0.6, 3.0, 2.6, 3.8, 520], mrw: [95.0, 0.3, 1.8, 1.5, 4.2, 480],
            gls: [88.4, 0.8, 3.6, 3.1, 3.6, 410], dhl: [92.6, 0.5, 2.5, 2.2, 3.9, 390], nacex: [90.3, 0.6, 3.1, 2.4, 3.8, 260],
            cex: [93.0, 0.5, 2.4, 2.0, 4.0, 330], ups: [92.9, 0.5, 2.4, 2.0, 4.0, 210] },
    '28': { correos: [90.9, 0.6, 3.0, 2.7, 3.8, 910], seur: [95.4, 0.3, 1.9, 1.6, 4.2, 860], mrw: [92.0, 0.5, 2.5, 2.1, 3.9, 700],
            gls: [92.7, 0.5, 2.5, 2.0, 4.0, 640], dhl: [94.0, 0.4, 2.1, 1.9, 4.1, 720], ups: [95.1, 0.3, 1.8, 1.6, 4.2, 560],
            nacex: [94.2, 0.4, 2.0, 1.6, 4.1, 470], fedex: [94.0, 0.4, 2.0, 1.7, 4.1, 380], cex: [93.6, 0.4, 2.2, 1.9, 4.0, 520] },
    '08': { correos: [89.2, 0.7, 3.4, 2.9, 3.7, 870], seur: [94.6, 0.4, 2.0, 1.7, 4.1, 800], mrw: [93.9, 0.4, 2.1, 1.8, 4.1, 650],
            gls: [91.0, 0.6, 2.8, 2.4, 3.9, 590], nacex: [96.0, 0.3, 1.6, 1.3, 4.3, 610], dhl: [93.1, 0.5, 2.3, 2.0, 4.0, 540],
            ups: [94.3, 0.4, 2.0, 1.7, 4.1, 430], fedex: [92.8, 0.5, 2.4, 2.0, 3.9, 260] },
    '41': { correos: [89.6, 0.7, 3.3, 2.9, 3.7, 420], seur: [95.0, 0.3, 1.9, 1.6, 4.2, 390], gls: [87.9, 0.9, 3.8, 3.3, 3.5, 250],
            mrw: [91.5, 0.5, 2.7, 2.2, 3.9, 280], dhl: [92.4, 0.5, 2.5, 2.1, 3.9, 230] },
    '07': { correos: [90.1, 0.8, 3.2, 2.8, 3.7, 310], seur: [90.8, 0.7, 3.1, 2.5, 3.7, 240], mrw: [92.4, 0.6, 2.5, 2.1, 3.9, 190],
            gls: [88.6, 0.9, 3.7, 3.0, 3.6, 150], dhl: [91.0, 0.7, 2.9, 2.4, 3.8, 120] },
    '35': { correos: [91.8, 0.9, 3.0, 2.6, 3.8, 260], seur: [88.9, 1.1, 3.8, 3.1, 3.6, 170], mrw: [89.5, 1.0, 3.5, 2.9, 3.6, 150],
            cex: [88.0, 1.2, 3.9, 3.2, 3.5, 140] },
    '38': { correos: [92.3, 0.8, 2.9, 2.5, 3.8, 240], seur: [89.6, 1.0, 3.6, 3.0, 3.6, 150], mrw: [90.1, 1.0, 3.4, 2.8, 3.7, 130] },
    '15': { correos: [94.0, 0.4, 2.3, 1.9, 4.1, 300], seur: [89.8, 0.8, 3.4, 2.9, 3.6, 180], gls: [91.5, 0.6, 2.7, 2.3, 3.9, 160] },
    '48': { seur: [93.5, 0.4, 2.2, 1.8, 4.0, 260], gls: [94.1, 0.4, 2.1, 1.7, 4.1, 230], correos: [91.4, 0.6, 2.9, 2.5, 3.8, 280] },
    '29': { correos: [89.9, 0.7, 3.2, 2.8, 3.7, 350], seur: [94.2, 0.4, 2.1, 1.8, 4.1, 320], mrw: [92.6, 0.5, 2.4, 2.0, 4.0, 240] },
    '50': { nacex: [95.1, 0.3, 1.8, 1.4, 4.2, 200], mrw: [94.0, 0.4, 2.1, 1.7, 4.1, 210], correos: [91.0, 0.6, 3.0, 2.6, 3.8, 260] }
  };
  // registros por prefijo de código postal (3 dígitos), áreas urbanas con muchas observaciones simuladas
  SS.REL_CP3 = {
    '460': { correos: [95.2, 0.3, 1.9, 1.5, 4.2, 380], mrw: [96.1, 0.3, 1.6, 1.2, 4.3, 300], gls: [89.7, 0.7, 3.3, 2.8, 3.7, 260], seur: [92.0, 0.5, 2.8, 2.4, 3.9, 310] },
    '280': { seur: [96.3, 0.3, 1.7, 1.4, 4.3, 540], ups: [95.8, 0.3, 1.6, 1.4, 4.3, 330], correos: [90.2, 0.7, 3.2, 2.9, 3.7, 520], dhl: [94.8, 0.4, 1.9, 1.7, 4.2, 410] },
    '080': { nacex: [96.8, 0.2, 1.4, 1.1, 4.4, 390], seur: [95.1, 0.3, 1.9, 1.6, 4.2, 450], correos: [88.4, 0.8, 3.6, 3.1, 3.6, 500] }
  };

  /* ---------- Perfiles y tarifas negociadas de demostración (ficticias) ---------- */
  SS.DEMO_NEGOTIATED = [
    { id: 'neg-1', name: 'Acuerdo volumen 2026 (ficticio)', carrier: 'gls', service: 'gls-bus', kind: 'discount', discountPct: 22,
      zones: ['provincial', 'regional', 'peninsular'], validFrom: '2026-01-01', validTo: '2026-12-31', pickupFee: 0, fuelPct: null, active: true },
    { id: 'neg-2', name: 'Tarifa plana península (ficticia)', carrier: 'seur', service: 'seur-24', kind: 'brackets',
      zones: ['provincial', 'regional', 'peninsular'], validFrom: '2026-03-01', validTo: '2027-02-28', pickupFee: null, fuelPct: 3, active: true,
      brackets: { provincial: brk([4.9, 5.6, 6.4, 8.6, 12.1, 16.0]), regional: brk([5.3, 6.0, 6.9, 9.2, 13.0, 17.1]), peninsular: brk([5.6, 6.4, 7.3, 9.8, 13.8, 18.2]) } },
    { id: 'neg-3', name: 'Convenio islas (ficticio)', carrier: 'correos', service: 'cor-urg', kind: 'discount', discountPct: 15,
      zones: ['baleares', 'canarias'], validFrom: '2026-01-01', validTo: '2026-12-31', pickupFee: 1.5, fuelPct: null, active: true },
    { id: 'neg-4', name: 'Promoción caducada (ficticia)', carrier: 'mrw', service: 'mrw-24', kind: 'discount', discountPct: 30,
      zones: ['provincial', 'regional', 'peninsular'], validFrom: '2025-01-01', validTo: '2025-12-31', pickupFee: null, fuelPct: null, active: true }
  ];

  SS.DEMO_PROFILES = [
    { id: 'p-part', type: 'particular', name: 'Laura Martí', label: 'Perfil particular (demo)', originCp: '46470', originCity: 'Catarroja' },
    { id: 'p-emp', type: 'empresa', name: 'Taller Llum S.L.', label: 'Perfil empresa (demo, ficticio)', originCp: '46980', originCity: 'Paterna' }
  ];

  // consultas que precargan el historial (se calculan con el motor real al iniciar)
  SS.DEMO_HISTORY = {
    'p-part': [
      { daysAgo: 26, dest: ['28013', 'Madrid'], kg: 1.2, dims: [30, 20, 10], goods: 'ropa', value: 60, preset: 'barato', pickup: 'any', delivery: 'any' },
      { daysAgo: 19, dest: ['07001', 'Palma'], kg: 3.5, dims: [40, 30, 25], goods: 'fragil', value: 120, fragile: true, extraIns: true, preset: 'seguro', pickup: 'any', delivery: 'home' },
      { daysAgo: 11, dest: ['08025', 'Barcelona'], kg: 0.4, dims: [25, 18, 3], goods: 'docs', value: 0, preset: 'urgente', pickup: 'home', delivery: 'home' },
      { daysAgo: 4, dest: ['35001', 'Las Palmas de Gran Canaria'], kg: 2.0, dims: [35, 25, 15], goods: 'ropa', value: 80, preset: 'equilibrado', pickup: 'any', delivery: 'any' }
    ],
    'p-emp': [
      { daysAgo: 29, dest: ['28045', 'Madrid'], kg: 6, dims: [50, 40, 30], goods: 'electronica', value: 450, extraIns: true, preset: 'equilibrado', pickup: 'home', delivery: 'home', n: 2 },
      { daysAgo: 24, dest: ['41001', 'Sevilla'], kg: 4, dims: [40, 30, 30], goods: 'otros', value: 200, preset: 'barato', pickup: 'home', delivery: 'any' },
      { daysAgo: 20, dest: ['03001', 'Alicante'], kg: 12, dims: [60, 40, 40], goods: 'otros', value: 300, preset: 'barato', pickup: 'home', delivery: 'home' },
      { daysAgo: 15, dest: ['48001', 'Bilbao'], kg: 2.5, dims: [30, 30, 20], goods: 'electronica', value: 900, extraIns: true, preset: 'seguro', pickup: 'home', delivery: 'home' },
      { daysAgo: 12, dest: ['08025', 'Barcelona'], kg: 8, dims: [60, 40, 30], goods: 'otros', value: 250, preset: 'urgente', pickup: 'home', delivery: 'home', n: 3 },
      { daysAgo: 8, dest: ['38001', 'Santa Cruz de Tenerife'], kg: 3, dims: [40, 30, 20], goods: 'ropa', value: 150, preset: 'equilibrado', pickup: 'home', delivery: 'any' },
      { daysAgo: 5, dest: ['46001', 'Valencia'], kg: 15, dims: [60, 50, 40], goods: 'otros', value: 350, preset: 'barato', pickup: 'home', delivery: 'home' },
      { daysAgo: 2, dest: ['28013', 'Madrid'], kg: 1.5, dims: [30, 25, 10], goods: 'ropa', value: 70, preset: 'eco', pickup: 'home', delivery: 'any' }
    ]
  };
})(typeof window !== 'undefined' ? window : globalThis);
