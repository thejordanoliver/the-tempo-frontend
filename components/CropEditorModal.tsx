import { Ionicons } from "@expo/vector-icons";
import Button from "components/Buttons/Button";
import CropEditorSlider from "components/CropEditorSlider";
import { Colors } from "constants/styles";
import { usePreferences } from "contexts/PreferencesContext";
import {
  ImageManipulator,
  SaveFormat,
  type ImageManipulatorContext,
  type ImageRef,
} from "expo-image-manipulator";
import { useCropFilterPreview } from "hooks/useCropFilterPreview";
import { useReducedMotion } from "hooks/useReducedMotion";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Animated,
  Image,
  Modal,
  Text,
  useWindowDimensions,
  View,
  type GestureResponderEvent,
  type NativeTouchEvent,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle, Defs, G, Line, Mask, Rect } from "react-native-svg";
import { cropEditorModalStyles } from "styles/ModalsStyles/CropEditorModalStyles";
import { PROFILE_BANNER_HEIGHT } from "styles/ProfileStyles/ProfileScreenStyles";
import {
  cropFilters,
  releaseCropPreview,
  saveCropFilter,
  type CropFilter,
} from "utils/ui/cropFilters";
import {
  calculateCropRect,
  initialCropTransform,
  MAX_CROP_ZOOM,
  transformCrop,
  type CropTransform,
  type Point,
  type Size,
} from "utils/ui/cropGeometry";

type CropMode = "profile" | "banner" | "post";

type CropEditorModalProps = {
  visible: boolean;
  imageUri: string;
  onCancel: () => void;
  onCrop: (uri: string) => void;
  mode: CropMode;
};

type CropConfig = {
  cropWidth: number;
  cropHeight: number;
  outputWidth: number;
  outputHeight: number;
  isProfile: boolean;
};

const PROFILE_VIEWPORT_SIZE = 300;
const PROFILE_OUTPUT_SIZE = 800;

const BANNER_VIEWPORT_WIDTH_RATIO = 0.9;
const BANNER_OUTPUT_WIDTH = 1500;

const POST_WIDTH = 1080;
const POST_HEIGHT = 1350;

const STAGE_GUTTER = 16;
const CENTER = { x: 0, y: 0 };

const CROP_TITLES: Record<CropMode, string> = {
  profile: "Crop profile photo",
  banner: "Crop banner",
  post: "Crop post photo",
};

const getCropConfig = (
  mode: CropMode,
  windowWidth: number,
  stage: Size,
): CropConfig => {
  const safeWindowWidth = Math.max(1, windowWidth);
  const formats = {
    profile: {
      aspectRatio: 1,
      preferredWidth: Math.min(PROFILE_VIEWPORT_SIZE, safeWindowWidth * 0.82),
      outputWidth: PROFILE_OUTPUT_SIZE,
    },
    banner: {
      aspectRatio: safeWindowWidth / PROFILE_BANNER_HEIGHT,
      preferredWidth: safeWindowWidth * BANNER_VIEWPORT_WIDTH_RATIO,
      outputWidth: BANNER_OUTPUT_WIDTH,
    },
    post: {
      aspectRatio: POST_WIDTH / POST_HEIGHT,
      preferredWidth: Math.min(safeWindowWidth * 0.9, POST_WIDTH),
      outputWidth: POST_WIDTH,
    },
  };
  const { aspectRatio, preferredWidth, outputWidth } = formats[mode];
  const cropWidth = Math.max(
    0,
    Math.min(
      preferredWidth,
      stage.width - 2 * STAGE_GUTTER,
      (stage.height - 2 * STAGE_GUTTER) * aspectRatio,
    ),
  );

  return {
    cropWidth,
    cropHeight: cropWidth / aspectRatio,
    outputWidth,
    outputHeight: Math.max(1, Math.round(outputWidth / aspectRatio)),
    isProfile: mode === "profile",
  };
};

const getCoverSize = (
  imageSize: Size,
  cropWidth: number,
  cropHeight: number,
): Size => {
  const imageRatio = imageSize.width / imageSize.height;
  const cropRatio = cropWidth / cropHeight;

  if (imageRatio > cropRatio) {
    const height = cropHeight;
    return { width: height * imageRatio, height };
  }

  const width = cropWidth;
  return { width, height: width / imageRatio };
};

