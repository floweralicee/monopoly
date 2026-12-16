const ink = '#202d48'
const paper = '#fff9e8'
const gold = '#ffcf41'
const red = '#ff604c'

export function Logo() {
  return <svg className="logo" viewBox="0 0 630 320" role="img" aria-label="SF Wrapped">
    <defs>
      <path id="shine" d="M0-24Q4-3 19 0Q4 4 0 24Q-4 4-19 0Q-4-3 0-24Z"/>
      <g id="letters" textAnchor="middle" letterSpacing="-3">
        <text x="306" y="146" fontSize="180" textLength="192" lengthAdjust="spacingAndGlyphs">SF</text>
        <text x="310" y="261" fontSize="149" textLength="554" lengthAdjust="spacingAndGlyphs">Wrapped</text>
      </g>
    </defs>
    <g transform="rotate(-5 315 170)" strokeLinejoin="round" strokeLinecap="round">
      <g stroke={ink} strokeWidth="5" fill={gold}>
        <use href="#shine" transform="translate(131 95) rotate(-9)"/>
        <use href="#shine" transform="translate(91 126) scale(.48)"/>
        <use href="#shine" transform="translate(555 119) scale(.78)"/>
        <use href="#shine" transform="translate(601 224) scale(.57)"/>
        <path d="m165 58 16 17m4-45 11 32M92 67l-16-9m411 1 18-20m-3 39 22-8" fill="none" strokeWidth="7"/>
      </g>
      <use href="#letters" stroke={ink} strokeWidth="33" y="8"/>
      <use href="#letters" stroke={paper} strokeWidth="29"/>
      <use href="#letters" stroke={ink} strokeWidth="14" y="6"/>
      <use href="#letters" stroke={ink} strokeWidth="13"/>
      <text x="306" y="146" textAnchor="middle" letterSpacing="-3" fontSize="180" textLength="192" lengthAdjust="spacingAndGlyphs" fill={gold}>SF</text>
      <text x="310" y="261" textAnchor="middle" letterSpacing="-3" fontSize="149" textLength="554" lengthAdjust="spacingAndGlyphs" fill={red} stroke={ink} strokeWidth="12" paintOrder="stroke">Wrapped</text>
      <g transform="translate(423 67) rotate(18 37 37)" stroke={ink} strokeWidth="5" fill={paper}>
        <path d="M2 20 33 3Q37 1 42 3L71 18Q75 20 75 25V54Q75 60 70 62L42 77Q38 79 33 77L5 63Q1 61 1 56Z"/>
        <path d="M38 38 75 20V55Q75 60 70 62L38 78Z" fill="#aedbf4"/>
        <path d="M2 20 38 38V76" fill="none"/>
        <g fill={ink} stroke="none">
          <ellipse cx="38" cy="20" rx="8" ry="4.5"/>
          <circle cx="11" cy="35" r="4.4"/><circle cx="27" cy="43" r="4.4"/>
          <circle cx="11" cy="54" r="4.4"/><circle cx="27" cy="62" r="4.4"/>
          <circle cx="48" cy="60" r="4.5"/><circle cx="56" cy="49" r="4.5"/><circle cx="65" cy="38" r="4.5"/>
        </g>
      </g>
    </g>
  </svg>
}

