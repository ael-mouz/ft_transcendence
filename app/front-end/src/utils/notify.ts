import { toast } from 'react-toastify';

/* Several requests can fail together, so each of these shows once */
export const sessionExpired = () => toast.error('Your session has expired. Sign in again.', { toastId: 'session' });

export const serverUnreachable = () =>
  toast.error('We can’t reach the server. Try again in a moment.', { toastId: 'server' });
