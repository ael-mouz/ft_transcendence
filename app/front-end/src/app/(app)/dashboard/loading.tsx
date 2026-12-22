import Loader from '@/components/Loader/Loader';

/** Shows as soon as the link is pressed, while the server prepares the page. */
export default function Loading() {
  return <Loader size="page" label="Loading your matches and play time" />;
}
