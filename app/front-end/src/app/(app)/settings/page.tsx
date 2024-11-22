'use client';

import React, { ChangeEvent, useState, useEffect, useRef, MutableRefObject } from 'react';
import Cookies from 'js-cookie';
import styles from './styles.module.css';
import { toast } from 'react-toastify';
import showErrors from '@/utils/showErrors';
import AccountTab from '@/components/SettingsForm/account-tab/accountTab';
import SecurityTab from '@/components/SettingsForm/security-tab/security';
import ConfirmIdentity from '@/components/SettingsForm/security-tab/confirmIdentity';
import GameTab from '@/components/SettingsForm/GameTab/gameTab';
import DeviceTab from '@/components/SettingsForm/device-tab/deviceTab';
import AccessTab from '@/components/SettingsForm/access-tab/accessTab';
import PrivacyTab from '@/components/SettingsForm/privacy-tab/privacyTab';
import NavBar from '@/components/NavBar/NavBar';
import handleImageUpload from '@/components/UploadImageBase64ToCloudinary/uploadToCloudinary';
import { FormContext } from '@/components/SettingsForm/form-components/formContext';
import { SettingsProps } from '@/lib/settings-types/gameSettingsTypes';
import { validateInput, getInitialData } from '@/lib/settingsUtils/utils';
import { useRefreshFrame } from '@/components/mainContainer';
import { t } from '@/lib/text';
import { clearPageData } from '@/lib/pageData';
import Loader from '@/components/Loader/Loader';

