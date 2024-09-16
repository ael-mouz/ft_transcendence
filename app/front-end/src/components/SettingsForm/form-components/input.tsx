import { FormContext, SettingsProps } from './formContext';
import React, { ChangeEvent, useContext, useState, useEffect } from 'react';
import styles from '@/app/settings/styles.module.css';
import Cookies from 'js-cookie';
import { IoEye, IoEyeOff } from 'react-icons/io5';
import TwoFa from '@/components/twoFa';
import { serverUnreachable } from '@/utils/notify';
import showErrors from '@/utils/showErrors';

interface Props {
  inputType?: string;
  placeholder?: string | boolean;
  className?: string;
  inputClassName?: string;
  inputId?: string;
  labelText?: string;
  labelClass?: string;
  value?: string | boolean;
  inputLength?: number;
  index?: number;
  setValues?: (e: ChangeEvent<HTMLInputElement>) => void;
}

interface ListInputProps {
  className?: string;
  labelText?: string;
  id?: string;
  opt?: string[];
  choosenPosition?: string;
}

function GetListInput({ labelText = '', id = '', opt = [], choosenPosition = '' }: ListInputProps) {
  const { updateField } = useContext<SettingsProps>(FormContext);
  const [isDisabled, setIsDisabled] = useState<boolean>(false);

  return (
    <div className="field">
      <label htmlFor={id}>{labelText}</label>
      <select
        className="text-input"
        name="tournaments"
        disabled={isDisabled}
        id={id}
        value={choosenPosition}
        onChange={(e: ChangeEvent<HTMLSelectElement>) => {
          setIsDisabled(true);
          setTimeout(() => setIsDisabled(false), 3000);
          updateField(id, e.target.value);
        }}
      >
        {opt.map((val) => (
          <option key={val} value={val}>
            {val === 'horizantal' ? 'Horizontal' : val.charAt(0).toUpperCase() + val.slice(1)}
          </option>
        ))}
      </select>
    </div>
  );
}

function GetCheckboxInput({ inputType = 'text', inputId = '', labelText = '' }: Props) {
  const { oldAccountValues, updateField } = useContext<SettingsProps>(FormContext);
  const [isChecked, setIsChecked] = useState<boolean>(Boolean(oldAccountValues[inputId]));
  const [passOTP, setPassOTP] = useState<boolean>(Boolean(oldAccountValues[inputId]));
  const [twoFaData, setTwoFaData] = useState<{ value: string } | null>(null);

  const fetchData = async (isChk: boolean) => {
    if (isChk && !Boolean(oldAccountValues[inputId])) {
      try {
        const access = Cookies.get('access');
        const csrftoken = Cookies.get('csrftoken') || '';
        const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_HOST}/api/control-2fa`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${access}`, 'X-CSRFToken': csrftoken },
        });

        const data = await response.json();
        if (response.ok) {
          setTwoFaData({ value: data.url });
        } else {
          setIsChecked(false);
          showErrors(data);
        }
      } catch (error) {
        setIsChecked(false);
        serverUnreachable();
      }
    } else {
      updateField(inputId, isChk);
      if (!isChk) setPassOTP(false);
      setTwoFaData(null);
    }
  };

  /* Called when the code is confirmed, or when the window is closed without one */
  const handleOTP = (passed: boolean) => {
    setPassOTP(passed);
    setIsChecked(passed);
    setTwoFaData(null);
  };

  useEffect(() => {
    setIsChecked(passOTP);
    updateField(inputId, passOTP);
  }, [passOTP]);

  return (
    <div className={styles.toggleRow}>
      {twoFaData && <TwoFa value={twoFaData.value} qr={true} setPassOTP={handleOTP} />}
      <div>
        <label htmlFor={inputId}>{labelText}</label>
        <p>Ask for a code from your authenticator app each time you sign in.</p>
      </div>
      <input
        type={inputType}
        className={styles.toggle}
        id={inputId}
        data-testid={inputId}
        checked={isChecked}
        onChange={() => {
          fetchData(!isChecked);
          setIsChecked(!isChecked);
        }}
      />
    </div>
  );
}

