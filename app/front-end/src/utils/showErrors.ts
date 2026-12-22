import { toast } from 'react-toastify';

const wholeMessage = ['error', 'detail', 'message', 'non_field_errors'];

const fieldName = (key: string) => {
  const words = key.replace(/_/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
};

/* Shows the errors of an API response. A field holds either one message or a list of them. */
export default function showErrors(errors: Record<string, unknown>) {
  Object.entries(errors).forEach(([key, value]) => {
    [value].flat().forEach((message) => {
      toast.error(wholeMessage.includes(key) ? `${message}` : `${fieldName(key)}: ${message}`);
    });
  });
}
