/*
 * Citizen guidance: which information channels fit the conditions of a scenario, and which
 * message topics have an official source attached. Pure functions and fixed content.
 *
 * This file writes no safety instruction. A topic is a heading plus the official page that
 * covers it; the words residents would read come from that page, through the authority that
 * approves them. A topic without a verified source is shown as blocked.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PlannerGuidance = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /** Pages opened and read on SOURCES_CHECKED. Adding one here needs the same check. */
  const SOURCES_CHECKED = '2026-11-28';

  const SOURCES = Object.freeze({
    'rcb-alert-faq': Object.freeze({
      publisher: 'Government Centre for Security (RCB), Poland',
      title: 'RCB Alert - Key Questions and Answers',
      date: null,
      language: 'English',
      url: 'https://www.gov.pl/web/rcb-en/rcb-alert--faq',
      covers: 'What the RCB Alert text message is, who decides to send it, and the area it reaches; the smallest area is a county.',
    }),
    'rcb-flood': Object.freeze({
      publisher: 'Government Centre for Security (RCB), Poland',
      title: 'What to Do During a Flood',
      date: null,
      language: 'English',
      url: 'https://www.gov.pl/web/rcb-en/what-to-do-during-a-flood',
      covers: 'Preparing before a flood: following warnings, a family plan, supplies, utilities and the decision to leave.',
    }),
    'gis-water-2024': Object.freeze({
      publisher: 'Chief Sanitary Inspectorate (GIS), Poland',
      title: 'Komunikat ws. dostępu do wody pitnej na terenach objętych powodzią',
      date: '2024-09-15',
      language: 'Polish',
      url: 'https://www.gov.pl/web/gis/komunikat-ws-dostepu-do-wody-pitnej-na-terenach-objetych-powodzia',
      covers: 'Drinking water in flooded areas: tap water, bottled water and private wells.',
    }),
    'gis-flood-2024': Object.freeze({
      publisher: 'Chief Sanitary Inspectorate (GIS), Poland',
      title: 'Powódź w południowej Polsce – aktualna sytuacja i działania Państwowej Inspekcji Sanitarnej',
      date: '2024-09-26',
      language: 'Polish',
      url: 'https://www.gov.pl/web/gis/powodz-w-poludniowej-polsce--aktualna-sytuacja-i-dzialania-panstwowej-inspekcji-sanitarnej',
      covers: 'The sanitary situation during the September 2024 flood: water supplies, private wells, food safety and disease prevention.',
    }),
    'sphere-water': Object.freeze({
      publisher: 'Sphere Association',
      title: 'Standard 1: Water Supply',
      date: null,
      language: 'English',
      url: 'https://interactive.spherestandards.org/',
      covers: 'Humanitarian target of at least 15 litres per person per day at household level, for drinking, cooking and personal hygiene. A reference point, not a Polish norm.',
    }),
  });

  const PHASES = Object.freeze([
    { id: 'warning', label: 'Before: warning' },
    { id: 'response', label: 'During: response' },
    { id: 'recovery', label: 'After: water recedes' },
  ]);

  const TOPICS = Object.freeze([
    {
      id: 'alerts',
      title: 'Official warnings and how alerts reach phones',
      phases: ['warning', 'response'],
      source: 'rcb-alert-faq',
    },
    {
      id: 'prepare',
      title: 'Preparing a household before a flood',
      phases: ['warning'],
      source: 'rcb-flood',
    },
    {
      id: 'drinking-water',
      title: 'Drinking water and private wells',
      phases: ['response', 'recovery'],
      source: 'gis-water-2024',
    },
    {
      id: 'sanitary',
      title: 'Food safety and disease prevention',
      phases: ['response', 'recovery'],
      source: 'gis-flood-2024',
    },
    {
      id: 'return-home',
      title: 'Returning home: electricity, gas and damaged buildings',
      phases: ['recovery'],
      source: null,
      blocked: 'No official source checked for this prototype. Not for residents until one is attached and approved.',
    },
    {
      id: 'local-help',
      title: 'Where to find a place to stay and water points',
      phases: ['response', 'recovery'],
      source: null,
      blocked: 'Local information: issued by the municipal crisis management team, never written by this tool.',
    },
  ]);

  const CONDITIONS = Object.freeze({
    power: ['on', 'out'],
    mobile: ['working', 'patchy', 'down'],
    internet: ['working', 'down'],
  });

  const DEFAULT_CONDITIONS = Object.freeze({
    power: 'on',
    mobile: 'working',
    internet: 'working',
    phase: 'response',
  });

  /**
   * Channels in a fixed base order (the order breaks ties between equal statuses). `needs`
   * names what the channel cannot work without; the rules below say what each condition does.
   * These are illustrative planning rules, not a validated model of any network.
   */
  const CHANNELS = Object.freeze([
    {
      id: 'alert-sms',
      name: 'Alert text message to phones in the area',
      example: 'RCB Alert, sent by mobile operators at the request of the Government Centre for Security',
      kind: 'digital',
      needs: { mobile: true },
      source: 'rcb-alert-faq',
    },
    {
      id: 'web-social',
      name: 'Municipal website and social media',
      example: 'Updates by the municipality and county',
      kind: 'digital',
      needs: { internet: true, power: true },
    },
    {
      id: 'radio',
      name: 'Radio broadcast for battery radios',
      example: 'Works without local power while the transmitter outside the area is on air',
      kind: 'broadcast',
      needs: {},
    },
    {
      id: 'loudspeaker',
      name: 'Loudspeaker announcements from vehicles',
      example: 'Fire brigade or police vehicles driving through the places',
      kind: 'physical',
      needs: { roads: 'vehicle' },
    },
    {
      id: 'printed',
      name: 'Printed notices at shelters, water points and shops',
      example: 'Paper notices, delivered by road or on foot',
      kind: 'physical',
      needs: { roads: 'foot' },
    },
    {
      id: 'door-to-door',
      name: 'Door-to-door visits by local responders and volunteers',
      example: 'Slow, but reaches people who have no phone, radio or mobility',
      kind: 'physical',
      needs: { roads: 'foot' },
      reachesSupport: true,
    },
    {
      id: 'info-point',
      name: 'Staffed information point',
      example: 'At a confirmed place to stay or a water distribution point',
      kind: 'physical',
      needs: { site: true, roads: 'foot' },
    },
  ]);

  const STATUS_RANK = { usable: 0, limited: 1, 'not-usable': 2 };

  function worse(a, b) {
    return STATUS_RANK[a] >= STATUS_RANK[b] ? a : b;
  }

  function sanitizeConditions(c) {
    const out = {};
    for (const key of Object.keys(CONDITIONS)) {
      out[key] = CONDITIONS[key].includes(c && c[key]) ? c[key] : DEFAULT_CONDITIONS[key];
    }
    out.phase = PHASES.some((p) => p.id === (c && c.phase)) ? c.phase : DEFAULT_CONDITIONS.phase;
    return out;
  }

  /**
   * @param conditions power, mobile, internet, phase (assumptions set by the user)
   * @param context    from the planner result: places and cut-off places in scope (Recovery
   *                   model), residents who may need extra support, whether any confirmed
   *                   site (place to stay or water delivery) exists
   */
  function rankChannels(conditions, context) {
    const c = sanitizeConditions(conditions);
    const placesInScope = context.placesInScope || 0;
    const cutOffPlaces = context.cutOffPlaces || 0;
    const allCutOff = placesInScope > 0 && cutOffPlaces === placesInScope;

    const rated = CHANNELS.map((ch, order) => {
      let status = 'usable';
      const reasons = [];

      if (ch.needs.mobile) {
        if (c.mobile === 'down') {
          status = worse(status, 'not-usable');
          reasons.push('Mobile network down.');
        } else if (c.mobile === 'patchy') {
          status = worse(status, 'limited');
          reasons.push('Mobile network patchy: messages may arrive late or not at all.');
        }
        if (c.power === 'out' && c.mobile !== 'down') {
          status = worse(status, 'limited');
          reasons.push('Power out: phones run on battery.');
        }
      }
      if (ch.needs.internet && c.internet === 'down') {
        status = worse(status, 'not-usable');
        reasons.push('Internet down.');
      }
      if (ch.needs.power && c.power === 'out' && c.internet !== 'down') {
        status = worse(status, 'limited');
        reasons.push('Power out: only residents with charged devices can read it.');
      }
      if (ch.id === 'radio' && c.power === 'out') {
        reasons.push('Power out: reaches only households with a battery or car radio.');
        status = worse(status, 'limited');
      }
      if (ch.needs.roads && cutOffPlaces > 0) {
        const where = `${cutOffPlaces} of ${placesInScope} places in scope have no road access in the Recovery model.`;
        if (ch.needs.roads === 'vehicle' && allCutOff) {
          status = worse(status, 'not-usable');
          reasons.push(`${where} A vehicle needs a road, and no road reaches them in the model.`);
        } else {
          status = worse(status, 'limited');
          reasons.push(
            ch.needs.roads === 'vehicle'
              ? `${where} A vehicle needs a road, and no road reaches those places in the model.`
              : `${where} Only on foot there.`,
          );
        }
      }
      if (ch.needs.site && !context.hasSite) {
        status = worse(status, 'limited');
        reasons.push('No confirmed place to stay or water delivery in this scenario.');
      }
      if (ch.reachesSupport && context.supportNeed > 0) {
        reasons.push(`Reaches the ${context.supportNeed} residents who may need extra support.`);
      }
      if (reasons.length === 0) reasons.push('Nothing in these conditions stops it.');

      return { ...ch, status, reasons, order };
    });

    return rated.sort(
      (a, b) => STATUS_RANK[a.status] - STATUS_RANK[b.status] || a.order - b.order,
    );
  }

  function topicsForPhase(phase) {
    return TOPICS.map((t) => ({
      ...t,
      inPhase: t.phases.includes(phase),
      sourceDetail: t.source ? SOURCES[t.source] : null,
      status: t.source ? 'needs-approval' : 'blocked',
    })).sort((a, b) => Number(b.inPhase) - Number(a.inPhase));
  }

  return {
    SOURCES_CHECKED,
    SOURCES,
    PHASES,
    TOPICS,
    CONDITIONS,
    DEFAULT_CONDITIONS,
    CHANNELS,
    sanitizeConditions,
    rankChannels,
    topicsForPhase,
  };
});
