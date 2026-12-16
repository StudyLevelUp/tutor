'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';
import { checkFile, maxMegabytes, type FileKind } from './files';

/** Checks a picked file; returns the translated reason it can't be used, or null. */
export function useFileCheck(): (file: File, kind: FileKind) => string | null {
  const t = useTranslations('upload');
  return useCallback(
    (file, kind) => {
      const problem = checkFile(file, kind);
      if (problem === null) return null;
      if (problem === 'size') return t(`tooLarge.${kind}`, { max: maxMegabytes(kind) });
      if (problem === 'empty') return t('empty');
      return t(`wrongType.${kind}`);
    },
    [t],
  );
}
