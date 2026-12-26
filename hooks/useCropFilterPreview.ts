import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { useEffect, useState } from "react";
import {
  createCropFilterPreview,
  readCropPng,
  releaseCropPreview,
  type CropFilter,
} from "utils/ui/cropFilters";
import type { Size } from "utils/ui/cropGeometry";

const MAX_PREVIEW_EDGE = 1440;

type PreviewSource = {
  imageUri: string;
  imageSize: Size;
  raster: { uri: string; size: Size; bytes: Uint8Array } | null;
  presets: Map<string, string>;
};

export function useCropFilterPreview(
  imageUri: string,
  imageSize: Size | null,
  enabled: boolean,
  filter: CropFilter,
) {
  const [source, setSource] = useState<PreviewSource>();
  const [preview, setPreview] = useState<{
    source: PreviewSource;
    name: string;
    uri: string | null;
  }>();

  useEffect(() => {
    if (!enabled || !imageSize) return;
    const { width, height } = imageSize;
    const presets = new Map<string, string>();
    let cancelled = false;
    let sourceUri: string | undefined;

    const prepareSource = async () => {
      const context = ImageManipulator.manipulate(imageUri);
      try {
        if (Math.max(width, height) > MAX_PREVIEW_EDGE) {
          context.resize(
            width >= height
              ? { width: MAX_PREVIEW_EDGE }
              : { height: MAX_PREVIEW_EDGE },
          );
        }
        const image = await context.renderAsync();
        try {
          if (cancelled) return;
          const result = await image.saveAsync({ format: SaveFormat.PNG });
          if (cancelled) {
            releaseCropPreview(result.uri);
            return;
          }
          sourceUri = result.uri;
          const bytes = await readCropPng(result.uri);
          if (!cancelled) {
            setSource({
              imageUri,
              imageSize,
              raster: {
                uri: result.uri,
                size: { width: result.width, height: result.height },
                bytes,
              },
              presets,
            });
          }
        } finally {
          image.release();
        }
      } catch {
        if (!cancelled)
          setSource({ imageUri, imageSize, raster: null, presets });
      } finally {
        context.release();
      }
    };

    void prepareSource();
    return () => {
      cancelled = true;
      if (sourceUri) releaseCropPreview(sourceUri);
      for (const uri of presets.values()) releaseCropPreview(uri);
    };
  }, [enabled, imageSize, imageUri]);

  const activeSource =
    enabled && source?.imageUri === imageUri && source.imageSize === imageSize
      ? source
      : undefined;

  useEffect(() => {
    const raster = activeSource?.raster;
    const { matrix, name } = filter;
    if (!activeSource || !raster || !matrix) return;
    let cancelled = false;

    const updatePreview = async () => {
      const cached = activeSource.presets.get(name);
      try {
        const uri =
          cached ?? (await createCropFilterPreview(raster.bytes, matrix));
        if (cancelled) {
          if (!cached) releaseCropPreview(uri);
          return;
        }
        activeSource.presets.set(name, uri);
        setPreview({ source: activeSource, name, uri });
      } catch {
        if (!cancelled) setPreview({ source: activeSource, name, uri: null });
      }
    };

    void updatePreview();
    return () => {
      cancelled = true;
    };
  }, [activeSource, filter]);

  const latest =
    preview && preview.source === activeSource ? preview : undefined;
  const current = latest?.name === filter.name ? latest : undefined;

  return {
    uri: filter.matrix ? (latest?.uri ?? undefined) : undefined,
    raster: activeSource?.raster,
    pending: !!filter.matrix && activeSource?.raster !== null && !current,
    failed:
      !!filter.matrix &&
      (activeSource?.raster === null || current?.uri === null),
  };
}
