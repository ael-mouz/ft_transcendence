import styles from '@/app/(app)/settings/styles.module.css';
import { useContext } from 'react';
import { FormContext, SettingsProps } from '../form-components/formContext';
import { GetInput, GetCheckboxInput, Props } from '../form-components/input';
import { t } from '@/lib/text';

function GenerateInputFields() {
  const { oldAccountValues } = useContext<SettingsProps>(FormContext);

  const inputProps = [
    {
      inputId: 'new_password',
      labelText: t('field.new_password'),
      inputType: 'password',
      inputLength: 100,
    },
    {
      inputId: 'repeat_password',
      labelText: t('field.repeat_password'),
      inputType: 'password',
      inputLength: 100,
    },
    {
      inputType: 'checkbox',
      inputId: 'is_2fa_enabled',
      labelText: t('auth.twoFactor'),
      placeholder: oldAccountValues['is_2fa_enabled'],
    },
  ];

  return (
    <>
      {inputProps.slice(0, 2).map(({ inputId, labelText, placeholder, inputLength, inputType }: Props) => (
        <GetInput
          key={inputId}
          inputType={inputType}
          inputId={inputId}
          labelText={labelText}
          placeholder={placeholder}
          inputLength={inputLength}
        />
      ))}
      <GetCheckboxInput
        inputType={inputProps[2].inputType}
        inputId={inputProps[2].inputId}
        labelText={inputProps[2].labelText}
      />
    </>
  );
}

function SecurityTab() {
  return (
    <div className={`${styles.fields} ${styles.wide}`}>
      <GenerateInputFields />
    </div>
  );
}

export default SecurityTab;
