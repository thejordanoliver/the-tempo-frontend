import { Ionicons } from "@expo/vector-icons";
import {
  ImageManipulator,
  SaveFormat,
  type ImageRef,
} from "expo-image-manipulator";
import { useEffect, useState } from "react";
import { Image, Pressable, ScrollView, Text, View } from "react-native";
import { cropEditorModalStyles } from "styles/ModalsStyles/CropEditorModalStyles";
import {
  createCropFilterPreview,
  cropFilters,
  readCropPng,
  releaseCropPreview,
  type CropFilter,
} from "utils/ui/cropFilters";
import type { Size } from "utils/ui/cropGeometry";

const THUMBNAIL_SIZE = 148;
const TILE_SIZE = 64;

export default function CropEditorFilters({
  imageUri,
  imageSize,
  selected,
  disabled,
  iconColor,
  styles,
  onSelect,
}: {
  imageUri: string | undefined;
  imageSize: Size | undefined;
  selected: CropFilter;
  disabled: boolean;
  iconColor: string;
  styles: ReturnType<typeof cropEditorModalStyles>;
  onSelect: (filter: CropFilter) => void;
}) {
  const [thumbnails, setThumbnails] = useState<{
    source: string;
    files: Map<string, string>;
  }>();

  useEffect(() => {
    if (!imageUri || !imageSize) return;
    const side = Math.min(imageSize.width, imageSize.height);
    const context = ImageManipulator.manipulate(imageUri);
    let cancelled = false;
    const files = new Map<string, string>();
    let image: ImageRef | undefined;

    const prepareThumbnails = async () => {
      try {
        image = await context
          .crop({
            originX: Math.floor((imageSize.width - side) / 2),
            originY: Math.floor((imageSize.height - side) / 2),
            width: side,
            height: side,
          })
          .resize({ width: THUMBNAIL_SIZE, height: THUMBNAIL_SIZE })
          .renderAsync();
        if (cancelled) return;
        const result = await image.saveAsync({ format: SaveFormat.PNG });
        if (cancelled) {
          releaseCropPreview(result.uri);
          return;
        }
        files.set(cropFilters[0].name, result.uri);
        const bytes = await readCropPng(result.uri);
        await Promise.all(
          cropFilters.map(async ({ name, matrix }) => {
            if (cancelled || !matrix) return;
            try {
              const uri = await createCropFilterPreview(bytes, matrix);
              if (cancelled) releaseCropPreview(uri);
              else files.set(name, uri);
            } catch {
              // Keep that preset selectable if its thumbnail is unavailable.
            }
          }),
        );
        if (!cancelled) setThumbnails({ source: imageUri, files });
      } catch {
        // Preset selection is still available if the thumbnails fail.
      } finally {
        image?.release();
        context.release();
      }
    };

    void prepareThumbnails();
    return () => {
      cancelled = true;
      for (const uri of files.values()) releaseCropPreview(uri);
    };
  }, [imageSize, imageUri]);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.filterStrip}
      contentContainerStyle={styles.filterStripContent}
    >
      {cropFilters.map((filter) => {
        const active = selected.name === filter.name;
        const uri =
          thumbnails?.source === imageUri
            ? thumbnails?.files.get(filter.name)
            : undefined;
        return (
          <Pressable
            key={filter.name}
            accessibilityRole="button"
            aria-pressed={active}
            accessibilityState={{ selected: active, disabled }}
            disabled={disabled}
            onPress={() => onSelect(filter)}
            style={({ pressed }) => [
              styles.filterOption,
              pressed && styles.pressed,
            ]}
          >
            <View
              aria-hidden={true}
              style={[styles.filterFrame, active && styles.activeFilterFrame]}
            >
              <View style={styles.filterTile}>
                {uri ? (
                  <Image
                    accessible={false}
                    fadeDuration={0}
                    source={{ uri }}
                    style={{ width: TILE_SIZE, height: TILE_SIZE }}
                    resizeMode="cover"
                  />
                ) : (
                  <Ionicons name="image-outline" size={20} color={iconColor} />
                )}
              </View>
            </View>
            <Text
              style={[styles.filterLabel, active && styles.activeFilterLabel]}
            >
              {filter.name}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
