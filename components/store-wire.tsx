type Pt = [number, number];

function ring(cx: number, cy: number, rx: number, ry: number, n: number): Pt[] {
  return Array.from({ length: n }, (_, i) => {
    const a = (Math.PI * 2 * i) / n - Math.PI / 2;
    return [
      Math.round((cx + Math.cos(a) * rx) * 10) / 10,
      Math.round((cy + Math.sin(a) * ry) * 10) / 10,
    ];
  });
}

const trees: Pt[] = [
  ...ring(108, 186, 36, 28, 11),
  ...ring(214, 208, 17, 22, 8),
  ...ring(668, 122, 62, 102, 16).filter(([x]) => x > 548 && x < 642),
  [108, 220],
  [109, 244],
  [110, 268],
  [214, 234],
  [215, 256],
  [598, 228],
  [600, 252],
  [602, 276],
];

const blueCar: Pt[] = [
  [168, 288],
  [178, 276],
  [194, 268],
  [210, 266],
  [224, 270],
  [238, 276],
  [252, 284],
  [266, 292],
  [274, 300],
  [264, 306],
  [236, 308],
  [206, 308],
  [180, 304],
  [166, 296],
  ...ring(198, 306, 9, 8, 6),
  ...ring(250, 302, 8, 7, 6),
];

const orangeCar: Pt[] = [
  [302, 310],
  [316, 292],
  [334, 278],
  [352, 274],
  [370, 282],
  [388, 292],
  [408, 298],
  [428, 306],
  [450, 312],
  [472, 318],
  [494, 324],
  [512, 332],
  [522, 342],
  [508, 352],
  [478, 358],
  [444, 360],
  [408, 358],
  [372, 350],
  [344, 340],
  [318, 328],
  [304, 316],
  ...ring(338, 332, 14, 12, 7),
  ...ring(436, 348, 16, 14, 7),
];

export function StoreWire({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 645 475"
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <g stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 214h92v58H16z" />
        <path d="M118 232h78v50h-78z" />

        <path d="M274 172C330 150 410 128 492 122c36-2 58 14 72 50" />
        <path d="M292 188C345 168 415 150 488 144c32-2 50 12 62 42" />
        <path d="M274 172L292 188" />
        <path d="M564 172L550 186" />
        <path d="M300 176v110" />
        <path d="M336 170v116" />
        <path d="M500 148v146" />
        <path d="M548 168v128" />
        <path d="M292 286h264" />
        <path d="M362 172v28M362 224v54" />
        <path d="M456 160v32M456 216v66" />
        <path d="M394 184c-8 2-14 10-13 20 1 10 7 16 13 14 6 2 12-4 13-14 1-10-5-18-13-20z" />
        <path d="M394 184c2-8 10-10 14-5" />

        <path d="M0 301L158 311" />
        <path d="M0 469L645 450" />
        <path d="M424 356L645 414" />
        <path d="M50 330l18 12" />
        <path d="M90 352l82 42" />
        <path d="M252 428l76 40" />
      </g>
      {trees.map(([cx, cy], i) => (
        <circle key={`t${i}`} cx={cx} cy={cy} r="1.25" fill="currentColor" />
      ))}
      {blueCar.map(([cx, cy], i) => (
        <circle key={`b${i}`} cx={cx} cy={cy} r="1.4" fill="currentColor" />
      ))}
      {orangeCar.map(([cx, cy], i) => (
        <circle key={`o${i}`} cx={cx} cy={cy} r="1.4" fill="currentColor" />
      ))}
    </svg>
  );
}
