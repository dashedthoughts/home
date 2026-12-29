// Kaze: one brush cut crosses the paper. The lower half is the poster's own picture a second time (same file, already loaded), cut along the line, so it can slip.
const PIC = 'media/arcade/kaze';
// each drop: where on the line (0 to 100), how far it flies (x, y in px), its size, its turn
const DROPS = [[14, 26, -34, 7, -30], [48, 14, -36, 15, -32], [48, 44, 46, 7, 44], [50, 40, -104, 9, -52], [72, 60, -92, 12, -46], [78, 44, 62, 8, 40], [84, 40, -44, 6, -24]];

export default function Kaze() {
  return (
    <>
      <span className="kz-under" />
      <span className="kz-half"><span className="kz-lean">
        <img src={`${PIC}-960.webp`} srcSet={`${PIC}-480.webp 480w, ${PIC}-960.webp 960w`} sizes="(max-width: 760px) and (orientation: portrait) 190vw, max(62vw, 128vh)" alt="" loading="lazy" decoding="async" />
      </span></span>
      <svg className="kz-line" viewBox="0 0 1000 1000" preserveAspectRatio="none"><path d="M0 899 L420 730 L1000 497 L1000 503 L430 733 L0 902 Z" fill="#c4122a" /></svg>
      <svg className="kz-brush" viewBox="0 0 1000 1000" preserveAspectRatio="none">
        <path fill="#15120f" d="M-10 906 C60 868 130 838 220 797 C420 712 640 622 1010 488 L1010 496 C820 572 700 628 560 690 C420 752 250 826 120 868 C70 884 30 900 -10 906 Z" />
        <path fill="#15120f" d="M250 834 C420 766 600 690 800 594 C640 680 450 768 250 834 Z M330 742 C500 668 640 612 860 532 C660 616 500 680 330 742 Z M520 734 C610 696 680 662 760 622 C690 666 610 706 520 734 Z" />
      </svg>
      {DROPS.map(([at, x, y, size, turn], i) => (
        <i key={i} className={i === 1 ? 'kz-drop kz-drop--red' : 'kz-drop'} style={{ left: `${at}%`, top: `${90 - at * .4}%`, width: size * 1.7, height: size, '--x': `${x}px`, '--y': `${y}px`, '--r': `${turn}deg`, '--d': `${(.1 + at * .0016).toFixed(3)}s` }} />
      ))}
    </>
  );
}