interface PostFormDataTypes {
  valuesToPost: SettingsProps['currentAccoutValues'];
  isFormChanged: MutableRefObject<boolean>;
  setOldAccountValues: SettingsProps['setCurrentAccoutValues'];
  setCurrentAccoutValues: SettingsProps['setCurrentAccoutValues'];
  currentAccoutValues: SettingsProps['currentAccoutValues'];
  onSaved: () => void;
  /* The password or the 2FA code, for changes that need one */
  proof?: Record<string, string>;
}
/* Submits the form. Resolves to false when nothing was saved. */
const postFormData = async ({
  valuesToPost,
  isFormChanged,
  setOldAccountValues,
  setCurrentAccoutValues,
  currentAccoutValues,
  onSaved,
  proof,
}: PostFormDataTypes): Promise<boolean> => {
  const changeImageURL = async () => {
    // After a refused save, the picture is already uploaded
    if (typeof valuesToPost['image_url'] === 'string' && valuesToPost['image_url'].startsWith('data:')) {
      const promise = await handleImageUpload(valuesToPost['image_url']);
      if (promise !== null && typeof promise === 'string') {
        valuesToPost['image_url'] = promise;
      } else {
        toast.error(t('settings.pictureFailed'));
        return false;
      }
    }
  };

  const postData = async (): Promise<boolean> => {
    if ('image_url' in valuesToPost && (await changeImageURL()) === false) return false;
    isFormChanged.current = false;
    const access = Cookies.get('access');
    const csrftoken = Cookies.get('csrftoken') || '';
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_HOST}/api/game-settings`, {
        method: 'PUT',
        headers: {
          'content-type': 'application/json',
          Authorization: `Bearer ${access}`,
          'X-CSRFToken': csrftoken,
        },
        body: JSON.stringify({ ...valuesToPost, ...proof }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(t('settings.saved'));
        onSaved();
        const saved = { ...currentAccoutValues, new_password: '', repeat_password: '' };
        setOldAccountValues(saved);
        setCurrentAccoutValues(saved);
        if ('table_color' in valuesToPost) {
          Cookies.set('table_color', valuesToPost['table_color'] as string);
        }
        if ('ball_color' in valuesToPost) {
          Cookies.set('ball_color', valuesToPost['ball_color'] as string);
        }
        if ('paddle_color' in valuesToPost) {
          Cookies.set('paddle_color', valuesToPost['paddle_color'] as string);
        }
        return true;
      }
      showErrors(data);
    } catch (error) {
      toast.error(t('settings.saveFailed'));
    }
    // Let the same changes be sent again
    isFormChanged.current = true;
    return false;
  };

  return postData();
};

type Tab = 'account' | 'security' | 'game' | 'device' | 'access' | 'privacy';

const tabName = (tab: Tab) => {
  if (tab === 'device') return t('deviceSettings.title');
  if (tab === 'access') return t('access.settings.title');
  return tab === 'privacy' ? t('privacy.title') : t(`settings.${tab}`);
};

function SettingsPage() {
  const [valuesToPost, setValuesToPost] = useState<SettingsProps['oldAccountValues']>({});
  const [oldAccountValues, setOldAccountValues] = useState<SettingsProps['oldAccountValues']>({});
  const [currentAccoutValues, setCurrentAccoutValues] = useState<SettingsProps['currentAccoutValues']>({});
  const [tab, setTab] = useState<Tab>('account');
  const [isConfirming, setIsConfirming] = useState<boolean>(false);
  const isFormChanged = useRef<boolean>(false);
  const refreshFrame = useRefreshFrame();
  const tabs: Tab[] = [
    'account',
    ...(currentAccoutValues.is_local ? ['security' as const] : []),
    'game',
    'device',
    'access',
    'privacy',
  ];

  /* Updates a specific field of the input */
  const updateField = (key: string, value: string | boolean) => {
    setCurrentAccoutValues((prevValues: SettingsProps['currentAccoutValues']) => {
      const newValues = { ...prevValues };
      newValues[key] = value;
      return newValues;
    });
  };

  /* Compares values in  [currentAccoutValues, oldAccountValues] */
  const checkDifferences = () => {
    const compareDictValues = (d1: SettingsProps['currentAccoutValues'], d2: SettingsProps['oldAccountValues']) => {
      let tmp: SettingsProps['currentAccoutValues'] = {};
      let isValuesChanged: boolean = false;
      for (const key in d1) {
        if (d1[key] !== d2[key]) {
          if (typeof d1[key] === 'string' && d1[key] === '' && key !== 'city') {
            updateField(key, oldAccountValues[key]);
            continue;
          }
          tmp[key] = d1[key];
          isValuesChanged = true;
        }
      }
      setValuesToPost(tmp);
      tmp = {};
      return isValuesChanged;
    };

    const updatePostValues = (values: SettingsProps['currentAccoutValues']) => {
      const newValues: SettingsProps['currentAccoutValues'] = { ...values };
      for (const [key, value] of Object.entries(values)) {
        newValues[key] = value;
      }
      if (compareDictValues(currentAccoutValues, oldAccountValues)) {
        isFormChanged.current = true;
      }
    };

    updatePostValues(currentAccoutValues);
  };

  /* The server asks for the password, or for a code when 2FA is on, before it changes how someone signs in.
     Accounts made through 42, Google or GitHub have no password. */
  const needsConfirmation =
    ('new_password' in valuesToPost || 'email' in valuesToPost || 'is_2fa_enabled' in valuesToPost) &&
    Boolean(oldAccountValues.is_2fa_enabled || oldAccountValues.is_local);

  const save = (proof?: Record<string, string>) =>
    postFormData({
      valuesToPost,
      isFormChanged,
      setOldAccountValues,
      setCurrentAccoutValues,
      currentAccoutValues,
      // The new name and picture show in many places
      onSaved: () => {
        clearPageData();
        refreshFrame();
      },
      proof,
    });

  const onAnonymized = () => {
    clearPageData();
    refreshFrame();
    getInitialData({ setOldAccountValues, setCurrentAccoutValues });
  };

  /*  Gets Initial Values From Backend */
  useEffect(() => {
    getInitialData({ setOldAccountValues, setCurrentAccoutValues });
  }, []);

  /*  Updates PostValues */
  useEffect(() => {
    checkDifferences();
  }, [currentAccoutValues]);
  return (
    <div className="page">
      <div className="page-head">
        <h1 className="page-title">{t('settings.title')}</h1>
        <NavBar tabs={tabs} label={tabName} onChange={setTab} />
      </div>
      <form className={`panel ${styles.form}`}>
        <FormContext.Provider
          value={{
            currentAccoutValues,
            oldAccountValues,
            updateField,
            setOldAccountValues,
            setCurrentAccoutValues,
          }}
        >
          {(Object.keys(oldAccountValues).length === 0 && <Loader label={t('settings.loading')} />) ||
            (tab === 'account' && <AccountTab />) ||
            (tab === 'security' && <SecurityTab />) ||
            (tab === 'game' && <GameTab />) ||
            (tab === 'device' && <DeviceTab />) ||
            (tab === 'access' && <AccessTab />) ||
            (tab === 'privacy' && <PrivacyTab onAnonymized={onAnonymized} />)}
        </FormContext.Provider>
        <div className={styles.footer} hidden={['device', 'access', 'privacy'].includes(tab)}>
          <button
            type="submit"
            className="button"
            onClick={(e) => {
              e.preventDefault();
              if (
                isFormChanged.current &&
                validateInput(currentAccoutValues, oldAccountValues) &&
                Object.entries(valuesToPost).length > 0
              ) {
                if (needsConfirmation) setIsConfirming(true);
                else save();
              }
            }}
          >
            {t('settings.saveChanges')}
          </button>
        </div>
      </form>
      {isConfirming && (
        <ConfirmIdentity
          kind={oldAccountValues.is_2fa_enabled ? 'code' : 'password'}
          onConfirm={save}
          onClose={() => setIsConfirming(false)}
        />
      )}
    </div>
  );
}

export default SettingsPage;
