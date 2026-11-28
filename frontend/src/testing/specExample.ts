// The example documents of SPEC.md "Field contract" and "API contract", copied as written.
// Unit tests read these; they never call the API.

export function specScenario(): unknown {
  return {
    scenario: { id: 'klodzko-valley-2024-09', title: 'Flood, Klodzko valley, September 2024' },
    target: { id: 'hospital-klodzko', name: 'District hospital, Klodzko', lon: 16.66, lat: 50.43 },
    sources: [
      {
        id: 'ems-aoi19-gra-monit01',
        provider: 'Copernicus Emergency Management Service',
        activation: 'EMSR756',
        area: 'AOI19 Stronie Slaskie',
        product: 'Grading, monitoring 1',
        sensor: 'GeoEye-1',
        acquired: '2024-09-25T09:59:00',
        attribution:
          'Copernicus Emergency Management Service (© 2024 European Union), [EMSR756] Stronie Slaskie: Grading',
      },
      {
        id: 'ems-aoi18-gra',
        provider: 'Copernicus Emergency Management Service',
        activation: 'EMSR756',
        area: 'AOI18 Ladek Zdroj',
        product: 'Grading',
        sensor: 'GeoEye-1',
        acquired: '2024-09-25T09:59:00',
        attribution:
          'Copernicus Emergency Management Service (© 2024 European Union), [EMSR756] Ladek Zdroj: Grading',
      },
    ],
    summary: { residents_longer_drive: 2140, extra_minutes_mean: 14, residents_no_road_access: 310 },
    places: [
      {
        id: 'p-017',
        name: 'Stara Morawa',
        residents: 180,
        lon: 16.87,
        lat: 50.26,
        minutes_before: 41,
        minutes_after: 58,
        access: 'longer',
      },
      {
        id: 'p-021',
        name: 'Kletno',
        residents: 60,
        lon: 16.85,
        lat: 50.25,
        minutes_before: 46,
        minutes_after: null,
        access: 'none',
      },
    ],
    sections: [
      {
        id: 's-01',
        rank: 1,
        name: 'Stronie Slaskie, road to Stara Morawa',
        grade: 'Destroyed',
        length_m: 140,
        source_id: 'ems-aoi19-gra-monit01',
        place_ids: ['p-017', 'p-021'],
        if_rebuilt: {
          residents_shorter_drive: 620,
          minutes_saved_mean: 14,
          residents_access_restored: 60,
        },
        geometry: {
          type: 'LineString',
          coordinates: [
            [16.874, 50.272],
            [16.873, 50.271],
          ],
        },
      },
    ],
    warnings: [
      {
        id: 'w-01',
        grade: 'Damaged',
        source_id: 'ems-aoi18-gra',
        geometry: {
          type: 'LineString',
          coordinates: [
            [16.879, 50.343],
            [16.878, 50.344],
          ],
        },
      },
    ],
    unobserved: [
      {
        id: 'u-01',
        name: 'Ladek-Zdroj to Klodzko',
        label: 'no observation',
        geometry: {
          type: 'LineString',
          coordinates: [
            [16.86, 50.35],
            [16.66, 50.43],
          ],
        },
      },
    ],
  }
}

export function specBasemap(): unknown {
  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: { road_class: 'secondary', name: '392' },
        geometry: {
          type: 'LineString',
          coordinates: [
            [16.874, 50.343],
            [16.861, 50.351],
          ],
        },
      },
    ],
  }
}
