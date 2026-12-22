import ErrorScreen from '@/components/ErrorScreen/ErrorScreen';
import { errorCodes, type ErrorCode } from '@/lib/errors';

/** One page for each error, such as /error/503. The back end sends players here when a sign-in elsewhere fails. */
export const generateStaticParams = () => errorCodes.map((code) => ({ code }));

/** Any other code is an unknown page. */
export const dynamicParams = false;

export default function ErrorPage({ params }: { params: { code: ErrorCode } }) {
  return <ErrorScreen code={params.code} fullscreen retry={false} />;
}
