import type { Dock } from '../types/config'
export function mountDock(
  host: HTMLElement,
  config: Dock,
  icons: Record<string, string>,
  preview?: boolean,
  entrance?: boolean,
): { replay(): void; wake(): void; destroy(): void }
