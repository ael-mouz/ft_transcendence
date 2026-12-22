import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { sessionExpired } from '@/utils/notify';
import Cookies from 'js-cookie';

type RouterType = ReturnType<typeof useRouter>;

function signOut(router: RouterType) {
  const refresh = Cookies.get('refresh');
  const deleteTokensAndRedirect: () => void = () => {
    Cookies.remove('access');
    Cookies.remove('refresh');
    router.push('/sign-in');
  };

  if (refresh) {
    const postSignOut = async () => {
      try {
        const csrftoken = Cookies.get('csrftoken') || '';
        const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_HOST}/api/sign-out`, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'X-CSRFToken': csrftoken,
          },
          body: JSON.stringify({ refresh: refresh }),
        });

        if (!response.ok) {
          deleteTokensAndRedirect();
          sessionExpired();
          return;
        }

        if (response.ok) {
          deleteTokensAndRedirect();
          toast.success('Signed out.');
          return;
        }
      } catch (error) {
        // The tokens on this device are gone either way
        deleteTokensAndRedirect();
        toast.success('Signed out.');
      }
    };

    postSignOut();
  } else {
    deleteTokensAndRedirect();
    sessionExpired();
  }
}

export { signOut };
