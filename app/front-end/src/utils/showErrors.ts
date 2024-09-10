import { toast } from 'react-toastify';

/* Shows the errors of an API response. A field holds either one message or a list of them. */
export default function showErrors(errors: Record<string, unknown>) {
  Object.entries(errors).forEach(([key, value]) => {
    [value].flat().forEach((message) => toast.error(`${key}: ${message}`));
  });
}
