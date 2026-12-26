import { useEffect, useState } from 'react';

const CONFIRM_WINDOW_MS = 3000;

interface Props {
  label: string;
  onConfirm: () => void;
  disabled?: boolean;
}

/** Botão que pede um segundo toque, para não apagar nada sem querer. */
export function ConfirmButton({ label, onConfirm, disabled = false }: Props) {
  const [isArmed, setIsArmed] = useState(false);

  useEffect(() => {
    if (!isArmed) return undefined;
    const timer = setTimeout(() => {
      setIsArmed(false);
    }, CONFIRM_WINDOW_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [isArmed]);

  const handleClick = () => {
    setIsArmed(!isArmed);
    if (isArmed) onConfirm();
  };

  return (
    <button type="button" onClick={handleClick} disabled={disabled}>
      {isArmed ? 'Confirmar?' : label}
    </button>
  );
}
