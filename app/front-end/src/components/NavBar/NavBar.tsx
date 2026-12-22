'use client';
import React, { useState } from 'react';
import styles from './NavBar.module.css';

interface NavBarProps {
  options: string[];
  setChoosenTab?: React.Dispatch<React.SetStateAction<string>>;
}

const NavBar: React.FC<NavBarProps> = ({ options, setChoosenTab = (): void => {} }: NavBarProps) => {
  const [currentOption, setCurrentOption] = useState<string>(options[0]);

  return (
    <nav className={styles.tabs}>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === currentOption}
          onClick={() => {
            setChoosenTab(option);
            setCurrentOption(option);
          }}
        >
          {option}
        </button>
      ))}
    </nav>
  );
};

export default NavBar;
