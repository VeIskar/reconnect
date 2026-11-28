import type { ChannelStatus, RatedChannel } from './types.ts'

const STATUS_WORD: Record<ChannelStatus, string> = {
  usable: 'usable',
  limited: 'limited',
  'not-usable': 'not usable',
}

/** The status marks of the balance cards: ink with a check, detour orange, closure red. */
const TONE: Record<ChannelStatus, 'ok' | 'short' | 'none'> = {
  usable: 'ok',
  limited: 'short',
  'not-usable': 'none',
}

/** The ways to reach the places in scope, in the planner's order, each with its reason. */
export function ChannelList({ channels }: { channels: RatedChannel[] }) {
  return (
    <>
      <ul className="help-channels">
        {channels.map((channel) => (
          <li key={channel.id} className="help-channel" data-status={channel.status}>
            <span className="help-channel__name">{channel.name}</span>
            <span className="help-status" data-tone={TONE[channel.status]}>
              {channel.status === 'usable' && (
                <svg viewBox="0 0 16 16" aria-hidden="true" className="help-status__check">
                  <path d="M2.5 8.5l3.5 3.5 7.5-8" fill="none" stroke="currentColor" strokeWidth="2.5" />
                </svg>
              )}
              {STATUS_WORD[channel.status]}
            </span>
            <span className="help-channel__why">{channel.reasons.join(' ')}</span>
          </li>
        ))}
      </ul>
      <p className="help__note">Illustrative rules, not a model of any network. A channel is not proof of delivery.</p>
    </>
  )
}
