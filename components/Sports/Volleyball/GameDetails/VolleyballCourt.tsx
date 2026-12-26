import PlayLocationPulse from "components/Sports/Basketball/GameDetails/PlayByPlay/PlayLocationPulse";
import { Colors } from "constants/styles";
import type { ImageSourcePropType } from "react-native";
import Svg, {
  Circle,
  G,
  Image,
  Line,
  Path,
  Polygon,
  Rect,
} from "react-native-svg";
import type { VolleyballSide } from "utils/sports/volleyball/volleyballPlayByPlay";

const COURT_HALF_LENGTH = 9;
const COURT_HALF_WIDTH = 4.5;
const ATTACK_LINE_DISTANCE = 3;
const FLOOR_HALF_LENGTH = 12.5;
const FLOOR_HALF_WIDTH = 6.75;
const END_BAND_START = COURT_HALF_LENGTH + 0.45;
const END_BAND_CENTER = (END_BAND_START + FLOOR_HALF_LENGTH) / 2;
const LOGO_SIZE = 60;

function project(length: number, width: number) {
  return { x: 240 + length * (17.2 + width * 0.25), y: 92 + width * 9.5 };
}

function floorPolygon(left: number, right: number, halfWidth: number) {
  return [
    project(left, -halfWidth),
    project(right, -halfWidth),
    project(right, halfWidth),
    project(left, halfWidth),
  ]
    .map(({ x, y }) => `${x},${y}`)
    .join(" ");
}

function floorLine(x1: number, y1: number, x2: number, y2: number) {
  const start = project(x1, y1);
  const end = project(x2, y2);
  return `M${start.x} ${start.y} L${end.x} ${end.y}`;
}

const floor = floorPolygon(
  -FLOOR_HALF_LENGTH,
  FLOOR_HALF_LENGTH,
  FLOOR_HALF_WIDTH,
);
const boundary = floorPolygon(
  -COURT_HALF_LENGTH,
  COURT_HALF_LENGTH,
  COURT_HALF_WIDTH,
);

// The NCAA court diagram places each attack line 3 m from center and extends
// it past each sideline with five 15 cm marks separated by 20 cm gaps.
const attackLines = [-ATTACK_LINE_DISTANCE, ATTACK_LINE_DISTANCE];
const attackLineMarkings = attackLines
  .map((x) => floorLine(x, -COURT_HALF_WIDTH, x, COURT_HALF_WIDTH))
  .join(" ");
const attackLineExtensions = attackLines
  .flatMap((x) =>
    [-1, 1].flatMap((side) =>
      Array.from({ length: 5 }, (_, index) => {
        const start = COURT_HALF_WIDTH + 0.2 + index * 0.35;
        return floorLine(x, side * start, x, side * (start + 0.15));
      }),
    ),
  )
  .join(" ");
const serviceMarks = [-1, 1]
  .flatMap((end) =>
    [-COURT_HALF_WIDTH, COURT_HALF_WIDTH].map((y) =>
      floorLine(
        end * (COURT_HALF_LENGTH + 0.2),
        y,
        end * (COURT_HALF_LENGTH + 0.35),
        y,
      ),
    ),
  )
  .join(" ");

const netHeight = 19;
const farPost = project(0, -COURT_HALF_WIDTH - 0.8);
const nearPost = project(0, COURT_HALF_WIDTH + 0.8);
const netTop = farPost.y - netHeight;
const netBottom = nearPost.y - netHeight;

type Props = {
  isDark: boolean;
  awayColor: string;
  homeColor: string;
  awayLogo: ImageSourcePropType;
  homeLogo: ImageSourcePropType;
  scoringSide: VolleyballSide | null;
  animatePoint: boolean;
};

