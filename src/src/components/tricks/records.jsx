// The record turns under the needle, the city behind it plays as an equaliser
// and the cat gets headphones. Drawn on the picture's own 960 x 540 grid;
// the record's centre is 443, 567 and its radius 443.
const BARS = [96, 140, 74, 168, 120, 186, 104, 150, 178, 88, 132, 172, 110, 150];
const P = (r, deg) => [r * Math.sin(deg * Math.PI / 180), -r * Math.cos(deg * Math.PI / 180)].map((v) => v.toFixed(1)).join(' ');
const wedge = (a, b, from, to) => `M${P(from, a)}L${P(to, a)}A${to} ${to} 0 0 1 ${P(to, b)}L${P(from, b)}A${from} ${from} 0 0 0 ${P(from, a)}Z`;
const ROWS = Array.from({ length: 12 }, (_, i) => `M200 ${191 - i * 16}h650v-12h-650z`).join('');

export default function Records() {
  return (
    <span className="rec">
      <span className="rec__box">
        <svg className="rec__city" viewBox="0 0 960 540">
          <defs>
            <clipPath id="rec-sky"><path clipRule="evenodd" d="M0 0H960V193H0ZM0 567a443 443 0 0 1 886 0Z" /></clipPath>
            <clipPath id="rec-rows"><path d={ROWS} /></clipPath>
          </defs>
          <g clipPath="url(#rec-sky)"><g clipPath="url(#rec-rows)">
            {BARS.map((h, i) => <rect key={i} className="rec__bar" style={{ '--i': i }} x={208 + i * 45} y={193 - h} width="37" height={h} fill={i % 3 === 1 ? '#f7e6c4' : '#ff5a36'} />)}
          </g></g>
          <g className="rec__cone"><circle cx="88" cy="124" r="52" fill="#ff5a36" /><circle cx="88" cy="124" r="43" fill="#171236" /><circle cx="88" cy="124" r="19" fill="#f7e6c4" /></g>
        </svg>
        <span className="rec__hand"><span className="rec__scratch">
          <svg className="rec__disc" viewBox="-443 -443 886 886">
            <g fill="#ffd3a6">
              <path opacity=".2" d={wedge(-16, 8, 162, 428)} /><path opacity=".34" d={wedge(-7, 1, 162, 428)} />
              <path opacity=".2" d={wedge(140, 176, 162, 428)} /><path opacity=".34" d={wedge(152, 164, 162, 428)} />
            </g>
            <circle r="157" fill="#f7e6c4" /><circle r="152" fill="#ff5a36" />
            <path d={wedge(-60, 0, 24, 152) + wedge(60, 120, 24, 152) + wedge(180, 240, 24, 152)} fill="#171236" />
            <circle r="62" fill="#f7e6c4" /><circle cx="0" cy="-107" r="17" fill="#f7e6c4" /><circle r="9" fill="#171236" />
          </svg>
        </span></span>
        <svg className="rec__top" viewBox="0 0 960 540">
          <g className="rec__arm">
            <path d="M478 235C590 256 690 262 842 257" fill="none" stroke="#f7e6c4" strokeWidth="11" />
            <path d="M405 210L428 208L484 221L477 254L420 242L402 227Z" fill="#f7e6c4" />
            <path d="M453 213L467 217L459 251L445 248Z M405 214L412 215L410 228L402 226Z" fill="#ff5a36" />
            <circle cx="859" cy="255" r="21" fill="#f7e6c4" /><circle cx="859" cy="255" r="8" fill="#ff5a36" />
          </g>
          <g className="rec__phones"><g>
            <path d="M853 125V114a21 23 0 0 1 42 0V125" fill="none" stroke="#f7e6c4" strokeWidth="6" />
            <rect x="845" y="112" width="14" height="25" rx="6" fill="#ff5a36" stroke="#f7e6c4" strokeWidth="3" /><rect x="889" y="112" width="14" height="25" rx="6" fill="#ff5a36" stroke="#f7e6c4" strokeWidth="3" />
          </g></g>
        </svg>
      </span>
      <span className="rec__shade" />
    </span>
  );
}
