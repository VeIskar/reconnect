/*
 * Planner arithmetic. Pure functions, no DOM, no I/O: the same file runs in the browser as a
 * classic script (globalThis.PlannerModel) and in Node tests (module.exports).
 *
 * Every number this file produces is a demo calculation on assumptions the user sets. It is
 * not a forecast: the scale of the event is a share of the estimated residents of the places
 * the user picks, never a function of rainfall, wind or water depth.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PlannerModel = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /** Slider bounds. Units are part of the key so a caller cannot mix them up. */
  const LIMITS = Object.freeze({
    affectedPct: { min: 0, max: 100, step: 1 },
    shelterPct: { min: 0, max: 100, step: 1 },
    days: { min: 1, max: 30, step: 1 },
    waterLitresPerPersonDay: { min: 1, max: 30, step: 1 },
    supportPct: { min: 0, max: 50, step: 1 },
    waterStockLitres: { min: 0, max: 1000000, step: 5000 },
    waterDeliveryLitresPerDay: { min: 0, max: 200000, step: 1000 },
    supportCapacity: { min: 0, max: 2000, step: 10 },
    placesPublicBuildings: { min: 0, max: 2000, step: 10 },
    placesTouristAccommodation: { min: 0, max: 2000, step: 10 },
    placesNeighbourTowns: { min: 0, max: 3000, step: 10 },
  });

  const SCOPES = Object.freeze(['cut-off', 'longer-or-cut-off', 'all', 'custom']);

  const PRESETS = Object.freeze({
    'cut-off-villages': Object.freeze({
      label: 'Two cut-off villages',
      scope: 'cut-off',
      affectedPct: 100,
      shelterPct: 30,
      days: 7,
      waterLitresPerPersonDay: 15,
      supportPct: 15,
      waterStockLitres: 25000,
      waterDeliveryLitresPerDay: 3000,
      supportCapacity: 40,
      placesPublicBuildings: 0,
      placesTouristAccommodation: 80,
      placesNeighbourTowns: 60,
    }),
    'valley-wide': Object.freeze({
      label: 'Valley-wide flood',
      scope: 'all',
      affectedPct: 30,
      shelterPct: 15,
      days: 7,
      waterLitresPerPersonDay: 15,
      supportPct: 10,
      waterStockLitres: 100000,
      waterDeliveryLitresPerDay: 30000,
      supportCapacity: 120,
      placesPublicBuildings: 200,
      placesTouristAccommodation: 300,
      placesNeighbourTowns: 0,
    }),
  });

  const DEFAULT_PRESET = 'cut-off-villages';

  function clampNumber(value, limit) {
    const n = typeof value === 'number' ? value : Number(value);
    if (!Number.isFinite(n)) return limit.min;
    return Math.min(limit.max, Math.max(limit.min, Math.round(n)));
  }

  /** Bring any input into range: unknown keys dropped, NaN and Infinity to the minimum. */
  function sanitize(state) {
    const out = {};
    for (const key of Object.keys(LIMITS)) out[key] = clampNumber(state[key], LIMITS[key]);
    out.scope = SCOPES.includes(state.scope) ? state.scope : 'cut-off';
    out.customPlaceIds = Array.isArray(state.customPlaceIds)
      ? Array.from(new Set(state.customPlaceIds.filter((id) => typeof id === 'string')))
      : [];
    return out;
  }

  function presetState(name) {
    const preset = PRESETS[name];
    if (!preset) throw new Error('Unknown preset: ' + name);
    return sanitize({ ...preset, customPlaceIds: [] });
  }

  function defaultState() {
    return presetState(DEFAULT_PRESET);
  }

  /** Place ids in scope. Cut-off and longer drive come from the Recovery model in the snapshot. */
  function scopePlaceIds(places, scope, customPlaceIds) {
    switch (scope) {
      case 'cut-off':
        return places.filter((p) => p.access === 'none').map((p) => p.id);
      case 'longer-or-cut-off':
        return places.filter((p) => p.access === 'none' || p.access === 'longer').map((p) => p.id);
      case 'all':
        return places.map((p) => p.id);
      case 'custom': {
        const known = new Set(places.map((p) => p.id));
        return (customPlaceIds || []).filter((id) => known.has(id));
      }
      default:
        return [];
    }
  }

  /**
   * One need against one resource. coveragePct is floored, so a balance with any gap never
   * reads 100 %. With no need there is no coverage to show: null, and the status says so.
   */
  function balance(need, available) {
    const gap = Math.max(0, need - available);
    let status;
    if (need === 0) status = 'no-demand';
    else if (gap === 0) status = 'covered';
    else if (available === 0) status = 'uncovered';
    else status = 'partial';
    return {
      need,
      available,
      gap,
      surplus: Math.max(0, available - need),
      coveragePct: need > 0 ? Math.min(100, Math.floor((available / need) * 100)) : null,
      status,
    };
  }

  /**
   * Days the water lasts within the horizon: stock drawn down by daily need minus daily
   * deliveries. One decimal, floored. null when nobody needs water.
   */
  function waterDaysCovered(dailyNeed, stock, deliveryPerDay, days) {
    if (dailyNeed === 0) return null;
    if (deliveryPerDay >= dailyNeed) return days;
    const lasts = stock / (dailyNeed - deliveryPerDay);
    return Math.min(days, Math.floor(lasts * 10) / 10);
  }

  function compute(rawState, places) {
    const s = sanitize(rawState);
    const ids = scopePlaceIds(places, s.scope, s.customPlaceIds);
    const inScope = places.filter((p) => ids.includes(p.id));
    const residentsInScope = inScope.reduce((sum, p) => sum + p.residents, 0);
    const cutOff = inScope.filter((p) => p.access === 'none');

    const affected = Math.round((residentsInScope * s.affectedPct) / 100);

    const shelterNeed = Math.ceil((affected * s.shelterPct) / 100);
    const shelterAvailable =
      s.placesPublicBuildings + s.placesTouristAccommodation + s.placesNeighbourTowns;

    const waterDaily = affected * s.waterLitresPerPersonDay;
    const waterNeed = waterDaily * s.days;
    const waterAvailable = s.waterStockLitres + s.waterDeliveryLitresPerDay * s.days;

    const supportNeed = Math.ceil((affected * s.supportPct) / 100);

    const shelter = balance(shelterNeed, shelterAvailable);
    const water = {
      ...balance(waterNeed, waterAvailable),
      dailyNeed: waterDaily,
      daysCovered: waterDaysCovered(
        waterDaily,
        s.waterStockLitres,
        s.waterDeliveryLitresPerDay,
        s.days,
      ),
      days: s.days,
    };
    const support = balance(supportNeed, s.supportCapacity);

    const gaps = [shelter, water, support].filter((b) => b.gap > 0).length;

    return {
      state: s,
      placeIds: ids,
      placesInScope: inScope.length,
      residentsInScope,
      cutOffPlaces: cutOff.length,
      cutOffResidents: cutOff.reduce((sum, p) => sum + p.residents, 0),
      affected,
      shelter,
      water,
      support,
      gaps,
    };
  }

  /** Change of each headline number between two results, for the "since last step" line. */
  function delta(before, after) {
    if (!before) return null;
    const pick = (r) => ({
      affected: r.affected,
      shelterGap: r.shelter.gap,
      shelterNeed: r.shelter.need,
      waterGap: r.water.gap,
      waterNeed: r.water.need,
      supportGap: r.support.gap,
      supportNeed: r.support.need,
    });
    const a = pick(before);
    const b = pick(after);
    const out = {};
    for (const k of Object.keys(a)) out[k] = b[k] - a[k];
    return out;
  }

  return {
    LIMITS,
    SCOPES,
    PRESETS,
    DEFAULT_PRESET,
    sanitize,
    presetState,
    defaultState,
    scopePlaceIds,
    balance,
    waterDaysCovered,
    compute,
    delta,
  };
});
