export function getInitialPetPosition(
  viewportWidth: number,
  viewportHeight: number,
  petWidth: number,
  petHeight: number,
  navBottom: number,
  edgeGap = 10,
): { x: number; y: number } {
  const maxX = Math.max(edgeGap, viewportWidth - petWidth - edgeGap);
  const maxY = Math.max(edgeGap, viewportHeight - petHeight - edgeGap);
  const minY = Math.min(maxY, Math.max(0, navBottom) + edgeGap);
  return {
    x: Math.min(Math.max(viewportWidth - petWidth - 20, edgeGap), maxX),
    y: Math.min(Math.max(viewportHeight - petHeight - 22, minY), maxY),
  };
}

export type PetRect = {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
};

export type PetMenuPlacement = {
  left: number;
  top?: number;
  bottom?: number;
  width: number;
  maxHeight: number;
};

export function getPetMenuPlacement(
  rect: PetRect,
  viewportWidth: number,
  viewportHeight: number,
  gap = 10,
  edgeGap = 8,
): PetMenuPlacement {
  const width = Math.min(216, Math.max(0, viewportWidth - edgeGap * 2));
  const fullHeight = Math.min(380, Math.max(120, viewportHeight - edgeGap * 2));
  const availableLeft = rect.left >= width + gap + edgeGap;
  const availableRight = viewportWidth - rect.right >= width + gap + edgeGap;

  if (availableLeft || availableRight) {
    const left = availableLeft ? rect.left - width - gap : rect.right + gap;
    const top = Math.max(edgeGap, Math.min(rect.top, viewportHeight - fullHeight - edgeGap));
    return {
      left: left - rect.left,
      top: top - rect.top,
      width,
      maxHeight: fullHeight,
    };
  }

  const maxLeft = Math.max(edgeGap, viewportWidth - width - edgeGap);
  const left = Math.min(Math.max(rect.left + rect.width / 2 - width / 2, edgeGap), maxLeft);
  const spaceAbove = Math.max(0, rect.top - gap - edgeGap);
  const spaceBelow = Math.max(0, viewportHeight - rect.bottom - gap - edgeGap);

  if (spaceAbove >= spaceBelow) {
    return {
      left: left - rect.left,
      bottom: rect.height + gap,
      width,
      maxHeight: Math.min(380, spaceAbove),
    };
  }

  return {
    left: left - rect.left,
    top: rect.height + gap,
    width,
    maxHeight: Math.min(380, spaceBelow),
  };
}
