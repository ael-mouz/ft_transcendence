import styles from '@/app/settings/styles.module.css';
import CountriesAndCities from '../countries-cities/countriesAndCities';
import { ChangeEvent, useContext } from 'react';
import { FormContext, SettingsProps } from '../form-components/formContext';
import { GetInput, Props } from '../form-components/input';
import { toast } from 'react-toastify';

function GenerateInputFields() {
  const { oldAccountValues } = useContext<SettingsProps>(FormContext);

  const inputProps = [
    {
      inputId: 'first_name',
      labelText: 'First name',
      inputType: 'text',
      placeholder: oldAccountValues['first_name'],
      inputLength: 30,
    },
    {
      inputId: 'last_name',
      labelText: 'Last name',
      inputType: 'text',
      placeholder: oldAccountValues['last_name'],
      inputLength: 30,
    },
    {
      inputId: 'display_name',
      labelText: 'Display name',
      inputType: 'text',
      placeholder: oldAccountValues['display_name'],
      inputLength: 30,
    },
    {
      inputId: 'username',
      labelText: 'Username',
      inputType: 'text',
      placeholder: oldAccountValues['username'],
      inputLength: 30,
    },
    {
      inputId: 'email',
      labelText: 'Email',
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
      <CountriesAndCities labelText1="Country" labelText2="City" />
    </>
  );
}

function AccountTab() {
  const { updateField, currentAccoutValues } = useContext<SettingsProps>(FormContext);

  const handleImageError = (event: ChangeEvent<HTMLImageElement>) => {
    event.target.src = '/assets/images/gameProfiles/default_profile.png';
  };
  return (
    <>
      <div className={styles.picture}>
        <img
          id="profile_pic"
          src={`${currentAccoutValues['image_url'] ?? '/assets/images/gameProfiles/default_profile.png'}`}
          alt="Your profile picture"
          onError={handleImageError}
        />
        <label htmlFor="file_input" className="button quiet small">
          Change picture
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
                toast.warn('the file is not an image');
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
