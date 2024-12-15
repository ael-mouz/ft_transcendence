import { useContext } from 'react';
import styles from '@/components/SettingsForm/Settings.module.css';
import { t } from '@/lib/text';
import { FormContext, SettingsProps } from '../form-components/formContext';
import { GetCheckboxInput, GetInput } from '../form-components/input';

/** The password, for accounts that have one, and two-factor sign-in for everybody. */
export default function SecurityTab() {
  const { oldAccountValues } = useContext<SettingsProps>(FormContext);

  return (
    <div className={styles.fields}>
      {oldAccountValues.is_local ? (
        (['new_password', 'repeat_password'] as const).map((id) => (
          <GetInput key={id} inputType="password" inputId={id} labelText={t(`field.${id}`)} inputLength={100} />
        ))
      ) : (
        <p className={styles.note}>{t('settings.noPassword')}</p>
      )}
      <GetCheckboxInput inputType="checkbox" inputId="is_2fa_enabled" labelText={t('auth.twoFactor')} />
    </div>
  );
}
