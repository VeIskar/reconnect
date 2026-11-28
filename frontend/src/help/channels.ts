// Which information channels fit the conditions, ported 1:1 from rankChannels in
// public/planner/src/guidance.js (channels.test.ts runs the original next to it). These are
// illustrative planning rules, not a validated model of any network.

import type { ChannelStatus, Conditions, RatedChannel } from './types.ts'

export const DEFAULT_CONDITIONS: Conditions = {
  power: 'on',
  mobile: 'working',
  internet: 'working',
  phase: 'response',
}

const ALLOWED: { [K in keyof Conditions]: readonly Conditions[K][] } = {
  power: ['on', 'out'],
  mobile: ['working', 'patchy', 'down'],
  internet: ['working', 'down'],
  phase: ['warning', 'response', 'recovery'],
}

type Channel = Omit<RatedChannel, 'status' | 'reasons'> & {
  /** What the channel cannot work without; the rules in rankChannels say what each does. */
  needs: { mobile?: true; internet?: true; power?: true; site?: true; roads?: 'vehicle' | 'foot' }
  reachesSupport?: true
}

/** In a fixed base order: the order breaks ties between equal statuses. */
const CHANNELS: readonly Channel[] = [
  {
    id: 'alert-sms',
    name: 'Alert text message to phones in the area',
    example:
      'RCB Alert, sent by mobile operators at the request of the Government Centre for Security',
    kind: 'digital',
    needs: { mobile: true },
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
    // The original says "shelters"; OSM "shelters" in the valley are picnic and hiking shelters,
    // so the tab says "places to stay". Rules, status, reasons and order are the original's.
    name: 'Printed notices at places to stay, water points and shops',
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
]

const STATUS_RANK: Record<ChannelStatus, number> = { usable: 0, limited: 1, 'not-usable': 2 }

function worse(a: ChannelStatus, b: ChannelStatus): ChannelStatus {
  return STATUS_RANK[a] >= STATUS_RANK[b] ? a : b
}

function pick<K extends keyof Conditions>(c: Conditions, key: K): Conditions[K] {
  return ALLOWED[key].includes(c[key]) ? c[key] : DEFAULT_CONDITIONS[key]
}

function sanitizeConditions(c: Conditions): Conditions {
  return {
    power: pick(c, 'power'),
    mobile: pick(c, 'mobile'),
    internet: pick(c, 'internet'),
    phase: pick(c, 'phase'),
  }
}

/**
 * @param conditions power, mobile, internet, phase (assumptions set by the user)
 * @param context    from the planner result: places and cut-off places in scope (Recovery model),
 *                   residents who may need extra support, whether any confirmed site (place to
 *                   stay or water delivery) exists
 */
export function rankChannels(
  conditions: Conditions,
  context: { placesInScope: number; cutOffPlaces: number; supportNeed: number; hasSite: boolean },
): RatedChannel[] {
  const c = sanitizeConditions(conditions)
  const placesInScope = context.placesInScope || 0
  const cutOffPlaces = context.cutOffPlaces || 0
  const allCutOff = placesInScope > 0 && cutOffPlaces === placesInScope

  const rated = CHANNELS.map((ch, order) => {
    let status: ChannelStatus = 'usable'
    const reasons: string[] = []

    if (ch.needs.mobile) {
      if (c.mobile === 'down') {
        status = worse(status, 'not-usable')
        reasons.push('Mobile network down.')
      } else if (c.mobile === 'patchy') {
        status = worse(status, 'limited')
        reasons.push('Mobile network patchy: messages may arrive late or not at all.')
      }
      if (c.power === 'out' && c.mobile !== 'down') {
        status = worse(status, 'limited')
        reasons.push('Power out: phones run on battery.')
      }
    }
    if (ch.needs.internet && c.internet === 'down') {
      status = worse(status, 'not-usable')
      reasons.push('Internet down.')
    }
    if (ch.needs.power && c.power === 'out' && c.internet !== 'down') {
      status = worse(status, 'limited')
      reasons.push('Power out: only residents with charged devices can read it.')
    }
    if (ch.id === 'radio' && c.power === 'out') {
      reasons.push('Power out: reaches only households with a battery or car radio.')
      status = worse(status, 'limited')
    }
    if (ch.needs.roads && cutOffPlaces > 0) {
      const where = `${cutOffPlaces} of ${placesInScope} places in scope have no road access in the Recovery model.`
      if (ch.needs.roads === 'vehicle' && allCutOff) {
        status = worse(status, 'not-usable')
        reasons.push(`${where} A vehicle needs a road, and no road reaches them in the model.`)
      } else {
        status = worse(status, 'limited')
        reasons.push(
          ch.needs.roads === 'vehicle'
            ? `${where} A vehicle needs a road, and no road reaches those places in the model.`
            : `${where} Only on foot there.`,
        )
      }
    }
    if (ch.needs.site && !context.hasSite) {
      status = worse(status, 'limited')
      reasons.push('No confirmed place to stay or water delivery in this scenario.')
    }
    if (ch.reachesSupport && context.supportNeed > 0) {
      reasons.push(`Reaches the ${context.supportNeed} residents who may need extra support.`)
    }
    if (reasons.length === 0) reasons.push('Nothing in these conditions stops it.')

    const channel: RatedChannel = {
      id: ch.id,
      name: ch.name,
      example: ch.example,
      kind: ch.kind,
      status,
      reasons,
    }
    return { channel, order }
  })

  return rated
    .sort(
      (a, b) => STATUS_RANK[a.channel.status] - STATUS_RANK[b.channel.status] || a.order - b.order,
    )
    .map((r) => r.channel)
}
