import type { RequestStatus } from '../../core/models';

export const REQUEST_STATUS_LABEL: Record<RequestStatus, string> = {
  pending: 'Pendiente',
  in_progress: 'En curso',
  done: 'Resuelta',
};
