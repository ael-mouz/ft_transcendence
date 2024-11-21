'use client';

import { IoLanguage } from 'react-icons/io5';
import { changeLanguage, languageIds, languages } from '@/lib/languages';
import { currentLanguage, t } from '@/lib/text';
import styles from './LanguageSwitch.module.css';

interface Props {
  className?: string;
  iconClassName?: string;
  labelClassName?: string;
}

/** Shows the language in use, and opens the list of the others. */
export default function LanguageSwitch({ className = '', iconClassName, labelClassName }: Props) {
  const language = currentLanguage();

  return (
    <label className={`${styles.switch} ${className}`} title={t('language.label')}>
      <IoLanguage className={iconClassName} aria-hidden />
      <span className={labelClassName} aria-hidden>
        {languages[language].name}
      </span>
      <select
        aria-label={t('language.label')}
        value={language}
        onChange={(event) => changeLanguage(event.target.value)}
      >
        {languageIds.map((id) => (
          <option key={id} value={id} lang={id}>
            {languages[id].name}
          </option>
        ))}
      </select>
    </label>
  );
}
