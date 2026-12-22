import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState, type ReactNode } from "react";
import {
  Animated,
  Easing,
  Image,
  StyleSheet,
  View,
  type ImageSourcePropType,
} from "react-native";
import {
  getSportsCardGradient,
  SportsCardBackgroundStyles,
} from "styles/SportsCardBackgroundStyles";

const styles = StyleSheet.create({
  logo: {
    ...SportsCardBackgroundStyles.backgroundLogo,
    height: 240,
  },
});

function AnimatedLogo({
  index,
  children,
}: {
  index: number;
  children: ReactNode;
}) {
  const [slideX] = useState(() => new Animated.Value(70));
  const [fade] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const config = {
      duration: 650,
      delay: index * 60,
      useNativeDriver: true,
      isInteraction: false,
    };
    const animation = Animated.parallel([
      Animated.timing(slideX, {
        ...config,
        toValue: 0,
        easing: Easing.out(Easing.cubic),
      }),
      Animated.timing(fade, {
        ...config,
        toValue: 1,
        easing: Easing.out(Easing.ease),
      }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [fade, index, slideX]);

  return (
    <Animated.View
      style={[
        SportsCardBackgroundStyles.logoContainer,
        { opacity: fade, transform: [{ translateX: slideX }] },
      ]}
    >
      {children}
    </Animated.View>
  );
}

export default function RecruitingCardBackground({
  logo,
  isDark,
  animationIndex,
}: {
  logo: ImageSourcePropType | null;
  isDark: boolean;
  animationIndex?: number;
}) {
  const image = logo ? (
    <Image source={logo} style={styles.logo} resizeMode="contain" />
  ) : null;

  return (
    <>
      {image &&
        (animationIndex === undefined ? (
          <View style={SportsCardBackgroundStyles.logoContainer}>{image}</View>
        ) : (
          <AnimatedLogo index={animationIndex}>{image}</AnimatedLogo>
        ))}
      <LinearGradient
        {...getSportsCardGradient(isDark)}
        style={SportsCardBackgroundStyles.cardGradient}
      />
    </>
  );
}
