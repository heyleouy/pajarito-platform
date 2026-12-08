/**
 * Notification contract. Rows store only {kind, proposal_id, demand_ref}; text is
 * rendered per locale, so no free text or contact data is ever persisted in a notification.
 * `notificationFor` documents which transition notifies whom; SQL implements it.
 */
import type { NotificationKind } from './taxonomy';
import type { ProposalAction, Role } from './proposal-machine';

export interface NotificationRow {
  id: string;
  kind: NotificationKind;
  proposal_id: string | null;
  demand_ref: number | null;
  read_at: string | null;
  created_at: string;
}

/** Destination for a notification. Matched proposals link to the proposal, which links onward to the connection. */
export function notificationHref(n: Pick<NotificationRow, 'proposal_id'>): string {
  return n.proposal_id ? `/app/proposals/${n.proposal_id}` : '/app/notifications';
}

export type NotificationEvent =
  { type: 'submitted' } | { type: ProposalAction; actor: Role; result?: 'awaiting_acceptance' | 'matched' } | { type: 'demand_closed' };

/** Who gets which notification for an event: recipients are roles relative to the proposal. */
export function notificationFor(e: NotificationEvent): Array<{ to: Role; kind: NotificationKind }> {
  switch (e.type) {
    case 'submitted':
      return [{ to: 'owner', kind: 'proposal_received' }];
    case 'respond_interest':
      return [{ to: 'proposer', kind: 'proposal_response' }];
    case 'respond_decline':
    case 'decline':
      return [{ to: 'proposer', kind: 'proposal_declined' }];
    case 'withdraw':
      return [{ to: 'owner', kind: 'proposal_withdrawn' }];
    case 'accept': {
      const other: Role = e.actor === 'owner' ? 'proposer' : 'owner';
      return e.result === 'matched'
        ? [
            { to: 'owner', kind: 'connection_accepted' },
            { to: 'proposer', kind: 'connection_accepted' },
          ]
        : [{ to: other, kind: 'acceptance_requested' }];
    }
    case 'demand_closed':
      return [{ to: 'proposer', kind: 'proposal_cancelled' }];
  }
}
