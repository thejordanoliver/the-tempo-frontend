export type Point = { x: number; y: number };
export type Size = { width: number; height: number };

export type CropTransform = {
  offset: Point;
  rotation: number;
  scale: number;
  zoom: number;
};

export const initialCropTransform: CropTransform = {
  offset: { x: 0, y: 0 },
  rotation: 0,
  scale: 1,
  zoom: 1,
};

export const MAX_CROP_ZOOM = 4;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function rotate(point: Point, cosine: number, sine: number): Point {
  return {
    x: point.x * cosine - point.y * sine,
    y: point.x * sine + point.y * cosine,
  };
}

export function transformCrop(
  frame: Size,
  image: Size,
  start: CropTransform,
  gesture: {
    anchor: Point;
    translation: Point;
    rotationDelta: number;
    zoomFactor: number;
  },
): CropTransform {
  const { anchor, translation, rotationDelta, zoomFactor } = gesture;
  const angle = start.rotation + rotationDelta;
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);

  // Project the crop frame onto the photo's own axes to keep every corner covered.
  const localWidth =
    frame.width * Math.abs(cosine) + frame.height * Math.abs(sine);
  const localHeight =
    frame.width * Math.abs(sine) + frame.height * Math.abs(cosine);
  const minScale = Math.max(
    1,
    localWidth / image.width,
    localHeight / image.height,
  );
  const zoom = clamp(start.zoom * zoomFactor, 1, MAX_CROP_ZOOM);
  const scale = minScale * zoom;

  // Keep the image under the gesture's midpoint while the fingers move and twist.
  const centerFromAnchor = rotate(
    { x: start.offset.x - anchor.x, y: start.offset.y - anchor.y },
    Math.cos(rotationDelta),
    Math.sin(rotationDelta),
  );
  const scaleRatio = scale / start.scale;
  const offset = {
    x: anchor.x + translation.x + centerFromAnchor.x * scaleRatio,
    y: anchor.y + translation.y + centerFromAnchor.y * scaleRatio,
  };
  const localOffset = rotate(offset, cosine, -sine);
  const maxX = Math.max(0, (image.width * scale - localWidth) / 2);
  const maxY = Math.max(0, (image.height * scale - localHeight) / 2);
  return {
    offset: rotate(
      {
        x: clamp(localOffset.x, -maxX, maxX),
        y: clamp(localOffset.y, -maxY, maxY),
      },
      cosine,
      sine,
    ),
    rotation: Math.atan2(sine, cosine),
    scale,
    zoom,
  };
}

export function calculateCropRect(
  frame: Size,
  displayedImage: Size,
  source: Size,
  rotatedSource: Size,
  transform: CropTransform,
) {
  // The preview and the rotated bitmap have the same center. Only the bitmap
  // expands to include the rotated image's bounds.
  const pixelsPerPoint = source.width / displayedImage.width / transform.scale;
  const exactWidth = frame.width * pixelsPerPoint;
  const exactHeight = frame.height * pixelsPerPoint;
  const width = clamp(Math.round(exactWidth), 1, rotatedSource.width);
  const height = clamp(Math.round(exactHeight), 1, rotatedSource.height);

  return {
    originX: clamp(
      Math.round(
        (rotatedSource.width - exactWidth) / 2 -
          transform.offset.x * pixelsPerPoint,
      ),
      0,
      rotatedSource.width - width,
    ),
    originY: clamp(
      Math.round(
        (rotatedSource.height - exactHeight) / 2 -
          transform.offset.y * pixelsPerPoint,
      ),
      0,
      rotatedSource.height - height,
    ),
    width,
    height,
  };
}
