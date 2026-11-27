import type { RefObject } from 'react';
import type Konva from 'konva';

import { getZoomScale } from '@/utils/zoom';

import useEventListener from './useEventListener';

type Props = {
  stageRef: RefObject<Konva.Stage | null>;
  isSelectionActiveRef: RefObject<boolean>;
  isEnabled: boolean;
};

const isSelectionModifier = (event: KeyboardEvent): boolean =>
  event.ctrlKey ||
  event.altKey ||
  event.key === 'Control' ||
  event.key === 'Alt';

export default function useMultiSelection({
  stageRef,
  isSelectionActiveRef,
  isEnabled,
}: Props): void {
  const exitSelectionMode = (): void => {
    const stage = stageRef.current;
    // The zoom may have changed while the modifier was held, so derive the
    // drag state from the current zoom instead of restoring a snapshot.
    stage?.draggable(getZoomScale(stage) > 1);
    isSelectionActiveRef.current = false;
  };

  useEventListener('keydown', (event) => {
    event.stopPropagation();
    if (!isEnabled || !isSelectionModifier(event)) {
      return;
    }
    stageRef.current?.draggable(false);
    isSelectionActiveRef.current = true;
  });
  useEventListener('keyup', (event) => {
    event.stopPropagation();
    if (!isSelectionActiveRef.current || !isSelectionModifier(event)) {
      return;
    }
    exitSelectionMode();
  });
  // The keyup is never received if the window loses focus while the
  // modifier is held (e.g. Alt+Tab).
  useEventListener('blur', () => {
    if (!isSelectionActiveRef.current) {
      return;
    }
    exitSelectionMode();
  });
}
