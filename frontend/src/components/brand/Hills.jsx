// Original layered hills for the landing hero, in the tones of the reference sky.
// Decorative only. The front hill is the brand navy so white text can sit on it.
export default function Hills({ className = "" }) {
  return (
    <svg viewBox="0 0 1440 420" preserveAspectRatio="none" aria-hidden="true" focusable="false" className={className}>
      <path fill="#a9bbda" d="M0 190C120 150 210 120 330 150C450 180 520 110 650 120C790 130 860 190 990 160C1120 130 1240 70 1440 110V420H0Z" />
      <path fill="#84a0c6" d="M0 250C150 220 260 180 400 215C540 250 640 200 780 210C930 220 1010 180 1130 140C1260 98 1340 120 1440 150V420H0Z" />
      <path fill="#4d739f" d="M0 310C170 280 300 270 450 295C620 322 760 290 880 270C1020 246 1110 190 1230 180C1320 172 1390 190 1440 205V420H0Z" />
      <path fill="#0f335e" d="M0 385C200 350 420 350 620 365C800 378 900 350 1010 310C1120 268 1200 232 1300 230C1360 229 1410 240 1440 248V420H0Z" />
    </svg>
  );
}
