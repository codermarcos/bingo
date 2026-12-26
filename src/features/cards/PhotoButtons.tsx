import { type ChangeEvent, useRef } from 'react';

interface Props {
  disabled: boolean;
  onPhotos: (files: File[]) => void;
  onType: () => void;
}

export function PhotoButtons({ disabled, onPhotos, onType }: Props) {
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);

  const handleFiles = ({ target }: ChangeEvent<HTMLInputElement>) => {
    const files = [...(target.files ?? [])];
    target.value = ''; // Permite escolher a mesma foto outra vez.
    if (files.length > 0) onPhotos(files);
  };

  const shared = { type: 'file', accept: 'image/*', hidden: true, onChange: handleFiles };
  return (
    <div className="buttons">
      <button type="button" className="primary" disabled={disabled} onClick={() => camera.current?.click()}>
        Tirar foto
      </button>
      <button type="button" disabled={disabled} onClick={() => gallery.current?.click()}>
        Escolher fotos
      </button>
      <button type="button" disabled={disabled} onClick={onType}>
        Digitar
      </button>
      <input ref={camera} {...shared} capture="environment" data-testid="camera" />
      <input ref={gallery} {...shared} multiple data-testid="galeria" />
    </div>
  );
}
