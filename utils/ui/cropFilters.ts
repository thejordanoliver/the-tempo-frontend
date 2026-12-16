import { File, Paths } from "expo-file-system";
import { convertIndexedToRgb, decode, encode } from "fast-png";
import { Platform } from "react-native";

type ColorRow = readonly [
  red: number,
  green: number,
  blue: number,
  bias: number,
];
export type CropColorMatrix = readonly [ColorRow, ColorRow, ColorRow];

export type CropFilter = {
  name: string;
  matrix: CropColorMatrix | null;
};

const luma = [0.2126, 0.7152, 0.0722, 0] as const;

export const cropFilters = [
  { name: "Original", matrix: null },
  {
    name: "Vivid",
    matrix: [
      [1.28, -0.21, -0.02, -0.02],
      [-0.06, 1.13, -0.02, -0.02],
      [-0.06, -0.21, 1.32, -0.02],
    ],
  },
  {
    name: "Warm",
    matrix: [
      [1.08, 0.045, 0, 0.014],
      [0.012, 1.02, 0, 0.006],
      [0, 0.035, 0.87, 0],
    ],
  },
  {
    name: "Cool",
    matrix: [
      [0.89, 0.025, 0, 0.006],
      [0, 1.02, 0.018, 0.006],
      [0, 0.04, 1.08, 0.022],
    ],
  },
  {
    name: "Fade",
    matrix: [
      [0.76, 0.12, 0.01, 0.09],
      [0.035, 0.85, 0.01, 0.075],
      [0.035, 0.12, 0.72, 0.065],
    ],
  },
  { name: "Mono", matrix: [luma, luma, luma] },
] as const satisfies readonly CropFilter[];

export function encodeFilteredCrop(png: Uint8Array, matrix: CropColorMatrix) {
  const decoded = decode(png);
  const { width, height, palette, transparency } = decoded;
  const channels = palette ? palette[0].length : decoded.channels;
  const depth = palette ? 8 : decoded.depth;
  const data = palette ? convertIndexedToRgb(decoded) : decoded.data;
  const gray = channels <= 2;
  const hasAlpha = channels === 2 || channels === 4 || !!transparency;
  const outputChannels = hasAlpha ? 4 : 3;
  const output = new Uint8ClampedArray(width * height * outputChannels);
  const maxSample = (1 << depth) - 1;
  const toByte = 255 / maxSample;
  const packedRowLength = Math.ceil((width * depth) / 8);
  const [[rr, rg, rb, rBias], [gr, gg, gb, gBias], [br, bg, bb, bBias]] =
    matrix;

  for (
    let input = 0, pixel = 0;
    pixel < output.length;
    input += channels, pixel += outputChannels
  ) {
    // Low-depth grayscale PNGs pack several samples into each byte.
    const bit = (input % width) * depth;
    const red =
      depth < 8
        ? (data[
            Math.floor(input / width) * packedRowLength + Math.floor(bit / 8)
          ] >>
            (8 - depth - (bit % 8))) &
          maxSample
        : data[input];
    const green = gray ? red : data[input + 1];
    const blue = gray ? red : data[input + 2];
    output[pixel] = (rr * red + rg * green + rb * blue) * toByte + rBias * 255;
    output[pixel + 1] =
      (gr * red + gg * green + gb * blue) * toByte + gBias * 255;
    output[pixel + 2] =
      (br * red + bg * green + bb * blue) * toByte + bBias * 255;

    if (hasAlpha) {
      const transparent =
        transparency?.[0] === red &&
        (gray || (transparency[1] === green && transparency[2] === blue));
      output[pixel + 3] =
        channels === 2 || channels === 4
          ? data[input + channels - 1] * toByte
          : transparent
            ? 0
            : 255;
    }
  }

  return encode(
    { width, height, data: output, channels: outputChannels },
    { zlib: { level: 3 } },
  );
}

export async function readCropPng(uri: string) {
  if (Platform.OS === "web") {
    const response = await fetch(uri);
    return new Uint8Array(await response.arrayBuffer());
  }
  return new File(uri).bytes();
}

let nextPreviewId = 0;

async function writeCropPng(bytes: Uint8Array, uri?: string) {
  if (Platform.OS === "web") {
    return URL.createObjectURL(
      new Blob([new Uint8Array(bytes)], { type: "image/png" }),
    );
  }

  const file = uri
    ? new File(uri)
    : new File(
        Paths.cache,
        `tempo-filter-${Date.now()}-${nextPreviewId++}.png`,
      );
  try {
    await file.write(bytes);
    return file.uri;
  } catch (error) {
    if (!uri) releaseCropPreview(file.uri);
    throw error;
  }
}

export function createCropFilterPreview(
  png: Uint8Array,
  matrix: CropColorMatrix,
) {
  return writeCropPng(encodeFilteredCrop(png, matrix));
}

export async function saveCropFilter(uri: string, matrix: CropColorMatrix) {
  const png = await readCropPng(uri);
  // The editor passes a new temporary crop, so the native file can be reused.
  return writeCropPng(encodeFilteredCrop(png, matrix), uri);
}

export function releaseCropPreview(uri: string) {
  if (Platform.OS === "web") {
    if (uri.startsWith("blob:")) URL.revokeObjectURL(uri);
  } else {
    try {
      new File(uri).delete();
    } catch {
      // Expo can also evict these temporary images from its cache.
    }
  }
}