export default function VolleyballCourt({
  isDark,
  awayColor,
  homeColor,
  awayLogo,
  homeLogo,
  scoringSide,
  animatePoint,
}: Props) {
  const wood = isDark ? "#79694f" : "#dec8a9";
  const edge = isDark ? "#514535" : "#9d8c75";
  const lines = isDark ? "#e4d5bf" : "#fff9ef";
  const marker = project(scoringSide === "away" ? -4.5 : 4.5, 0);
  const markerColor = scoringSide === "away" ? awayColor : homeColor;

  return (
    <Svg viewBox="0 0 480 166" width="100%" height="100%" accessible={false}>
      <Polygon points={floor} transform="translate(0 6)" fill={edge} />
      <Polygon points={floor} fill={wood} />
      {[
        { end: -1, color: awayColor, logo: awayLogo },
        { end: 1, color: homeColor, logo: homeLogo },
      ].map(({ end, color, logo }) => {
        const position = project(end * END_BAND_CENTER, 0);
        return (
          <G key={end}>
            <Polygon
              points={floorPolygon(
                end * END_BAND_START,
                end * FLOOR_HALF_LENGTH,
                FLOOR_HALF_WIDTH,
              )}
              fill={color}
            />
            <G
              transform={`translate(${position.x} ${position.y}) skewX(${end * 16}) scale(0.78 0.85) rotate(${end * 90})`}
            >
              <Image
                href={logo}
                x={-LOGO_SIZE / 2}
                y={-LOGO_SIZE / 2}
                width={LOGO_SIZE}
                height={LOGO_SIZE}
                preserveAspectRatio="xMidYMid meet"
              />
            </G>
          </G>
        );
      })}
      {scoringSide ? (
        <Polygon
          points={floorPolygon(
            0,
            scoringSide === "away" ? -COURT_HALF_LENGTH : COURT_HALF_LENGTH,
            COURT_HALF_WIDTH,
          )}
          fill={markerColor}
          fillOpacity={0.23}
        />
      ) : null}
      <G fill="none" stroke={lines}>
        <Polygon points={boundary} strokeWidth={2.4} />
        <Path
          d={floorLine(0, -COURT_HALF_WIDTH, 0, COURT_HALF_WIDTH)}
          strokeWidth={2}
        />
        <Path d={attackLineMarkings} strokeWidth={2.2} />
        <Path d={attackLineExtensions} strokeWidth={2} />
        <Path d={serviceMarks} strokeWidth={2.2} />
      </G>
      <Rect
        x={farPost.x - 4}
        y={netTop}
        width={8}
        height={netBottom - netTop}
        fill={isDark ? "#48423b" : "#766b5c"}
        fillOpacity={0.72}
        stroke={lines}
        strokeWidth={1.4}
      />
      <Line
        x1={farPost.x}
        x2={nearPost.x}
        y1={netTop}
        y2={netBottom}
        stroke={lines}
        strokeWidth={1.5}
        strokeDasharray="2 3"
      />
      <Path
        d={`M${farPost.x} ${netTop - 4} V${farPost.y} M${nearPost.x} ${netBottom - 2} V${nearPost.y}`}
        stroke={Colors.black}
        strokeWidth={6}
        strokeLinecap="round"
      />
      {scoringSide ? (
        <>
          {animatePoint ? (
            <PlayLocationPulse x={marker.x} y={marker.y} color={markerColor} />
          ) : null}
          <Circle
            cx={marker.x}
            cy={marker.y}
            r={16}
            fill={markerColor}
            stroke={Colors.white}
            strokeWidth={1.5}
          />
          <Circle cx={marker.x} cy={marker.y} r={9} fill={Colors.white} />
          <Path
            d="M-8 -4 Q-3 -5 0 0 Q0 5 4 8 M0 0 Q6 -1 8 -4 M-2 -9 Q2 -6 3 -1 M-8 4 Q-5 0 -2 -2"
            transform={`translate(${marker.x} ${marker.y})`}
            fill="none"
            stroke={Colors.black}
            strokeWidth={0.9}
          />
        </>
      ) : null}
    </Svg>
  );
}
