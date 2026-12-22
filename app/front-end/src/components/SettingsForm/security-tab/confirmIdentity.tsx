import React, { FormEvent, useState } from 'react';
import Modal from 'react-bootstrap/Modal';

interface Props {
  /* With two-factor authentication on, the code is asked for instead of the password */
  withCode: boolean;
  /* Saves the changes. Resolves to false when the server refuses them. */
  onConfirm: (proof: { otp: string } | { current_password: string }) => Promise<boolean>;
  onClose: () => void;
}

/* Asks for proof before a change that could take the account away from its owner */
export default function ConfirmIdentity({ withCode, onConfirm, onClose }: Props) {
  const [value, setValue] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setIsBusy(true);
    const saved = await onConfirm(withCode ? { otp: value } : { current_password: value });
    setIsBusy(false);
    if (saved) onClose();
    else setValue('');
  };

  return (
    <Modal show onHide={onClose} centered aria-labelledby="confirm-title">
      <Modal.Header closeButton closeVariant="white">
        <Modal.Title id="confirm-title" as="h2" className="panel-title">
          Confirm it’s you
        </Modal.Title>
      </Modal.Header>
      <Modal.Body className="p-4">
        <form onSubmit={submit}>
          <div className="field mb-4">
            <label htmlFor="confirm-input">
              {withCode ? '6-digit code from your authenticator app' : 'Current password'}
            </label>
            <input
              key={withCode ? 'code' : 'password'}
              id="confirm-input"
              className="text-input"
              type={withCode ? 'text' : 'password'}
              inputMode={withCode ? 'numeric' : undefined}
              autoComplete={withCode ? 'one-time-code' : 'current-password'}
              maxLength={withCode ? 6 : 100}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              autoFocus
              required
            />
          </div>
          <button type="submit" className="button" disabled={isBusy}>
            Confirm and save
          </button>
        </form>
      </Modal.Body>
    </Modal>
  );
}
