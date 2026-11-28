/*
 * Screen of the civil support planner. Reads the snapshot (real data), the model (demo
 * arithmetic) and the guidance rules, and keeps the screen in step with one state object.
 * No network: there is no fetch here, and the page's CSP forbids one.
 */
(function () {
  'use strict';

  const M = globalThis.PlannerModel;
  const G = globalThis.PlannerGuidance;
  const S = globalThis.PLANNER_SNAPSHOT;

  if (!M || !G || !S) {
    const board = document.getElementById('board');
    if (board) {
      board.textContent = '';
      const p = document.createElement('p');
      p.className = 'failure';
      p.textContent = 'The planner files are incomplete: data/snapshot.js or src/*.js did not load.';
      board.append(p);
    }
    return;
  }

  const nf = new Intl.NumberFormat('en-GB');
  const n = (v) => nf.format(v);
  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const byId = (id) => document.getElementById(id);
  const plural = (count, one, many) => (count === 1 ? one : many);

  const places = S.places;
  const totalResidents = places.reduce((s, p) => s + p.residents, 0);
  const maxResidents = Math.max(...places.map((p) => p.residents));
  const osmItem = (id) => S.osm_counts.groups.flatMap((g) => g.items).find((i) => i.id === id);

  const chip = (kind, text) => {
    const cls = kind === 'assumed' ? 'prov--assumed' : kind === 'calc' ? 'prov--calc' : 'prov--real';
    return `<span class="prov ${cls}" data-kind="${kind}">${esc(text)}</span>`;
  };

  // --- Sliders ----------------------------------------------------------------------------

  const fmt = {
    pct: (v) => `${v}%`,
    days: (v) => `${v} ${plural(v, 'day', 'days')}`,
    litres: (v) => `${n(v)} L`,
    litresPerDay: (v) => `${n(v)} L/day`,
    people: (v) => `${n(v)} ${plural(v, 'person', 'people')}`,
    places: (v) => `${n(v)} ${plural(v, 'place', 'places')}`,
  };

  const SLIDERS = [
    { key: 'affectedPct', group: 'scale', label: 'Residents affected', format: fmt.pct,
      hint: 'Of the estimated residents in scope. Not a casualty count.' },
    { key: 'shelterPct', group: 'scale', label: 'Need a place to stay', format: fmt.pct,
      hint: 'Of the affected: cannot stay at home or with family.' },
    { key: 'days', group: 'scale', label: 'Planning horizon', format: fmt.days,
      hint: 'How long the plan has to last.' },
    { key: 'waterLitresPerPersonDay', group: 'needs', label: 'Water per person', format: fmt.litresPerDay,
      hint: 'Delivered water, for every affected resident.',
      ref: { value: 15, label: 'Reference: Sphere target of at least 15 L per person per day (drinking, cooking, personal hygiene). Not a Polish norm.' } },
    { key: 'supportPct', group: 'needs', label: 'Need extra support', format: fmt.pct,
      hint: 'Of the affected: older age, reduced mobility, regular medicines.' },
    { key: 'waterStockLitres', group: 'resources', label: 'Water in stock', format: fmt.litres,
      hint: 'Bottled or tanked water ready on day one.' },
    { key: 'waterDeliveryLitresPerDay', group: 'resources', label: 'Water delivered per day', format: fmt.litresPerDay,
      hint: 'Deliveries that can reach the places in scope.' },
    { key: 'supportCapacity', group: 'resources', label: 'Support teams can help', format: fmt.people,
      hint: 'Care, medicines or transport, counted in people.' },
    { key: 'placesPublicBuildings', group: 'shelter', label: 'Schools and public buildings', format: fmt.places,
      hint: 'Confirmed by the municipality as ready to open.' },
    { key: 'placesTouristAccommodation', group: 'shelter', label: 'Hotels and guest houses', format: fmt.places,
      hint: 'Places (beds) the owners have confirmed.' },
    { key: 'placesNeighbourTowns', group: 'shelter', label: 'Offered by neighbouring towns', format: fmt.places,
      hint: 'Outside the valley; needs transport.' },
  ];

  function buildSlider(cfg) {
    const lim = M.LIMITS[cfg.key];
    const wrap = document.createElement('div');
    wrap.className = 'slider';
    wrap.dataset.key = cfg.key;
    wrap.innerHTML = `
      <div class="slider__head">
        <label for="s-${cfg.key}">${esc(cfg.label)}</label>
        <output id="o-${cfg.key}" for="s-${cfg.key}"></output>
      </div>
      <div class="slider__track">
        <input type="range" id="s-${cfg.key}" name="${cfg.key}" min="${lim.min}" max="${lim.max}"
          step="${lim.step}" aria-describedby="h-${cfg.key}" />
        ${cfg.ref ? '<span class="slider__ref" aria-hidden="true"></span>' : ''}
      </div>
      <p class="slider__hint" id="h-${cfg.key}">${esc(cfg.hint)}</p>
      ${cfg.ref ? `<p class="slider__ref-label">${esc(cfg.ref.label)}</p>` : ''}`;
    if (cfg.ref) {
      const p = (cfg.ref.value - lim.min) / (lim.max - lim.min);
      wrap.querySelector('.slider__ref').style.setProperty('left', `calc(0.6875rem + (100% - 1.375rem) * ${p})`);
    }
    const input = wrap.querySelector('input');
    input.addEventListener('input', () => update({ [cfg.key]: Number(input.value) }, false));
    input.addEventListener('change', () => update({ [cfg.key]: Number(input.value) }, true));
    byId(`sliders-${cfg.group}`).append(wrap);
  }

  // --- Radios -----------------------------------------------------------------------------

  function radio(name, value, label, small, onPick) {
    const l = document.createElement('label');
    l.className = 'seg';
    l.innerHTML = `<input type="radio" name="${name}" value="${esc(value)}" /><span>${esc(label)}${small ? ` <small>${esc(small)}</small>` : ''}</span>`;
    l.querySelector('input').addEventListener('change', (e) => {
      if (e.target.checked) onPick(value);
    });
    return l;
  }

  const scopeCount = (scope) => {
    const ids = M.scopePlaceIds(places, scope, []);
    const residents = places.filter((p) => ids.includes(p.id)).reduce((s, p) => s + p.residents, 0);
    return `${ids.length} ${plural(ids.length, 'place', 'places')} · ${n(residents)}`;
  };

  const SCOPE_OPTIONS = [
    { id: 'cut-off', label: 'Cut off', small: scopeCount('cut-off') },
    { id: 'longer-or-cut-off', label: 'Cut off or slower', small: scopeCount('longer-or-cut-off') },
    { id: 'all', label: 'Whole valley', small: scopeCount('all') },
    { id: 'custom', label: 'Your pick', small: 'from the list' },
  ];

  const CONDITION_LABELS = {
    power: { on: 'On', out: 'Out' },
    mobile: { working: 'Working', patchy: 'Patchy', down: 'Down' },
    internet: { working: 'Working', down: 'Down' },
  };

  // --- State ------------------------------------------------------------------------------

  let state = M.defaultState();
  let conditions = { ...G.DEFAULT_CONDITIONS };
  let activePreset = M.DEFAULT_PRESET;
  let committed = M.compute(state, places);
  let result = committed;
  let lastDelta = null;

  function update(patch, commit) {
    state = M.sanitize({ ...state, ...patch });
    activePreset = null;
    const next = M.compute(state, places);
    lastDelta = M.delta(committed, next);
    result = next;
    if (commit) committed = next;
    render();
  }

  function replaceState(next, preset) {
    state = next;
    activePreset = preset;
    result = M.compute(state, places);
    lastDelta = M.delta(committed, result);
    committed = result;
    render();
  }

  function togglePlace(id) {
    const ids = state.scope === 'custom' ? state.customPlaceIds : result.placeIds;
    const next = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
    update({ scope: 'custom', customPlaceIds: next }, true);
  }

  // --- Render -----------------------------------------------------------------------------

  const flash = (el) => {
    el.classList.remove('is-changed');
    void el.offsetWidth;
    el.classList.add('is-changed');
  };

  function setText(el, text) {
    if (el.textContent !== text) {
      el.textContent = text;
      flash(el);
    }
  }

  function renderControls() {
    for (const cfg of SLIDERS) {
      const input = byId(`s-${cfg.key}`);
      const v = state[cfg.key];
      if (Number(input.value) !== v) input.value = String(v);
      const lim = M.LIMITS[cfg.key];
      input.style.setProperty('--fill', `${((v - lim.min) / (lim.max - lim.min)) * 100}%`);
      const text = cfg.format(v);
      input.setAttribute('aria-valuetext', text);
      byId(`o-${cfg.key}`).textContent = text;
    }
    for (const input of document.querySelectorAll('input[name="scope"]')) {
      input.checked = input.value === state.scope;
    }
    for (const [key, value] of Object.entries(conditions)) {
      for (const input of document.querySelectorAll(`input[name="cond-${key}"]`)) {
        input.checked = input.value === value;
      }
    }
    for (const b of document.querySelectorAll('[data-preset]')) {
      b.setAttribute('aria-pressed', String(b.dataset.preset === activePreset));
    }
    byId('scope-note').innerHTML =
      `${n(result.residentsInScope)} estimated residents in ${result.placesInScope} ${plural(result.placesInScope, 'place', 'places')} ${chip('estimate', 'Estimate')}`;
  }

  function renderHeadline() {
    const r = result;
    let text;
    if (r.affected === 0) {
      text = 'Under these assumptions nobody in scope is affected, so there is nothing to balance.';
    } else {
      const gaps =
        r.gaps === 0
          ? 'Every need is covered.'
          : `<strong>${r.gaps} of 3</strong> needs ${plural(r.gaps, 'has', 'have')} a gap.`;
      text = `<strong>${n(r.affected)}</strong> of ${n(r.residentsInScope)} estimated residents in scope affected under these assumptions. ${gaps}`;
    }
    byId('headline').innerHTML = text;
  }

  const STATUS_WORD = { covered: 'Covered', partial: 'Gap', uncovered: 'Gap', 'no-demand': 'No demand' };

  const BALANCES = [
    {
      key: 'shelter', title: 'Places to stay',
      gapCaption: () => 'people without a confirmed place',
      stats: (b) => `<span>Need <b>${n(b.need)}</b></span><span>Confirmed <b>${n(b.available)}</b> ${chip('assumed', 'Assumed')}</span>`,
      deltaKeys: ['shelterGap', 'shelterNeed'], fmt: n,
    },
    {
      key: 'water', title: 'Water',
      gapCaption: (r) => `litres short over ${fmt.days(r.water.days)}`,
      stats: (b) => `<span>Need <b>${n(b.need)} L</b></span><span>Available <b>${n(b.available)} L</b> ${chip('assumed', 'Assumed')}</span>`,
      deltaKeys: ['waterGap', 'waterNeed'], fmt: (v) => `${n(v)} L`,
      big: (v) => (v >= 1000000 ? `${(Math.floor(v / 10000) / 100).toFixed(2)} million L` : `${n(v)} L`),
    },
    {
      key: 'support', title: 'Extra support',
      gapCaption: () => 'residents without assigned support',
      stats: (b) => `<span>Need <b>${n(b.need)}</b></span><span>Team capacity <b>${n(b.available)}</b> ${chip('assumed', 'Assumed')}</span>`,
      deltaKeys: ['supportGap', 'supportNeed'], fmt: n,
    },
  ];

  function buildBalances() {
    const host = byId('balances');
    for (const cfg of BALANCES) {
      const a = document.createElement('article');
      a.className = 'balance';
      a.dataset.key = cfg.key;
      a.setAttribute('aria-labelledby', `b-${cfg.key}-title`);
      a.innerHTML = `
        <h3 class="balance__title"><span id="b-${cfg.key}-title">${cfg.title}</span>
          <span class="status"><span class="status__mark" aria-hidden="true"></span><span class="status__word"></span></span></h3>
        <p class="balance__figure"><span class="balance__big"></span><span class="balance__caption"></span></p>
        <div class="bar" aria-hidden="true"><span class="bar__covered"></span><span class="bar__gap"></span><span class="bar__surplus"></span></div>
        <p class="balance__stats"></p>
        ${cfg.key === 'water' ? '<div class="days" aria-hidden="true"></div><p class="days-caption"></p>' : ''}
        <p class="delta"></p>`;
      host.append(a);
    }
  }

  function renderBalances() {
    for (const cfg of BALANCES) {
      const b = result[cfg.key];
      const card = document.querySelector(`.balance[data-key="${cfg.key}"]`);
      card.dataset.status = b.status;
      const status = card.querySelector('.status');
      status.dataset.status = b.status;
      status.querySelector('.status__word').textContent = STATUS_WORD[b.status];
      setText(card.querySelector('.balance__big'), (cfg.big || cfg.fmt)(b.gap));
      card.querySelector('.balance__caption').textContent =
        b.status === 'no-demand' ? 'no demand under these assumptions' : cfg.gapCaption(result);

      const scale = Math.max(b.need, b.available, 1);
      const covered = Math.min(b.need, b.available);
      card.querySelector('.bar__covered').style.flexBasis = `${(covered / scale) * 100}%`;
      card.querySelector('.bar__gap').style.flexBasis = `${(b.gap / scale) * 100}%`;
      card.querySelector('.bar__surplus').style.flexBasis = `${(b.surplus / scale) * 100}%`;

      const coverage = b.coveragePct === null ? '' : `<span>Coverage <b>${b.coveragePct}%</b></span>`;
      card.querySelector('.balance__stats').innerHTML = cfg.stats(b) + coverage;

      if (cfg.key === 'water') renderWaterDays(card, result.water);

      const d = lastDelta;
      const deltaEl = card.querySelector('.delta');
      if (!d || cfg.deltaKeys.every((k) => d[k] === 0)) {
        deltaEl.textContent = '';
      } else {
        const part = (label, v) =>
          v === 0 ? '' : `${label} <b data-dir="${v > 0 ? 'up' : 'down'}">${v > 0 ? '+' : '-'}${cfg.fmt(Math.abs(v))}</b>`;
        const gapPart = part('gap', d[cfg.deltaKeys[0]]);
        deltaEl.innerHTML = 'Last step: ' + (gapPart || part('need', d[cfg.deltaKeys[1]]));
      }
    }
  }

  function renderWaterDays(card, w) {
    const strip = card.querySelector('.days');
    strip.textContent = '';
    for (let day = 0; day < w.days; day += 1) {
      const s = document.createElement('span');
      if (w.daysCovered !== null) {
        const fill = Math.max(0, Math.min(1, w.daysCovered - day));
        if (fill > 0) {
          s.dataset.fill = '';
          s.style.setProperty('--day-fill', `${fill * 100}%`);
        }
      }
      strip.append(s);
    }
    const caption = card.querySelector('.days-caption');
    if (w.daysCovered === null) caption.textContent = 'No water demand in scope.';
    else if (w.daysCovered >= w.days) caption.textContent = `Lasts the whole ${fmt.days(w.days)}.`;
    else caption.textContent = `Runs out after ${w.daysCovered} of ${fmt.days(w.days)}.`;
  }

  function renderShelter() {
    const s = result.shelter;
    byId('confirmed-total').innerHTML =
      `<b>${n(s.available)}</b> confirmed ${plural(s.available, 'place', 'places')} for <b>${n(s.need)}</b> ${plural(s.need, 'person', 'people')} who need one.`;
    const horizon = byId('horizon-caveat');
    if (state.days > 14) {
      horizon.hidden = false;
      horizon.textContent =
        'Beyond two weeks, a temporary place turns into a question of relocation: land, hazards, services and planning. That is a concept here, not modelled.';
    } else {
      horizon.hidden = true;
    }
  }

  const STATUS_ICON = {
    usable: '<svg viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="6.5" fill="currentColor"/><path class="icon__check" d="M3.8 7.2l2.1 2.1 4.3-4.6" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    limited: '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M7 1l6.3 11.5H.7z" fill="currentColor"/><path class="icon__mark" d="M7 5v3.6" stroke-width="1.7" stroke-linecap="round"/><circle class="icon__dot" cx="7" cy="10.6" r="0.95"/></svg>',
    'not-usable': '<svg viewBox="0 0 14 14" aria-hidden="true"><rect x="0.75" y="0.75" width="12.5" height="12.5" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M4.3 4.3l5.4 5.4M9.7 4.3l-5.4 5.4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
  };
  const CHANNEL_WORD = { usable: 'Usable', limited: 'Limited', 'not-usable': 'Not usable' };
  const KIND_WORD = { digital: 'Digital', broadcast: 'Broadcast', physical: 'In person' };

  function renderGuidance() {
    const r = result;
    const road = byId('road-note');
    if (r.placesInScope === 0) {
      road.innerHTML = `No place in scope. ${chip('model', 'Model')}`;
    } else if (r.cutOffPlaces > 0) {
      road.innerHTML = `Road access: <strong>${r.cutOffPlaces} of ${r.placesInScope}</strong> ${plural(r.placesInScope, 'place', 'places')} in scope (${n(r.cutOffResidents)} estimated residents) have no road access in the Recovery model. ${chip('model', 'Model')}`;
    } else {
      road.innerHTML = `Road access: no place in scope is cut off in the Recovery model. ${chip('model', 'Model')}`;
    }

    const ranked = G.rankChannels(conditions, {
      placesInScope: r.placesInScope,
      cutOffPlaces: r.cutOffPlaces,
      supportNeed: r.support.need,
      hasSite: r.shelter.available > 0 || state.waterDeliveryLitresPerDay > 0,
    });
    byId('channels').innerHTML = ranked
      .map(
        (c) => `<li class="channel" data-status="${c.status}" data-id="${c.id}">
          <span class="channel__status">${STATUS_ICON[c.status]}${CHANNEL_WORD[c.status]}</span>
          <span class="channel__name">${esc(c.name)}</span>
          <span class="channel__kind">${KIND_WORD[c.kind]}</span>
          <span class="channel__why">${esc(c.reasons.join(' '))} <span class="visually-hidden">${esc(c.example)}</span></span>
        </li>`,
      )
      .join('');

    byId('topics').innerHTML = G.topicsForPhase(conditions.phase)
      .map((t) => {
        const src = t.sourceDetail;
        const body = src
          ? `<p class="topic__source">${esc(src.publisher)}${src.date ? `, ${esc(src.date)}` : ''}: <a href="${esc(src.url)}" target="_blank" rel="noopener noreferrer">${esc(src.title)}</a> (${esc(src.language)})</p>
             <p class="topic__covers">The page covers: ${esc(src.covers)}</p>`
          : `<p class="topic__covers">${esc(t.blocked)}</p>`;
        const word = t.status === 'blocked' ? 'Blocked: no source' : 'Needs approval';
        return `<li class="topic" data-status="${t.status}" data-in-phase="${t.inPhase}" data-id="${t.id}">
          <p class="topic__title"><span>${esc(t.title)}</span><span class="topic__state">${word}</span></p>${body}</li>`;
      })
      .join('');
  }

  function renderProfile() {
    const inScope = new Set(result.placeIds);
    for (const input of document.querySelectorAll('#places input[type="checkbox"]')) {
      input.checked = inScope.has(input.value);
    }
    for (const g of document.querySelectorAll('#mini-map [data-place]')) {
      g.querySelector('.scope-ring').setAttribute('visibility', inScope.has(g.dataset.place) ? 'visible' : 'hidden');
    }
  }

  function render() {
    renderControls();
    renderHeadline();
    renderBalances();
    renderShelter();
    renderGuidance();
    renderProfile();
  }

  // --- Static parts, built once from the snapshot ------------------------------------------

  function buildShelterStatic() {
    const host = S.osm_counts.groups.find((g) => g.id === 'could-host');
    byId('potential-types').innerHTML = host.items
      .map((i) => `<li><span>${esc(i.label)}</span><span class="count">${i.count}</span></li>`)
      .join('');
    const shelter = osmItem('shelter');
    byId('osm-shelter-caveat').innerHTML =
      `Tagged "shelter" in OpenStreetMap: <strong>${shelter.count}</strong>, mostly picnic and hiking shelters; none is an emergency shelter. Not places to stay, so not counted. Counts: OSM state of ${S.osm_counts.state}, two municipalities.`;
    const [destroyed, damaged, possibly] = S.ems_counts.buildings;
    byId('buildings-caveat').innerHTML =
      `${chip('observed', 'Observed')} Copernicus graded <strong>${destroyed.count}</strong> buildings destroyed and <strong>${damaged.count}</strong> damaged in ${esc(destroyed.area)}, <strong>${possibly.count}</strong> possibly damaged in ${esc(possibly.area)}. They are points without residents or capacity, so they do not set how many people need a place; that share is yours to set.`;
  }

  function buildGuidanceStatic() {
    for (const [key, values] of Object.entries(G.CONDITIONS)) {
      const host = document.querySelector(`.segmented[data-condition="${key}"]`);
      for (const v of values) {
        host.append(radio(`cond-${key}`, v, CONDITION_LABELS[key][v], '', (picked) => {
          conditions = { ...conditions, [key]: picked };
          lastDelta = null;
          render();
        }));
      }
    }
    const phaseHost = document.querySelector('.segmented[data-condition="phase"]');
    for (const p of G.PHASES) {
      phaseHost.append(radio('cond-phase', p.id, p.label, '', (picked) => {
        conditions = { ...conditions, phase: picked };
        lastDelta = null;
        render();
      }));
    }
    byId('topics-caveat').textContent =
      `Sources opened and read on ${G.SOURCES_CHECKED}. This screen lists topics only: the words residents read come from the official page, through the authority that approves them.`;
  }

  function buildProfileStatic() {
    byId('profile-area').textContent = `${S.meta.area}.`;
    const s = S.recovery_summary;
    const cut = places.filter((p) => p.access === 'none');
    const longer = places.filter((p) => p.access === 'longer');
    const buildings = S.ems_counts.buildings.reduce((sum, b) => sum + b.count, 0);
    const facts = [
      { value: n(totalResidents), kind: 'estimate', label: 'Estimate',
        text: `estimated residents in ${places.length} places`,
        small: 'GHSL 2020, 100 m grid, residents only. Not a count of affected people.' },
      { value: n(s.residents_no_road_access), kind: 'model', label: 'Model',
        text: `estimated residents in ${cut.length} places with no road access to the hospital`,
        small: `${cut.map((p) => p.name).join(' and ')}. ${longer.map((p) => `${p.name}: ${p.minutes_after - p.minutes_before} min longer`).join('; ')}. ReConnect Recovery: Destroyed roads closed.` },
      { value: n(buildings), kind: 'observed', label: 'Observed',
        text: 'buildings graded by Copernicus EMS',
        small: S.ems_counts.buildings.map((b) => `${b.count} ${b.grade.toLowerCase()}`).join(', ') + '. GeoEye-1, 25 Sep 2024.' },
    ];
    byId('facts').innerHTML = facts
      .map((f) => `<div class="fact"><dt><span class="fact__value">${esc(f.value)}</span>${chip(f.kind, f.label)}</dt><dd>${esc(f.text)}<small>${esc(f.small)}</small></dd></div>`)
      .join('');

    byId('services').innerHTML =
      S.osm_counts.groups
        .filter((g) => ['services', 'coordination', 'water'].includes(g.id))
        .flatMap((g) => g.items)
        .map((i) => `<li><span>${esc(i.label)}</span><b>${i.count}</b></li>`)
        .join('') +
      '<li><span class="caveat">Presence in OpenStreetMap only: not readiness, capacity, power or connection.</span></li>';

    const sorted = [...places].sort((a, b) => b.residents - a.residents || a.name.localeCompare(b.name));
    const list = byId('places');
    for (const p of sorted) {
      const li = document.createElement('li');
      const access =
        p.access === 'none'
          ? '<span class="lg lg--none" aria-hidden="true"></span>no road access'
          : p.access === 'longer'
            ? `<span class="lg lg--longer" aria-hidden="true"></span>+${p.minutes_after - p.minutes_before} min`
            : '';
      li.innerHTML = `<label class="place-row">
          <input type="checkbox" value="${p.id}" />
          <span class="place-row__name"><span>${esc(p.name)}</span><span class="place-row__bar" aria-hidden="true"></span></span>
          <span class="place-row__meta">${access ? `<span>${access}</span>` : ''}<span>${n(p.residents)}</span></span>
        </label>`;
      li.querySelector('.place-row__bar').style.width = `${Math.max(2, (p.residents / maxResidents) * 100)}%`;
      li.querySelector('input').addEventListener('change', () => togglePlace(p.id));
      list.append(li);
    }
    buildMap();
  }

  function buildMap() {
    const svg = byId('mini-map');
    const lat0 = 50.33;
    const k = Math.cos((lat0 * Math.PI) / 180);
    // The frame holds the places and the assessed areas. The hospital lies well outside it, to
    // the north-west; including it left half the map empty, so it is drawn on the frame edge.
    const pts = [...places.map((p) => [p.lon, p.lat]), ...S.aoi.flatMap((a) => a.ring)];
    const xs = pts.map(([x]) => x * k);
    const ys = pts.map(([, y]) => -y);
    const pad = 0.012;
    const minX = Math.min(...xs) - pad;
    const minY = Math.min(...ys) - pad * 2.6; // room for the hospital marker along the top
    const w = Math.max(...xs) + pad - minX;
    const h = Math.max(...ys) + pad - minY;
    const W = 400;
    const H = Math.round((W * h) / w);
    const X = (lon) => (((lon * k) - minX) / w) * W;
    const Y = (lat) => ((-lat - minY) / h) * H;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

    const parts = [`<title id="mini-map-title">Map of the ${places.length} places, the two Copernicus assessed areas, ${S.sections.length} destroyed road sections and the hospital in Klodzko</title>`];
    for (const a of S.aoi) {
      parts.push(`<polygon class="aoi" points="${a.ring.map(([x, y]) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join(' ')}" />`);
    }
    for (const s of S.sections) {
      const x = X(s.lon);
      const y = Y(s.lat);
      parts.push(`<rect class="section" x="${(x - 3).toFixed(1)}" y="${(y - 3).toFixed(1)}" width="6" height="6" transform="rotate(45 ${x.toFixed(1)} ${y.toFixed(1)})" />`);
    }
    const m = 12;
    const rawX = X(S.target.lon);
    const rawY = Y(S.target.lat);
    const tx = Math.min(W - m, Math.max(m, rawX));
    const ty = Math.min(H - m, Math.max(m, rawY));
    const offMap = tx !== rawX || ty !== rawY;
    const way = `${rawY < 0 ? 'north' : rawY > H ? 'south' : ''}${rawX < 0 ? '-west' : rawX > W ? '-east' : ''}`.replace(/^-/, '');
    parts.push(`<rect class="target-box" x="${(tx - 8).toFixed(1)}" y="${(ty - 8).toFixed(1)}" width="16" height="16" rx="3" />`);
    parts.push(`<text class="target-letter" x="${tx.toFixed(1)}" y="${(ty + 4.5).toFixed(1)}" text-anchor="middle" font-size="12">H</text>`);
    parts.push(`<text x="${(tx + 13).toFixed(1)}" y="${(ty + 4).toFixed(1)}" font-size="12" stroke-width="3">Hospital, Klodzko${offMap ? ` (off the map, ${way})` : ''}</text>`);

    const labelled = new Set(['Ladek-Zdroj', 'Stronie Slaskie', 'Bielice', 'Nowy Gieraltow', 'Kletno']);
    const labelWidth = (text) => text.length * 6.6;
    // Labels go right of their dot, else left, else are dropped: never on top of each other.
    // First try a spot clear of dots and labels; failing that, one clear of labels only.
    const taken = [{ x0: 0, x1: W, y0: 0, y1: 18 }];
    const dots = places.map((p) => {
      const r = 3 + Math.sqrt(p.residents) / 9;
      return { x0: X(p.lon) - r, x1: X(p.lon) + r, y0: Y(p.lat) - r, y1: Y(p.lat) + r };
    });
    const clear = (b, list) => list.every((o) => b.x1 < o.x0 || b.x0 > o.x1 || b.y1 < o.y0 || b.y0 > o.y1);
    const placeLabel = (name, x, y, r) => {
      const w = labelWidth(name);
      const options = [
        { anchor: 'start', lx: x + r + 4, box: { x0: x + r + 4, x1: x + r + 4 + w, y0: y - 8, y1: y + 6 } },
        { anchor: 'end', lx: x - r - 4, box: { x0: x - r - 4 - w, x1: x - r - 4, y0: y - 8, y1: y + 6 } },
      ];
      const inside = options.filter((o) => o.box.x0 >= 2 && o.box.x1 <= W - 2);
      const pick =
        inside.find((o) => clear(o.box, taken) && clear(o.box, dots)) ||
        inside.find((o) => clear(o.box, taken));
      if (!pick) return '';
      taken.push(pick.box);
      return `<text x="${pick.lx.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="${pick.anchor}" font-size="12" stroke-width="3">${esc(name)}</text>`;
    };
    const labelOrder = (p) => (p.access === 'none' ? 0 : p.access === 'longer' ? 1 : 2);
    const labels = [...places]
      .filter((p) => labelled.has(p.name))
      .sort((a, b) => labelOrder(a) - labelOrder(b) || b.residents - a.residents)
      .map((p) => [p.id, placeLabel(p.name, X(p.lon), Y(p.lat), 3 + Math.sqrt(p.residents) / 9)]);
    const labelOf = new Map(labels);
    for (const p of [...places].sort((a, b) => b.residents - a.residents)) {
      const x = X(p.lon);
      const y = Y(p.lat);
      const r = 3 + Math.sqrt(p.residents) / 9;
      const bar = p.access === 'none'
        ? `<line class="cut-bar" x1="${(x - r * 0.55).toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x + r * 0.55).toFixed(1)}" y2="${y.toFixed(1)}" />`
        : '';
      const label = labelOf.get(p.id) || '';
      parts.push(`<g data-place="${p.id}"><circle class="scope-ring" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r + 3.5).toFixed(1)}" visibility="hidden" /><circle class="place" data-access="${p.access}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}"><title>${esc(p.name)}, ${n(p.residents)} estimated residents</title></circle>${bar}${label}</g>`);
    }
    svg.innerHTML = parts.join('');
    for (const g of svg.querySelectorAll('[data-place]')) {
      g.querySelector('.place').addEventListener('click', () => togglePlace(g.dataset.place));
    }

    byId('map-legend').innerHTML = [
      '<span><span class="lg" aria-hidden="true"></span>Place, by residents</span>',
      '<span><span class="lg lg--none" aria-hidden="true"></span>No road access</span>',
      '<span><span class="lg lg--longer" aria-hidden="true"></span>Longer drive</span>',
      '<span><span class="lg lg--scope" aria-hidden="true"></span>In your scope</span>',
      '<span><span class="lg lg--section" aria-hidden="true"></span>Destroyed road section</span>',
      '<span><span class="lg lg--aoi" aria-hidden="true"></span>Copernicus assessed area</span>',
    ].join('');
  }

  function buildDataSheet() {
    const src = S.sources;
    const buildings = S.ems_counts.buildings.reduce((sum, b) => sum + b.count, 0);
    const pct = S.ghsl_check.difference_pct;
    const rows = [
      ['Estimated residents per place', 'Estimate', 'GHSL GHS-POP R2023A, epoch 2020, 100 m. European Commission JRC, CC BY 4.0', '2020', `Residents only, no visitors of the spa towns. Not a count of affected people. ${pct > 0 ? '+' : ''}${pct}% against ${S.ghsl_check.against}.`],
      ['No road access, longer drive', 'Model', `ReConnect Recovery (data track): OSM roads of 1 Jan 2024, Copernicus EMSR756 grading`, `Image ${src[0].acquired.slice(0, 10)}`, 'Only Destroyed roads are closed; Damaged and Possibly damaged are routed as open. Road access is modelled; the hospital\'s own operation on these days is not part of the model.'],
      [`Destroyed road sections (${S.sections.length})`, 'Observed', src.map((s) => `${s.provider}, ${s.activation}, ${s.area}, ${s.product}`).join('; '), `${src[0].sensor}, ${src[0].acquired.replace('T', ' ').slice(0, 16)}`, 'One image date. Repairs after it are not seen.'],
      [`Graded buildings (${n(buildings)})`, 'Observed', 'Same Copernicus products, building points', '25 Sep 2024', 'Points only: no residents or capacity per building.'],
      ['Roads outside the assessed areas', 'Model', 'Data track check of the assessed and "not analysed" areas against the routes', '25 Sep 2024', 'Outside the assessed areas or not analysed: routed as open, not known to be passable.'],
      ['Mapped facilities', 'Mapped', 'OpenStreetMap, ODbL 1.0, (c) OpenStreetMap contributors', '1 Jan 2024', 'Presence only: not readiness, capacity, power or connection. OSM "shelter": mostly picnic and hiking shelters; none is an emergency shelter. Hospitals: neither has an emergency department.'],
      ['Every slider and condition', 'Assumed', 'You', 'now', 'Illustrative. No capacity, stock or norm is taken from data.'],
      ['15 L reference mark', 'Reference', 'Sphere Association, Standard 1: Water Supply', `checked ${G.SOURCES_CHECKED}`, 'A humanitarian target, not a Polish norm and not a default.'],
      ['Needs, gaps, days of water', 'Calculated', 'Formulas below', 'now', 'Arithmetic on the rows above. Not a forecast of the flood or its damage.'],
      ['Channel ratings', 'Assumed rules', 'This prototype (src/guidance.js)', 'now', 'Illustrative rules, not a model of any network. A channel is not proof of delivery.'],
      ['Message topics', 'Official source', 'Chief Sanitary Inspectorate (GIS), Government Centre for Security (RCB)', `checked ${G.SOURCES_CHECKED}`, 'Topics and links only. Words for residents need the approval of the responsible authority.'],
    ];
    const kindChip = { Estimate: 'estimate', Model: 'model', Observed: 'observed', Mapped: 'mapped', Assumed: 'assumed', 'Assumed rules': 'assumed', Calculated: 'calc', Reference: 'reference', 'Official source': 'source' };
    byId('sheet-body').innerHTML = `
      <p>The area profile on the right comes from the ReConnect data track. Everything you set on the left is an assumption, and every balance in the middle is arithmetic on those assumptions. No number here forecasts the flood.</p>
      <h3>Where each number comes from</h3>
      <table>
        <thead><tr><th scope="col">Number</th><th scope="col">Kind</th><th scope="col">Source</th><th scope="col">Date</th><th scope="col">Limit</th></tr></thead>
        <tbody>${rows.map((r) => `<tr><td>${esc(r[0])}</td><td>${chip(kindChip[r[1]], r[1])}</td><td>${esc(r[2])}</td><td>${esc(r[3])}</td><td>${esc(r[4])}</td></tr>`).join('')}</tbody>
      </table>
      <h3>Formulas</h3>
      <ul>
        <li>affected = round(estimated residents in scope x residents affected %)</li>
        <li>need a place = ceil(affected x need a place to stay %); gap = max(0, need - confirmed places)</li>
        <li>water need = affected x litres per person per day x days; available = stock + deliveries per day x days</li>
        <li>water lasts = stock / (daily need - daily deliveries), floored to 0.1 day, at most the horizon</li>
        <li>extra support = ceil(affected x need extra support %); gap = max(0, need - team capacity)</li>
        <li>coverage = floor(available / need x 100), at most 100; with no need: "No demand"</li>
      </ul>
      <h3>What this prototype does not do</h3>
      <ul>
        <li>It does not forecast a flood, a storm or their damage, and does not turn rainfall or wind into a number of people.</li>
        <li>It does not name any real building as a shelter or as safe, and takes no capacity from a count of buildings.</li>
        <li>It sends no alert or message and writes no safety instruction.</li>
        <li>It makes no evacuation recommendation and draws no map of conflict areas.</li>
      </ul>
      <h3>Snapshot</h3>
      <p>Built ${esc(S.meta.built_utc)} from ${esc(S.meta.repository)} commit <code>${esc(S.meta.commit.slice(0, 7))}</code> (${esc(S.meta.commit_note)}). Files: ${Object.entries(S.meta.files).map(([f, h]) => `${esc(f)} <code>${esc(h)}</code>`).join(', ')}.</p>
      <h3>Attribution</h3>
      <ul>
        ${src.map((s) => `<li>${esc(s.attribution)}</li>`).join('')}
        <li>Roads and facilities: (c) OpenStreetMap contributors, ODbL 1.0.</li>
        <li>Population: Schiavina M., Freire S., Carioli A., MacManus K. (2023): GHS-POP R2023A, European Commission, Joint Research Centre, CC BY 4.0.</li>
      </ul>`;

    const dialog = byId('data-sheet');
    byId('open-data').addEventListener('click', () => dialog.showModal());
    byId('close-data').addEventListener('click', () => dialog.close());
  }

  function buildControlsStatic() {
    for (const cfg of SLIDERS) buildSlider(cfg);
    const scopeHost = byId('scope-options');
    for (const o of SCOPE_OPTIONS) {
      scopeHost.append(radio('scope', o.id, o.label, o.small, (picked) => {
        if (picked === 'custom') update({ scope: 'custom', customPlaceIds: result.placeIds }, true);
        else update({ scope: picked }, true);
      }));
    }
    for (const b of document.querySelectorAll('[data-preset]')) {
      b.addEventListener('click', () => replaceState(M.presetState(b.dataset.preset), b.dataset.preset));
    }
    document.querySelector('[data-action="reset"]').addEventListener('click', () => {
      conditions = { ...G.DEFAULT_CONDITIONS };
      replaceState(M.defaultState(), M.DEFAULT_PRESET);
    });
  }

  buildControlsStatic();
  buildBalances();
  buildShelterStatic();
  buildGuidanceStatic();
  buildProfileStatic();
  buildDataSheet();
  render();
  // ../index.html is the product's start page when the page is served from the product's
  // public/planner/; a page opened from disk has nothing there.
  if (location.protocol !== 'file:') byId('back-link').hidden = false;

  document.documentElement.dataset.ready = 'true';
})();
