import { useTranslation } from 'react-i18next';
import type { CSSProperties } from 'react';

type DialogHeaderProps = Readonly<{
  title: string;
  eyebrow?: string;
  cellColor?: string;
  onClose?: () => void;
}>;

export function DialogHeader({ title, eyebrow, cellColor, onClose }: DialogHeaderProps) {
  const { t } = useTranslation('common');
  const titleElement = <h2 id="dialogTitle">{title}</h2>;
  return <div className={cellColor ? 'head prophead' : 'head'}
    style={cellColor ? { '--c': cellColor } as CSSProperties : undefined}>
    {eyebrow ? <div><div className="eyebrow">{eyebrow}</div>{titleElement}</div> : titleElement}
    {onClose && <button type="button" className="close" id="closeDialog" aria-label={t('close')} onClick={onClose}>×</button>}
  </div>;
}
