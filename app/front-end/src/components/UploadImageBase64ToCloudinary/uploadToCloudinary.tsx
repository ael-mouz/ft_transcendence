import Cookies from 'js-cookie';
import { toast } from 'react-toastify';

const isBase64 = (str: string): boolean => {
  if (typeof str !== 'string') {
    return false;
  }
  try {
    btoa(str);
    return true;
  } catch (error) {
    return false;
  }
};

const handleImageUpload = async (file: string): Promise<string | null> => {
  if (!isBase64(file)) {
    toast.error('That image can’t be read. Try another one.');
    return null;
  }

  try {
    const response = await fetch('/api/upload', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${Cookies.get('access')}`,
      },
      body: JSON.stringify({ file }),
    });

    const data = await response.json();
    if (data.url === undefined) {
      return null;
    }
    return data.url;
  } catch (error) {
    return null;
  }
};

export default handleImageUpload;
