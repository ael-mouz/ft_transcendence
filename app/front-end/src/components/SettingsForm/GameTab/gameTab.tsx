import styles from '@/app/settings/styles.module.css';
import React, { useContext, useEffect, useState } from 'react';
import { FormContext, SettingsProps } from '../form-components/formContext';
import { GetColorInput, GetListInput, GetInputRange, Props } from '../form-components/input';
import GameContainer from '@/components/PongGame/GameContainer';
import Cookies from 'js-cookie';

const convertHexColor = (hex: string): number => {
  const cleanedHex = hex.replace('#', '');
  return parseInt(cleanedHex, 16);
};

function GenerateInputFields() {
  const { updateField, currentAccoutValues, oldAccountValues } = useContext<SettingsProps>(FormContext);
  const [isDisabled, setIsDisabled] = useState<boolean>(false);

  const inputProps = [
    {
      inputId: 'table_color',
      labelText: 'Table color',
      value: currentAccoutValues['table_color'],
    },
    {
      inputId: 'ball_color',
      labelText: 'Ball color',
      value: currentAccoutValues['ball_color'],
    },
    {
      inputId: 'paddle_color',
      labelText: 'Paddle color',
      value: currentAccoutValues['paddle_color'],
    },
    {
      inputId: 'table_position',
      labelText: 'Camera',
      opt: ['default', 'horizantal', 'vertical'],
    },
  ];

  return (
    <>
      {inputProps.slice(0, 3).map(({ inputId, labelText, value }: Props) => (
        <GetColorInput
          key={inputId}
          inputType="color"
          inputId={inputId}
          labelText={labelText}
          value={value as string}
        />
      ))}
      <GetListInput
        labelText={inputProps[3].labelText}
        id={inputProps[3].inputId}
        opt={inputProps[3].opt}
        choosenPosition={currentAccoutValues['table_position'] as string}
      />
      <GetInputRange />
      <div className={styles.presets}>
        <button
          type="button"
          disabled={isDisabled}
          className="button quiet"
          onClick={() => {
            setIsDisabled(true);
            setTimeout(() => setIsDisabled(false), 3000);
            updateField(inputProps[0].inputId, '#161625');
            updateField(inputProps[1].inputId, '#ffffff');
            updateField(inputProps[2].inputId, '#ff4655');
          }}
        >
          Default colors
        </button>
        <button
          type="button"
          disabled={isDisabled}
          className="button quiet"
          onClick={() => {
            setIsDisabled(true);
            setTimeout(() => setIsDisabled(false), 3000);
            updateField(
              inputProps[0].inputId,
              (Cookies.get(inputProps[0].inputId) as string) ?? oldAccountValues[inputProps[0].inputId],
            );
            updateField(
              inputProps[1].inputId,
              (Cookies.get(inputProps[1].inputId) as string) ?? oldAccountValues[inputProps[1].inputId],
            );
            updateField(
              inputProps[2].inputId,
              (Cookies.get(inputProps[2].inputId) as string) ?? oldAccountValues[inputProps[2].inputId],
            );
          }}
        >
          Saved colors
        </button>
      </div>
    </>
  );
}

function GameTab() {
  const { updateField, currentAccoutValues } = useContext<SettingsProps>(FormContext);

  const [paddleColor, setPaddleColor] = useState<string>((currentAccoutValues['paddleColor'] as string) ?? '#ff4655');
  const [tableColor, setTableColor] = useState<string>((currentAccoutValues['tableColor'] as string) ?? '#161625');
  const [ballColor, setBallColor] = useState<string>((currentAccoutValues['ballColor'] as string) ?? '#ffffff');
  const [tableView, setTableView] = useState<string>((currentAccoutValues['current_table_view'] as string) ?? '6,8,0');

  useEffect(() => {
    setTableColor(currentAccoutValues['table_color'] as string);
  }, [currentAccoutValues['table_color']]);

  useEffect(() => {
    setBallColor(currentAccoutValues['ball_color'] as string);
  }, [currentAccoutValues['ball_color']]);

  useEffect(() => {
    setPaddleColor(currentAccoutValues['paddle_color'] as string);
  }, [currentAccoutValues['paddle_color']]);

  useEffect(() => {
    const pos = currentAccoutValues['table_position'] as string;
    const view = pos === 'default' ? 'pos_default' : pos === 'horizantal' ? 'pos_horizantal' : 'pos_vertical';
    let pos_v = Cookies.get(view) as string;
    if (!pos_v) {
      Cookies.set('pos_default', '6,8,0');
      Cookies.set('pos_horizantal', '0,10,0');
      Cookies.set('pos_vertical', '1,10,0');
      pos_v = Cookies.get(view) as string;
    }
    updateField('current_table_view', pos_v);
  }, [currentAccoutValues['table_position']]);

  useEffect(() => {
    setTableView(currentAccoutValues['current_table_view'] as string);
  }, [currentAccoutValues['current_table_view']]);

  return (
    <>
      <div className={styles.preview}>
        <GameContainer
          TableColor={convertHexColor(tableColor)}
          BallColor={convertHexColor(ballColor)}
          paddleColor={convertHexColor(paddleColor)}
          Gameposition_x={parseInt(tableView ? tableView.split(',')[0] : '6')}
          Gameposition_y={parseInt(tableView ? tableView.split(',')[1] : '8')}
          Gameposition_z={parseInt(tableView ? tableView.split(',')[2] : '0')}
        />
      </div>
      <div className={styles.fields}>
        <GenerateInputFields />
      </div>
    </>
  );
}

export default GameTab;
