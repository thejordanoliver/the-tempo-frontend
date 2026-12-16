import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRef, useState } from "react";
import {
  Platform,
  Text,
  View,
  type GestureResponderEvent,
  type ViewProps,
} from "react-native";
import { cropEditorModalStyles } from "styles/ModalsStyles/CropEditorModalStyles";

const THUMB_RADIUS = 9;
const MIN_HAPTIC_INTERVAL = 55;

type CropEditorSliderProps = {
  label: string;
  icon: "refresh-outline" | "search-outline";
  value: number;
  valueText: string;
  minimum: number;
  maximum: number;
  step: number;
  detent: number;
  disabled: boolean;
  color: string;
  styles: ReturnType<typeof cropEditorModalStyles>;
  onChange: (value: number) => void;
};

export default function CropEditorSlider({
  label,
  icon,
  value,
  valueText,
  minimum,
  maximum,
  step,
  detent,
  disabled,
  color,
  styles,
  onChange,
}: CropEditorSliderProps) {
  const [width, setWidth] = useState(0);
  const drag = useRef<{ origin: number; detentIndex: number } | null>(null);
  const lastHaptic = useRef(0);
  const range = maximum - minimum;
  const position = (value - minimum) / range;
  const tickCount = range / detent;
  const neutralPosition = (Math.max(minimum, 0) - minimum) / range;

  const pulse = () => {
    if (Platform.OS === "web") return;
    const now = Date.now();
    if (now - lastHaptic.current < MIN_HAPTIC_INTERVAL) return;
    lastHaptic.current = now;
    void Haptics.selectionAsync().catch(() => {});
  };

  const updateFromTouch = (pageX: number) => {
    const active = drag.current;
    if (disabled || !active || width <= 2 * THUMB_RADIUS) return;
    const progress =
      (pageX - active.origin - THUMB_RADIUS) / (width - 2 * THUMB_RADIUS);
    const rawValue = minimum + Math.min(1, Math.max(0, progress)) * range;
    const next = Number((Math.round(rawValue / step) * step).toFixed(2));
    const detentIndex = Math.floor(next / detent);
    if (detentIndex !== active.detentIndex) {
      active.detentIndex = detentIndex;
      pulse();
    }
    onChange(next);
  };

  const startDrag = ({ nativeEvent }: GestureResponderEvent) => {
    drag.current = {
      origin: nativeEvent.pageX - nativeEvent.locationX,
      detentIndex: Math.floor(value / detent),
    };
    updateFromTouch(nativeEvent.pageX);
    return true;
  };

  const endDrag = () => {
    drag.current = null;
  };

  const adjust = (next: number) => {
    if (disabled) return;
    const bounded = Math.max(minimum, Math.min(maximum, next));
    if (bounded === value) return;
    pulse();
    onChange(bounded);
  };

  const keyboardProps: Pick<ViewProps, "tabIndex" | "onKeyDown"> =
    Platform.OS === "web"
      ? {
          tabIndex: disabled ? -1 : 0,
          onKeyDown: (event) => {
            switch (event.nativeEvent.key) {
              case "ArrowLeft":
              case "ArrowDown":
                adjust(value - detent);
                break;
              case "ArrowRight":
              case "ArrowUp":
                adjust(value + detent);
                break;
              case "Home":
                adjust(minimum);
                break;
              case "End":
                adjust(maximum);
                break;
              default:
                return;
            }
            event.preventDefault();
          },
        }
      : {};

  return (
    <View style={styles.sliderRow}>
      <View accessible={false} aria-hidden={true} style={styles.sliderLabel}>
        <Ionicons name={icon} size={17} color={color} />
        <Text style={styles.controlLabel}>{label}</Text>
      </View>
      <View
        {...keyboardProps}
        accessible
        accessibilityRole="adjustable"
        role="slider"
        accessibilityLabel={label}
        aria-valuemin={minimum}
        aria-valuemax={maximum}
        aria-valuenow={value}
        aria-valuetext={valueText}
        aria-disabled={disabled}
        accessibilityValue={{
          min: minimum,
          max: maximum,
          now: value,
          text: valueText,
        }}
        accessibilityState={{ disabled }}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={({ nativeEvent }) => {
          if (nativeEvent.actionName === "increment") adjust(value + detent);
          if (nativeEvent.actionName === "decrement") adjust(value - detent);
        }}
        style={styles.sliderTouch}
        onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
        onStartShouldSetResponder={() => !disabled}
        onResponderGrant={startDrag}
        onResponderMove={({ nativeEvent }) =>
          updateFromTouch(nativeEvent.pageX)
        }
        onResponderRelease={endDrag}
        onResponderTerminate={endDrag}
      >
        <View pointerEvents="none" style={styles.sliderTrack}>
          <View
            style={[
              styles.sliderFill,
              {
                left: `${Math.min(position, neutralPosition) * 100}%`,
                width: `${Math.abs(position - neutralPosition) * 100}%`,
              },
            ]}
          />
          {Array.from({ length: tickCount + 1 }, (_, tick) => (
            <View
              key={tick}
              style={[
                styles.sliderTick,
                { left: `${(tick / tickCount) * 100}%` },
                tick % (tickCount / 4) === 0 && styles.sliderMajorTick,
              ]}
            />
          ))}
          <View style={[styles.sliderThumb, { left: `${position * 100}%` }]} />
        </View>
      </View>
      <Text aria-hidden={true} style={styles.sliderValue}>
        {valueText}
      </Text>
    </View>
  );
}