type TouchPose = {
  key: string;
  midpoint: Point;
  anchor: Point;
  distance: number;
};

function getTouchPose(
  touches: readonly NativeTouchEvent[],
  stage: Size,
): TouchPose | null {
  const [a, b] = touches;
  if (!a || touches.length > 2) return null;

  // Keep the same finger order even if the platform reorders the touch list.
  const [first, second] = b && b.identifier < a.identifier ? [b, a] : [a, b];
  const dx = second ? second.pageX - first.pageX : 0;
  const dy = second ? second.pageY - first.pageY : 0;
  const distance = second ? Math.hypot(dx, dy) : 1;
  if (!distance) return null;

  return {
    key: second
      ? `${first.identifier}:${second.identifier}`
      : String(first.identifier),
    midpoint: { x: first.pageX + dx / 2, y: first.pageY + dy / 2 },
    anchor: {
      x: first.locationX + dx / 2 - stage.width / 2,
      y: first.locationY + dy / 2 - stage.height / 2,
    },
    distance,
  };
}

function CropGuide({
  stage,
  cropSize,
  isProfile,
}: {
  stage: Size;
  cropSize: Size;
  isProfile: boolean;
}) {
  const maskId = useId();
  const left = (stage.width - cropSize.width) / 2;
  const top = (stage.height - cropSize.height) / 2;
  const frame = isProfile ? (
    <Circle
      cx={stage.width / 2}
      cy={stage.height / 2}
      r={cropSize.width / 2}
      fill="#000"
    />
  ) : (
    <Rect
      x={left}
      y={top}
      width={cropSize.width}
      height={cropSize.height}
      fill="#000"
    />
  );

  return (
    <Svg width={stage.width} height={stage.height} accessible={false}>
      <Defs>
        <Mask
          id={maskId}
          x={0}
          y={0}
          width={stage.width}
          height={stage.height}
          maskUnits="userSpaceOnUse"
        >
          <Rect width={stage.width} height={stage.height} fill={Colors.white} />
          {frame}
        </Mask>
      </Defs>
      <Rect
        width={stage.width}
        height={stage.height}
        fill={Colors.black}
        opacity={0.76}
        mask={`url(#${maskId})`}
      />
      {!isProfile &&
        [1 / 3, 2 / 3].map((fraction) => {
          const x = left + cropSize.width * fraction;
          const y = top + cropSize.height * fraction;

          return (
            <G key={fraction} stroke={Colors.white} opacity={0.44}>
              <Line x1={x} y1={top} x2={x} y2={top + cropSize.height} />
              <Line x1={left} y1={y} x2={left + cropSize.width} y2={y} />
            </G>
          );
        })}
      {isProfile ? (
        <Circle
          cx={stage.width / 2}
          cy={stage.height / 2}
          r={cropSize.width / 2}
          fill="none"
          stroke={Colors.white}
          strokeWidth={1.5}
        />
      ) : (
        <Rect
          x={left}
          y={top}
          width={cropSize.width}
          height={cropSize.height}
          fill="none"
          stroke={Colors.white}
          strokeWidth={1.5}
        />
      )}
    </Svg>
  );
}