function GetColorInput({ inputType = 'text', inputId = '', labelText = '', value = '' }: Props) {
  const { updateField, oldAccountValues } = useContext<SettingsProps>(FormContext);
  const [colorToPreview, setcolorToPreview] = useState<string>('');
  const [isDisabled, setIsDisabled] = useState<boolean>(false);

  return (
    <div className="field">
      <label htmlFor={inputId}>{labelText}</label>
      <div className={styles.colorRow}>
        <input
          type={inputType}
          value={colorToPreview || (value as string) || '#000000'}
          className={styles.color}
          id={inputId}
          onChange={(e: ChangeEvent<HTMLInputElement>) => setcolorToPreview(e.target.value)}
        />
        <button
          type="button"
          disabled={isDisabled}
          className="button quiet"
          onClick={() => {
            setIsDisabled(true);
            setTimeout(() => setIsDisabled(false), 3000);
            colorToPreview && updateField(inputId, colorToPreview);
          }}
        >
          Preview
        </button>
        <button
          type="button"
          disabled={isDisabled}
          className="button quiet"
          onClick={() => {
            setIsDisabled(true);
            setTimeout(() => setIsDisabled(false), 3000);
            let color: string | undefined = Cookies.get(inputId);
            if (!color) {
              Cookies.set('table_color', oldAccountValues['table_color'] as string);
              Cookies.set('ball_color', oldAccountValues['ball_color'] as string);
              Cookies.set('paddle_color', oldAccountValues['paddle_color'] as string);
              color = Cookies.get(inputId);
            }
            colorToPreview && updateField(inputId, color as string);
            setcolorToPreview('');
          }}
        >
          Reset
        </button>
      </div>
    </div>
  );
}

function GetInputRange() {
  const { updateField, currentAccoutValues } = useContext<SettingsProps>(FormContext);

  return (
    <div className="field">
      <label htmlFor="myRange">Ball speed</label>
      <input
        type="range"
        min="0"
        max="2"
        step="1"
        value={currentAccoutValues['game_difficulty'] as string}
        className="range"
        onChange={(e: ChangeEvent<HTMLInputElement>) => {
          updateField('game_difficulty', e.target.value);
        }}
        id="myRange"
      />
      <div className="range-labels">
        <span>Slow</span>
        <span>Medium</span>
        <span>Fast</span>
      </div>
    </div>
  );
}

function GetInput({ inputType = 'text', placeholder = '', inputId = '', labelText = '', inputLength }: Props) {
  const { updateField, currentAccoutValues, oldAccountValues } = useContext<SettingsProps>(FormContext);
  const [isPasswordHidden, setIsPasswordHidden] = useState<boolean>(true);
  const [isRepeatHidden, setIsRepeatHidden] = useState<boolean>(true);
  const [inputTogglePassType, setInputTogglePassType] = useState<string>('password');
  const [inputToggleRepeatType, setInputToggleRepeatType] = useState<string>('password');

  const showPassword = (inputId: string) => {
    const elem = document.getElementById(inputId) as HTMLInputElement;
    if (elem) {
      if (inputId === 'new_password') {
        isPasswordHidden ? (elem.type = 'text') : (elem.type = 'password');
        setInputTogglePassType(elem.type);
        setIsPasswordHidden(!isPasswordHidden);
      } else {
        isRepeatHidden ? (elem.type = 'text') : (elem.type = 'password');
        setInputToggleRepeatType(elem.type);
        setIsRepeatHidden(!isRepeatHidden);
      }
    }
  };

  const isPassword = inputId === 'new_password' || inputId === 'repeat_password';
  const isHidden = inputId === 'new_password' ? isPasswordHidden : isRepeatHidden;

  return (
    <div className="field">
      <label htmlFor={inputId}>{labelText}</label>
      <div className={styles.inputWrap}>
        <input
          type={
            inputId === 'new_password'
              ? inputTogglePassType
              : inputId === 'repeat_password'
                ? inputToggleRepeatType
                : inputType
          }
          key={inputType === 'password' ? inputId : (oldAccountValues[inputId] as string)}
          {...(inputType === 'password'
            ? { value: (currentAccoutValues[inputId] as string) ?? '' }
            : { defaultValue: currentAccoutValues[inputId] as string, placeholder: placeholder as string })}
          className="text-input"
          id={inputId}
          maxLength={inputLength}
          autoComplete="off"
          onChange={(e: ChangeEvent<HTMLInputElement>) => updateField(inputId, e.target.value)}
        />
        {isPassword && (
          <button
            type="button"
            className={`icon-button ${styles.reveal}`}
            aria-label={isHidden ? 'Show password' : 'Hide password'}
            onClick={() => showPassword(inputId)}
          >
            {isHidden ? <IoEyeOff /> : <IoEye />}
          </button>
        )}
      </div>
    </div>
  );
}

export type { Props as Props };
export { GetCheckboxInput, GetInput, GetListInput, GetColorInput, GetInputRange };
