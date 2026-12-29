/** A hit on the poster: three blows, the bar at the top drops with each, the third one ends it. All motion is in styles/tricks/kumite.css */
const Bar = ({ side }) => <span className={`ku-bar ku-bar--${side}`}><i className="ku-lag" /><i className="ku-life" /></span>;

export default function Kumite() {
  return (
    <>
      <span className="ku-stage">
        <span className="ku-dark" />
        <svg className="ku-hit" viewBox="-400 -400 800 800" focusable="false">
          <path className="ku-lines" d="M348 26L2599 78L2581 311ZM-315 3L-2598 91L-2600 -35ZM-288 -111L-2465 -826L-2384 -1038ZM-310 -294L-1984 -1680L-1785 -1891ZM-132 -348L-1037 -2384L-802 -2473ZM-21 -292L-244 -2589L-123 -2597ZM194 -378L1071 -2369L1296 -2254ZM228 -275L1564 -2077L1748 -1924ZM404 -146L2413 -968L2473 -801Z" />
          <path className="ku-crack" d="M-125 -42L-194 -108L-221 -96L-293 -158L-308 -156L-386 -205L-296 -164L-272 -158L-203 -117L-178 -119ZM-75 -107L-85 -172L-109 -173L-123 -236L-135 -239L-158 -297L-121 -241L-108 -230L-89 -179L-73 -172ZM44 -124L99 -176L87 -199L137 -253L134 -266L174 -326L143 -256L139 -236L105 -184L108 -163ZM117 -59L176 -58L180 -80L237 -84L241 -95L295 -107L242 -82L230 -71L183 -61L174 -47ZM126 36L185 88L208 74L269 122L282 118L348 155L272 128L251 125L194 94L173 98ZM63 115L60 165L81 166L84 213L95 215L105 260L81 217L71 208L63 170L50 164ZM-66 113L-122 148L-113 171L-165 208L-163 220L-207 265L-171 209L-166 192L-128 154L-128 135ZM-126 35L-204 23L-216 46L-293 39L-302 49L-377 53L-298 36L-279 27L-214 24L-198 10Z" />
          <g className="ku-star">
            <polygon className="ku-ink" points="199,19 103,48 158,126 70,91 67,208 10,108 -42,216 -53,86 -178,149 -106,52 -152,35 -101,-10 -164,-60 -93,-65 -129,-181 -38,-112 -9,-208 25,-105 130,-195 91,-79 153,-82 100,-21" transform="translate(9 11)" />
            <polygon className="ku-hue" points="199,19 103,48 158,126 70,91 67,208 10,108 -42,216 -53,86 -178,149 -106,52 -152,35 -101,-10 -164,-60 -93,-65 -129,-181 -38,-112 -9,-208 25,-105 130,-195 91,-79 153,-82 100,-21" />
            <polygon className="ku-ink" points="140,48 64,49 98,147 29,71 -5,152 -28,76 -87,137 -64,45 -134,53 -89,-4 -134,-35 -62,-40 -76,-110 -26,-78 -9,-169 22,-84 80,-126 61,-49 167,-47 92,-3" />
          </g>
          <polygon className="ku-core" points="96,16 42,31 72,98 11,46 -22,92 -24,38 -84,62 -50,11 -98,-18 -40,-30 -63,-98 -10,-44 28,-111 25,-39 101,-63 54,-13" />
        </svg>
        <span className="ku-ko">K.O.</span>
      </span>
      <span className="ku-bars"><Bar side="a" /><Bar side="b" /></span>
    </>
  );
}
