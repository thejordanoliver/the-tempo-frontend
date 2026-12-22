// components/Video/AppVideo.tsx

import { useEvent, useEventListener } from "expo";
import {
  VideoView,
  useVideoPlayer,
  type VideoContentFit,
  type VideoViewProps,
} from "expo-video";
import { useEffect, useRef } from "react";
import type { StyleProp, ViewStyle } from "react-native";

type Props = {
  uri: string;
  style: StyleProp<ViewStyle>;
  contentFit?: VideoContentFit;
  autoPlay?: boolean;
  nativeControls?: boolean;
  playsInline?: boolean;
  fullscreen?: boolean;
  surfaceType?: VideoViewProps["surfaceType"];
  onEnd?: () => void;
  onError?: () => void;
  onPlayingChange?: (isPlaying: boolean) => void;
};

const seekVideoPlayer = (player: { currentTime: number }, seconds: number) => {
  player.currentTime = seconds;
};

export default function AppVideo({
  uri,
  style,
  contentFit = "contain",
  autoPlay = false,
  nativeControls = true,
  playsInline,
  fullscreen = true,
  surfaceType,
  onEnd,
  onError,
  onPlayingChange,
}: Props) {
  const player = useVideoPlayer(uri, (player) => {
    player.loop = false;

    if (autoPlay) {
      player.play();
    }
  });

  const { isPlaying } = useEvent(player, "playingChange", {
    isPlaying: player.playing,
  });

  const onPlayingChangeRef = useRef(onPlayingChange);

  useEffect(() => {
    onPlayingChangeRef.current = onPlayingChange;
  }, [onPlayingChange]);

  useEffect(() => {
    onPlayingChangeRef.current?.(isPlaying);
  }, [isPlaying]);

  useEffect(() => {
    if (autoPlay) {
      player.play();
    } else {
      player.pause();
    }
  }, [autoPlay, player]);

  useEventListener(player, "playToEnd", () => {
    player.pause();
    seekVideoPlayer(player, 0);
    onEnd?.();
  });

  useEventListener(player, "statusChange", ({ status }) => {
    if (status === "error") onError?.();
  });

  return (
    <VideoView
      player={player}
      style={style}
      contentFit={contentFit}
      nativeControls={nativeControls}
      playsInline={playsInline}
      surfaceType={surfaceType}
      fullscreenOptions={{ enable: fullscreen }}
    />
  );
}