function Tower({ x, y, scale }: { x: number; y: number; scale: number }) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`} strokeWidth="3">
    <path d="M-53 369h105l9 23H-62Z" fill="#8391a3"/>
    {[-37, 37].map(i => <g key={i} transform={`translate(${i})`}>
      <path d="M-10 370-7 13H7L12 370Z" fill="#e54737"/>
      <path d="M-7 13H0L-1 370H-10Z" fill="#ff8060" stroke="none"/>
      <path d="M-9 16V5H9V16ZM0 5V-9" fill={red}/>
    </g>)}
    {[23, 52, 90, 138, 196, 267, 329].map((y, i) => <path key={y} d={`M-29 ${y}h58v${8+i}h-58Z`} fill={red}/>)}
  </g>
}

function Bridge() {
  return <g stroke={ink} strokeWidth="3.2" fill="none">
    {[0, 1].map(i => <g key={i} transform={i ? 'matrix(.846 0 0 1 89 0)' : undefined}>
      <path d="M-110 273Q-14 235 82 87Q248 457 341 300Q405 401 557 450" strokeWidth="7"/>
      <path d="M-110 273Q-14 235 82 87Q248 457 341 300Q405 401 557 450" stroke={red} strokeWidth="3.5"/>
      {Array.from({ length: 13 }, (_, j) => {
        const t = (j + 1) / 14
        const x = 82 + 332 * t - 73 * t * t
        return <path key={j} d={`M${x} ${87+740*t-527*t*t}V${318 + x * .232}`} stroke="#a43d36" strokeWidth="2.3"/>
      })}
      <path d="M-92 265v42M-70 252v60M-48 235v75M-26 218v96M-4 198v120M17 174v149M38 148v181M60 120v213M364 330v74M392 357v55M420 379v39M450 398v27M487 419v14" stroke="#a43d36" strokeWidth="2.4"/>
    </g>)}
    <Tower x={120} y={76} scale={1.03}/>
    <Tower x={359} y={295} scale={.48}/>
    <path d="M-10 315 562 450v7L-10 347Z" fill="#b9413a"/>
    <path d="M-10 306 560 449 0 326Z" fill={red}/>
    <path d="M-10 300 550 447" strokeWidth="2.4"/>
    <path d="m-4 333 22 15 23-8 23 16 21-7 24 14 22-5 22 13 25-5 20 12 23-3 21 11 22-3 20 10 25-2" strokeWidth="2"/>
    <path d="M73 459h22v-128H74Zm265 17h10v-69h-10Z" fill={red}/>
  </g>
}

function House({ x, y, color, shadow }: { x: number; y: number; color: string; shadow: string }) {
  return <g transform={`translate(${x} ${y})`} stroke={ink} strokeWidth="3" fill={color}>
    <path d="M0 65 58 5 112 64 148 96v146H0Z"/>
    <path d="m110 64 38 31v147h-38Z" fill={shadow}/>
    <path d="M58 6 110 13 152 94 109 64Z" fill="#536480"/>
    <path d="m-8 66 66-66 61 66-9 5-52-55L0 72Z" fill={paper}/>
    <path d="M41 60V46Q58 18 75 46V60Z" fill={paper}/>
    <path d="M49 60V48Q58 34 67 48V60Z" fill="#6487a0"/>
    <path d="M-4 68h117v8H-4Zm0 66h117v7H-4Z" fill={paper}/>
    {[0, 63].map(offset => <g key={offset} transform={`translate(0 ${offset})`}>
      <path d="M7 88 17 78h38l10 10v38l-9 8H16l-9-8Z"/>
      {[12, 30, 48, 80].map(x => <g key={x} fill={paper} strokeWidth="2">
        <path d={`M${x-2} 86h17v39h-17Z`}/>
        <path d={`M${x+1} 90h11v31h-11Zm0 10h11`} fill="#527094"/>
      </g>)}
    </g>)}
    <path d="M75 206v-54h25v54Z" fill={shadow}/>
    <path d="M80 174v-15h15v15Z" fill="#6386a6"/>
    <path d="M68 222v-7h4v-7h4v-6h25v6h4v7h4v7Z" fill={paper}/>
    <path d="M-3 196H65v8H-3Z" fill={paper}/>
  </g>
}

export function Scenery() {
  return <div className="scenery" aria-hidden>
    <svg width="0" height="0">
      <defs>
        <path id="cloud" d="M8 77Q-8 75 6 63Q15 56 32 57Q32 32 63 37Q81-17 128 9Q146 18 147 40Q179 28 191 55Q218 51 226 69Q231 78 215 78Z"/>
        <path id="bird" d="M0 3Q14-3 24 11Q29-3 46 0" fill="none"/>
      </defs>
    </svg>
    {['one','two','three','four'].map(item => <svg key={item} viewBox="-3 -3 236 86" className={`cloud ${item}`}><use href="#cloud"/></svg>)}
    <svg className="birds" viewBox="0 0 130 100" fill="none" stroke={ink} strokeWidth="4" strokeLinecap="round">
      <use href="#bird" transform="translate(4 14) rotate(-10)"/>
      <use href="#bird" transform="translate(68 40) rotate(12) scale(1.15)"/>
      <use href="#bird" transform="translate(34 78) scale(.65)"/>
    </svg>
    <svg className="bay" viewBox="0 0 1440 600" preserveAspectRatio="none" strokeLinejoin="round" strokeLinecap="round">
      <path d="M0 438Q164 338 255 389Q332 363 411 407Q480 391 612 451L735 463 0 490Z" fill="#81b5b3" stroke="#527d8c" strokeWidth="3"/>
      <path d="M794 458Q965 406 1069 406Q1257 290 1441 355V482Z" fill="#87bbb3" stroke="#527d8c" strokeWidth="3"/>
      <g fill="#92bbcd" stroke="#466482" strokeWidth="2.7">
        <path d="M932 459v-39h27v-29h39v53h12v-70h28v-28h29v57h14V278q0-38 18-38t18 38v92h23v-59h41v44h20v-29h27v131Z"/>
        <path d="M968 462v-37h35v-20h43v17h23v-46h46v-39h34v81h30v-47h44V241h34v70h48v144Z" fill="#6a9db8"/>
        <path d="m1133 406 55-223 40 224Z" fill="#f9efcf"/>
        <path d="m1188 183-5 225h45Z" fill="#83a7bb"/>
        <path d="M1186 267v27m-12 0h25m-29 17h32m-36 18h38m-41 18h44M1091 273v82m14-82v82m-87 32v16m28-45v36m188-136v37m12-37v37"/>
      </g>
      <path d="M0 452Q345 444 720 453T1440 447V600H0Z" fill="#62c4d4" stroke={ink} strokeWidth="3"/>
      <path d="M0 528Q200 502 461 542T946 525L1440 521V600H0Z" fill="#37a9c5"/>
      <Bridge/>
      <g fill="none" stroke={paper} strokeWidth="4">
        {Array.from({length: 33}, (_, i) => <path key={i} d={`M${(i*223)%1087} ${463+(i*41)%136}q13 3 ${18+(i*23)%48} 0`}/>)}
      </g>
      <g transform="translate(656 481) rotate(-5)" stroke={ink} strokeWidth="3">
        <path d="M-38 24Q0 30 39 22L24 37H-24Z" fill={red}/>
        <path d="M5 23V-38L-28 17H4M11-20V17H31Z" fill={paper}/>
      </g>
      <path d="M873 531Q922 460 1022 426Q1169 358 1440 287V600H862Z" fill="#92c76b" stroke={ink} strokeWidth="3"/>
      <g stroke={ink} strokeWidth="3.5" fill="#368273">
        {[[1044,407],[1076,394],[1269,324],[1410,286],[995,474]].map(([x,y]) => <g key={x} transform={`translate(${x} ${y})`}>
          <path d="M0 24Q-28 26-18-17Q-4-109 14-43Q36 20 0 24Z"/>
          <path d="M0 48v-64m0 26-10-13" fill="none"/>
        </g>)}
      </g>
      <House x={1331} y={228} color="#ffca52" shadow="#ed9357"/>
      <House x={1206} y={275} color="#fa8e88" shadow="#c85862"/>
      <House x={1081} y={321} color="#72d3be" shadow="#499899"/>
      <path d="M835 600Q1179 510 1440 399V600Z" fill="#ffdaab" stroke={ink} strokeWidth="4"/>
      <path d="M921 600Q1205 520 1440 422V600Z" fill="#6f879c" stroke={ink} strokeWidth="3"/>
      <path d="M1049 605Q1302 521 1440 460" stroke="#ffe4a1" strokeDasharray="49 26" strokeWidth="6" fill="none"/>
      <g stroke={ink} strokeWidth="4">
        <path d="M-5 405Q40 393 69 442Q113 428 141 479Q170 465 211 510Q264 512 323 600H-5Z" fill="#439975"/>
        <path d="M-8 471Q65 472 74 508Q129 493 154 543Q189 537 210 569Q270 553 349 604H-8ZM790 605Q833 558 872 566Q897 516 940 539Q964 485 1013 512Q1042 481 1095 517L872 605ZM1217 603Q1264 549 1312 555Q1325 521 1368 531Q1398 474 1445 497V605Z" fill="#8ac857"/>
        <path d="M-9 539Q34 508 69 562Q116 549 138 610M1327 608Q1339 553 1386 568Q1392 543 1445 547" fill="#368470"/>
      </g>
      <path d="m112 526 6 9 7-14m307 45q6 7 13 0t13 0m430-51q6 7 13 0t13 0m63 35 8 10 8-16m357 15 8 11 7-14M294 498q8 7 14 0t14 0" fill="none" stroke={ink} strokeWidth="3"/>
    </svg>
  </div>
}
