/**
 * Proposal lifecycle. The authoritative implementation is in PostgreSQL
 * (respond_to_proposal, accept_proposal, decline_proposal, withdraw_proposal,
 * close_demand). This module mirrors it so every client renders the same actions
 * and "who acts next"; integration tests check both agree.
 *
 * Provisional decision D-003 (docs/DECISIONS.md): the demand owner first confirms
 * interest with a comment, then BOTH parties accept explicitly. The second acceptance
 * creates the match and authorizes the contact exchange in one transaction.
 */
import type { ProposalStatus } from './taxonomy';

export type Role = 'owner' | 'proposer';
export type ProposalAction = 'respond_interest' | 'respond_decline' | 'accept' | 'decline' | 'withdraw';
export type NextActor = 'me' | 'them' | 'none';

export const OPEN_STATUSES: readonly ProposalStatus[] = ['proposal_sent', 'interest_confirmed', 'awaiting_acceptance'];
export const TERMINAL_STATUSES: readonly ProposalStatus[] = ['matched', 'declined', 'withdrawn', 'cancelled'];

interface Transition {
  from: readonly ProposalStatus[];
  role: Role;
  to: ProposalStatus;
}

/** Transition table. `accept` resolves to awaiting_acceptance or matched depending on the other party. */
export const TRANSITIONS: Record<ProposalAction, Transition> = {
  respond_interest: { from: ['proposal_sent'], role: 'owner', to: 'interest_confirmed' },
  respond_decline: { from: ['proposal_sent'], role: 'owner', to: 'declined' },
  accept: { from: ['interest_confirmed', 'awaiting_acceptance'], role: 'owner', to: 'awaiting_acceptance' },
  decline: { from: ['interest_confirmed', 'awaiting_acceptance'], role: 'owner', to: 'declined' },
  withdraw: { from: ['proposal_sent', 'interest_confirmed', 'awaiting_acceptance'], role: 'proposer', to: 'withdrawn' },
};

export interface ProposalView {
  status: ProposalStatus;
  role: Role;
  acceptedByMe: boolean;
  acceptedByThem: boolean;
}

/** Actions the viewer may take now. Acceptance is available to both roles. */
export function availableActions(p: ProposalView): ProposalAction[] {
  const actions: ProposalAction[] = [];
  for (const [action, t] of Object.entries(TRANSITIONS) as [ProposalAction, Transition][]) {
    if (!t.from.includes(p.status)) continue;
    if (action === 'accept') {
      if (!p.acceptedByMe) actions.push(action);
      continue;
    }
    if (t.role === p.role) actions.push(action);
  }
  return actions;
}

/** Applies an action, returning the next status, or throws when the transition is illegal. */
export function transition(p: ProposalView, action: ProposalAction): ProposalStatus {
  if (!availableActions(p).includes(action)) {
    throw new Error(`invalid_state: ${action} from ${p.status} as ${p.role}`);
  }
  if (action === 'accept') return p.acceptedByThem ? 'matched' : 'awaiting_acceptance';
  return TRANSITIONS[action].to;
}

export function nextActor(p: ProposalView): NextActor {
  switch (p.status) {
    case 'proposal_sent':
      return p.role === 'owner' ? 'me' : 'them';
    case 'interest_confirmed':
      return 'me';
    case 'awaiting_acceptance':
      return p.acceptedByMe ? 'them' : 'me';
    default:
      return 'none';
  }
}

/** Stepper position (0-based) for the four visible lifecycle steps. */
export const LIFECYCLE_STEPS = ['proposal', 'interest', 'acceptance', 'match'] as const;
export function lifecycleStep(status: ProposalStatus): number {
  switch (status) {
    case 'proposal_sent':
      return 0;
    case 'interest_confirmed':
      return 1;
    case 'awaiting_acceptance':
      return 2;
    case 'matched':
      return 3;
    default:
      return -1;
  }
}

export function isOpen(status: ProposalStatus): boolean {
  return OPEN_STATUSES.includes(status);
}
