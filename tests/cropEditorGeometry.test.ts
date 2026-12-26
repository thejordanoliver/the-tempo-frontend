import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateCropRect,
  initialCropTransform,
  transformCrop,
} from "../utils/ui/cropGeometry";

test("rotating a wide banner keeps all four crop corners inside the photo", () => {
  const frame = { width: 400, height: 80 };
  const image = { width: 400, height: 100 };
  const transform = transformCrop(frame, image, initialCropTransform, {
    anchor: { x: 35, y: -10 },
    translation: { x: 250, y: -100 },
    rotationDelta: Math.PI / 2,
    zoomFactor: 0.7,
  });

  assert.equal(transform.zoom, 1);
  assert.ok(Math.abs(transform.scale - 4) < 1e-9);
  for (const x of [-frame.width / 2, frame.width / 2]) {
    for (const y of [-frame.height / 2, frame.height / 2]) {
      const dx = x - transform.offset.x;
      const dy = y - transform.offset.y;
      const localX =
        dx * Math.cos(transform.rotation) + dy * Math.sin(transform.rotation);
      const localY =
        -dx * Math.sin(transform.rotation) + dy * Math.cos(transform.rotation);
      assert.ok(Math.abs(localX) <= (image.width * transform.scale) / 2 + 1e-9);
      assert.ok(
        Math.abs(localY) <= (image.height * transform.scale) / 2 + 1e-9,
      );
    }
  }
});

test("a simultaneous pinch and twist keeps the image anchored to the gesture", () => {
  const frame = { width: 100, height: 100 };
  const image = { width: 200, height: 200 };
  const transform = transformCrop(
    frame,
    image,
    { offset: { x: 20, y: 10 }, rotation: 0, scale: 1.2, zoom: 1.2 },
    {
      anchor: { x: 10, y: 10 },
      translation: { x: 5, y: -2 },
      rotationDelta: Math.PI / 2,
      zoomFactor: 1.25,
    },
  );

  assert.ok(Math.abs(transform.offset.x - 15) < 1e-9);
  assert.ok(Math.abs(transform.offset.y - 20.5) < 1e-9);
  assert.equal(transform.scale, 1.5);
});

test("export maps the on-screen offset to the actual rotated bitmap", () => {
  assert.deepEqual(
    calculateCropRect(
      { width: 150, height: 150 },
      { width: 400, height: 300 },
      { width: 800, height: 600 },
      { width: 600, height: 800 },
      { offset: { x: 10, y: -20 }, rotation: Math.PI / 2, scale: 2, zoom: 2 },
    ),
    { originX: 215, originY: 345, width: 150, height: 150 },
  );
});
