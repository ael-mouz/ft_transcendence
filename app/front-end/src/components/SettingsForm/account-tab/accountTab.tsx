import styles from '@/app/(app)/settings/styles.module.css';
import dynamic from 'next/dynamic';
import { ChangeEvent, useContext } from 'react';
import { FormContext, SettingsProps } from '../form-components/formContext';
import { GetInput, Props } from '../form-components/input';
import { toast } from 'react-toastify';
import Avatar from '@/components/Avatar/Avatar';
import { t } from '@/lib/text';

// The list of every city weighs more than all the rest of the page, so it comes after it
const CountriesAndCities = dynamic(() => import('../countries-cities/countriesAndCities'), {
  ssr: false,
  loading: () => (
    <>
      {(['country', 'city'] as const).map((name) => (
        <div className="field" key={name}>
          <span>{t(`field.${name}`)}</span>
          <select className="text-input" aria-label={t(`field.${name}`)} disabled />
        </div>
      ))}
    </>
  ),
});

function GenerateInputFields() {
  const { oldAccountValues } = useContext<SettingsProps>(FormContext);

  const inputProps = [
    {
      inputId: 'first_name',
      labelText: t('field.first_name'),
      inputType: 'text',
      placeholder: oldAccountValues['first_name'],
      inputLength: 30,
    },
    {
      inputId: 'last_name',
      labelText: t('field.last_name'),
      inputType: 'text',
      placeholder: oldAccountValues['last_name'],
      inputLength: 30,
    },
    {
      inputId: 'display_name',
      labelText: t('field.display_name'),
      inputType: 'text',
      placeholder: oldAccountValues['display_name'],
      inputLength: 30,
    },
    {
      inputId: 'username',
      labelText: t('field.username'),
      inputType: 'text',
      placeholder: oldAccountValues['username'],
      inputLength: 30,
    },
    {
      inputId: 'email',
      labelText: t('field.email_name'),
      // inputType: 'email',
      placeholder: oldAccountValues['email'],
      inputLength: 55,
    },
  ];

  return (
    <>
      {inputProps.map(({ inputId, labelText, placeholder, inputLength, inputType }: Props) => (
        <GetInput
          key={inputId}
          inputType={inputType}
          inputId={inputId}
          labelText={labelText}
          placeholder={placeholder}
          inputLength={inputLength}
        />
      ))}
      <CountriesAndCities labelText1={t('field.country')} labelText2={t('field.city')} />
    </>
  );
}

function AccountTab() {
  const { updateField, currentAccoutValues } = useContext<SettingsProps>(FormContext);

  return (
    <>
      <div className={styles.picture}>
        <Avatar
          className=""
          id="profile_pic"
          src={currentAccoutValues['image_url'] as string}
          alt={t('settings.picture')}
        />
        <label htmlFor="file_input" className="button quiet small">
          {t('settings.changePicture')}
        </label>
        <input
          type="file"
          className="visually-hidden"
          accept="image/*"
          id="file_input"
          onChange={(e: ChangeEvent<HTMLInputElement>) => {
            const files: FileList | null = e.target.files;

            if (files && files.length > 0) {
              const reader = new FileReader();
              const validImageTypes = [
                'image/gif',
                'image/jpeg',
                'image/png',
                'image/webp',
                'image/svg',
                'image/jpg',
                'image/webp',
              ];
              if (validImageTypes.includes(files[0].type)) {
                reader.readAsDataURL(files[0]);
                reader.onloadend = () => {
                  if (reader.result && typeof reader.result === 'string') {
                    updateField('image_url', reader.result);
                  }
                };
              } else {
                toast.warn(t('field.image'));
              }
            }
          }}
        />
      </div>
      <div className={styles.fields}>
        <GenerateInputFields />
      </div>
    </>
  );
}

export default AccountTab;
export { GetInput };
