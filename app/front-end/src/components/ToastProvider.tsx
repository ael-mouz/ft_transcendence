'use client';

import React from 'react';
import { ToastContainer, TypeOptions } from 'react-toastify';
import { IoAlertCircle, IoCheckmarkCircle, IoClose, IoInformationCircle, IoWarning } from 'react-icons/io5';

const icons: Record<TypeOptions, React.ReactNode> = {
  success: <IoCheckmarkCircle />,
  error: <IoAlertCircle />,
  warning: <IoWarning />,
  info: <IoInformationCircle />,
  default: <IoInformationCircle />,
};

function ToastProvider({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ToastContainer
        position="top-right"
        autoClose={5000}
        limit={4}
        theme="dark"
        icon={({ type }) => icons[type]}
        closeButton={({ closeToast }) => (
          <button type="button" className="toast-close" aria-label="Close" onClick={closeToast}>
            <IoClose />
          </button>
        )}
      />
      {children}
    </>
  );
}

export default ToastProvider;