export default function CropEditorModal({
  visible,
  imageUri,
  onCancel,
  onCrop,
  mode,
}: CropEditorModalProps) {
  const { width: windowWidth } = useWindowDimensions();
  const { resolvedColorScheme } = usePreferences();
  const isDark = resolvedColorScheme === "dark";
  const iconColor = Colors[resolvedColorScheme].text;
  const reduceMotion = useReducedMotion();
  const styles = useMemo(() => cropEditorModalStyles(isDark), [isDark]);

  const [stage, setStage] = useState<Size>({ width: 0, height: 0 });
  const [imageSize, setImageSize] = useState<Size | null>(null);
  const [imageLoadFailed, setImageLoadFailed] = useState(false);
  const [cropFailed, setCropFailed] = useState(false);
  const [isCropping, setIsCropping] = useState(false);
  const [selectedTool, setSelectedTool] = useState<"adjust">();
  const tool = selectedTool ?? "adjust";
  const [selectedFilter, setSelectedFilter] = useState<CropFilter>(
    cropFilters[0],
  );
  const [rotation, setRotation] = useState(0);
  const [zoom, setZoom] = useState(1);

  const currentTransform = useRef(initialCropTransform);
  const gestureStart = useRef<{
    pose: TouchPose;
    transform: CropTransform;
  } | null>(null);
  const activeCrop = useRef<symbol | null>(null);
  const [animatedOffset] = useState(
    () => new Animated.ValueXY(initialCropTransform.offset),
  );
  const [animatedScale] = useState(
    () => new Animated.Value(initialCropTransform.scale),
  );
  const [animatedAngle] = useState(() => new Animated.Value(0));
  const animatedRotation = useMemo(
    () =>
      animatedAngle.interpolate({
        inputRange: [-180, 180],
        outputRange: ["-180deg", "180deg"],
      }),
    [animatedAngle],
  );

  const cropConfig = useMemo(
    () => getCropConfig(mode, windowWidth, stage),
    [mode, stage, windowWidth],
  );
  const cropSize = useMemo(
    () => ({ width: cropConfig.cropWidth, height: cropConfig.cropHeight }),
    [cropConfig.cropHeight, cropConfig.cropWidth],
  );
  const displayedImageSize = useMemo(
    () =>
      imageSize && cropSize.width > 0
        ? getCoverSize(imageSize, cropSize.width, cropSize.height)
        : null,
    [cropSize, imageSize],
  );
  const canEdit = !!displayedImageSize && !isCropping;
  const preview = useCropFilterPreview(
    imageUri,
    imageSize,
    visible && selectedTool !== undefined,
    selectedFilter,
  );

  const updatePreview = useCallback(
    (transform: CropTransform) => {
      currentTransform.current = transform;
      animatedOffset.setValue(transform.offset);
      animatedScale.setValue(transform.scale);
      const degrees = (transform.rotation * 180) / Math.PI;
      animatedAngle.setValue(degrees);
      setRotation(Math.round(degrees));
      setZoom(Math.round(transform.zoom * 100) / 100);
    },
    [animatedAngle, animatedOffset, animatedScale],
  );

  const resetFraming = useCallback(() => {
    gestureStart.current = null;
    updatePreview(initialCropTransform);
    setCropFailed(false);
  }, [updatePreview]);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      setImageSize(null);
      setImageLoadFailed(false);
      setIsCropping(false);
      setSelectedTool(undefined);
      setSelectedFilter(cropFilters[0]);
      resetFraming();

      if (!visible) return;
      if (!imageUri) {
        setImageLoadFailed(true);
        return;
      }
      Image.getSize(
        imageUri,
        (width, height) => {
          if (cancelled) return;
          if (width > 0 && height > 0) setImageSize({ width, height });
          else setImageLoadFailed(true);
        },
        () => {
          if (!cancelled) setImageLoadFailed(true);
        },
      );
    });

    return () => {
      cancelled = true;
      activeCrop.current = null;
    };
  }, [imageUri, resetFraming, visible]);

  useEffect(() => {
    // A resized canvas changes the screen-space offsets used by the crop.
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) resetFraming();
    });
    return () => {
      cancelled = true;
    };
  }, [cropSize, resetFraming]);

  const startGesture = ({ nativeEvent }: GestureResponderEvent) => {
    const pose = getTouchPose(nativeEvent.touches, stage);
    gestureStart.current = pose
      ? { pose, transform: currentTransform.current }
      : null;
  };

  const endGesture = () => {
    gestureStart.current = null;
  };

  const moveGesture = ({ nativeEvent }: GestureResponderEvent) => {
    if (!canEdit || !displayedImageSize) return;
    const pose = getTouchPose(nativeEvent.touches, stage);
    const start = gestureStart.current;
    if (!pose || !start || start.pose.key !== pose.key) {
      gestureStart.current = pose
        ? { pose, transform: currentTransform.current }
        : null;
      return;
    }

    updatePreview(
      transformCrop(cropSize, displayedImageSize, start.transform, {
        anchor: start.pose.anchor,
        translation: {
          x: pose.midpoint.x - start.pose.midpoint.x,
          y: pose.midpoint.y - start.pose.midpoint.y,
        },
        rotationDelta: 0,
        zoomFactor: pose.distance / start.pose.distance,
      }),
    );
  };

  const adjustTransform = ({
    rotation: angle,
    zoom: magnification,
  }: {
    rotation?: number;
    zoom?: number;
  }) => {
    if (!canEdit || !displayedImageSize) return;
    const start = currentTransform.current;
    const rotation =
      angle === undefined ? start.rotation : (angle * Math.PI) / 180;
    const zoom = magnification ?? start.zoom;
    updatePreview({
      ...transformCrop(cropSize, displayedImageSize, start, {
        anchor: CENTER,
        translation: CENTER,
        rotationDelta: rotation - start.rotation,
        zoomFactor: zoom / start.zoom,
      }),
      rotation,
    });
  };

  const handleCrop = async () => {
    if (!canEdit || !imageSize || !displayedImageSize || activeCrop.current)
      return;

    const transform = currentTransform.current;
    const request = Symbol();
    activeCrop.current = request;
    setIsCropping(true);
    setCropFailed(false);

    let context: ImageManipulatorContext | undefined;
    let rotated: ImageRef | undefined;
    let cropped: ImageRef | undefined;
    let previewUri: string | undefined;
    let outputUri: string | undefined;
    let delivered = false;
    try {
      context = ImageManipulator.manipulate(imageUri);
      if (Math.abs(transform.rotation) > 1e-6) {
        context.rotate((transform.rotation * 180) / Math.PI);
        // Each platform rounds the rotated bitmap's expanded bounds differently.
        rotated = await context.renderAsync();
        if (activeCrop.current !== request) return;
      }
      const cropRect = calculateCropRect(
        cropSize,
        displayedImageSize,
        imageSize,
        rotated ?? imageSize,
        transform,
      );
      cropped = await context
        .crop(cropRect)
        .resize({
          width: cropConfig.outputWidth,
          height: cropConfig.outputHeight,
        })
        .renderAsync();
      if (activeCrop.current !== request) return;
      const result = await cropped.saveAsync({
        compress: 1,
        format: SaveFormat.PNG,
      });
      previewUri = result.uri;
      if (activeCrop.current !== request) return;
      outputUri = selectedFilter.matrix
        ? await saveCropFilter(previewUri, selectedFilter.matrix)
        : previewUri;
      if (activeCrop.current === request) {
        onCrop(outputUri);
        delivered = true;
      }
    } catch {
      if (activeCrop.current === request) setCropFailed(true);
    } finally {
      if (previewUri && (!delivered || previewUri !== outputUri)) {
        releaseCropPreview(previewUri);
      }
      if (!delivered && outputUri && outputUri !== previewUri) {
        releaseCropPreview(outputUri);
      }
      cropped?.release();
      rotated?.release();
      context?.release();
      if (activeCrop.current === request) {
        activeCrop.current = null;
        setIsCropping(false);
      }
    }
  };

  const handleCancel = () => {
    if (!activeCrop.current) onCancel();
  };

  return (
    <Modal
      accessibilityLabel={CROP_TITLES[mode]}
      visible={visible}
      animationType={reduceMotion ? "none" : "fade"}
      transparent
      onRequestClose={handleCancel}
    >
      <SafeAreaView accessibilityViewIsModal style={styles.container}>
        <View style={styles.wrapper}>
          <View style={styles.header}>
            <Button
              accessibilityLabel="Cancel image crop"
              disabled={isCropping}
              isDark={isDark}
              onPress={handleCancel}
              style={styles.iconButton}
              variant="text"
            >
              <Ionicons
                accessible={false}
                name="close"
                size={30}
                color={iconColor}
              />
            </Button>

            <Button
              accessibilityLabel={isCropping ? "Applying crop" : "Apply crop"}
              accessibilityState={{ busy: isCropping }}
              disabled={!canEdit}
              isDark={isDark}
              onPress={() => void handleCrop()}
              style={styles.applyButton}
              variant="text"
            >
              <Ionicons
                accessible={false}
                name="checkmark"
                size={30}
                color={iconColor}
              />
            </Button>
          </View>

          <View
            style={styles.stage}
            onLayout={({ nativeEvent: { layout } }) => {
              const { width, height } = layout;
              setStage((previous) =>
                previous.width === width && previous.height === height
                  ? previous
                  : { width, height },
              );
            }}
            onStartShouldSetResponder={() => canEdit}
            onMoveShouldSetResponder={() => canEdit}
            onResponderGrant={(event) => {
              startGesture(event);
              return true;
            }}
            onResponderStart={startGesture}
            onResponderEnd={startGesture}
            onResponderMove={moveGesture}
            onResponderRelease={endGesture}
            onResponderTerminate={endGesture}
          >
            {displayedImageSize ? (
              <>
                <View pointerEvents="none" style={styles.stageContent}>
                  <Animated.View
                    style={[
                      displayedImageSize,
                      {
                        transform: [
                          { translateX: animatedOffset.x },
                          { translateY: animatedOffset.y },
                        ],
                      },
                    ]}
                  >
                    <Animated.View
                      style={[
                        displayedImageSize,
                        {
                          transform: [
                            { rotate: animatedRotation },
                            { scale: animatedScale },
                          ],
                        },
                      ]}
                    >
                      <Image
                        accessible={false}
                        fadeDuration={0}
                        source={{ uri: preview.uri ?? imageUri }}
                        style={displayedImageSize}
                        resizeMode="cover"
                        onError={() => {
                          if (!preview.uri) {
                            setImageSize(null);
                            setImageLoadFailed(true);
                          }
                        }}
                      />
                    </Animated.View>
                  </Animated.View>
                </View>
                <View pointerEvents="none" style={styles.guide}>
                  <CropGuide
                    stage={stage}
                    cropSize={cropSize}
                    isProfile={cropConfig.isProfile}
                  />
                </View>
              </>
            ) : (
              <View style={styles.stageContent}>
                <View style={styles.imageStatus}>
                  {imageLoadFailed ? (
                    <Text
                      accessibilityRole="alert"
                      style={styles.imageStatusText}
                    >
                      Couldn’t load this image.
                    </Text>
                  ) : (
                    <>
                      <ActivityIndicator color={Colors.white} />
                      <Text style={styles.imageStatusText}>Loading image…</Text>
                    </>
                  )}
                </View>
              </View>
            )}
            {preview.pending && (
              <View pointerEvents="none" style={styles.filterProgress}>
                <ActivityIndicator
                  color={Colors.white}
                  accessibilityLabel="Loading filter preview"
                />
              </View>
            )}
            {(cropFailed || preview.failed) && (
              <Text accessibilityRole="alert" style={styles.cropError}>
                {cropFailed
                  ? "Couldn’t apply the crop. Try again."
                  : "Couldn’t preview this filter."}
              </Text>
            )}
          </View>

          <View style={styles.tools}>
            <View style={styles.toolsBody}>
              {tool === "adjust" && (
                <>
                  <CropEditorSlider
                    label="Rotation"
                    icon="refresh-outline"
                    value={rotation}
                    valueText={`${rotation}°`}
                    minimum={-180}
                    maximum={180}
                    step={1}
                    detent={15}
                    disabled={!canEdit}
                    color={iconColor}
                    styles={styles}
                    onChange={(value) => adjustTransform({ rotation: value })}
                  />
                  <CropEditorSlider
                    label="Zoom"
                    icon="search-outline"
                    value={zoom}
                    valueText={`${zoom.toFixed(2)}×`}
                    minimum={1}
                    maximum={MAX_CROP_ZOOM}
                    step={0.01}
                    detent={0.25}
                    disabled={!canEdit}
                    color={iconColor}
                    styles={styles}
                    onChange={(value) => adjustTransform({ zoom: value })}
                  />
                </>
              )}
            </View>
          </View>
        </View>
      </SafeAreaView>
    </Modal>
  );
}
