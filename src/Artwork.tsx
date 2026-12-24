const ink = '#202d48'
const paper = '#fff9e8'
const gold = '#ffcf41'
const red = '#ff604c'

export function Logo() {
  return <svg className="logo" viewBox="0 0 700 326" aria-hidden="true"
    strokeLinejoin="round" strokeLinecap="round">
    <defs>
      <path id="shine" d="M0-24Q4-3 19 0Q4 4 0 24Q-4 4-19 0Q-4-3 0-24Z"/>
      <g id="letters" letterSpacing="-5">
        <text x="46" y="280" fontSize="188" textLength="429" lengthAdjust="spacingAndGlyphs">Series</text>
        <text x="491" y="280" fontSize="203" textLength="154" lengthAdjust="spacingAndGlyphs" fill={gold}>M</text>
      </g>
    </defs>
    <g stroke={ink} strokeWidth="5" fill={gold}>
      <use href="#shine" transform="translate(148 100) rotate(-9) scale(1.1)"/>
      <use href="#shine" transform="translate(100 125) scale(.5)" fill={paper}/>
      <use href="#shine" transform="translate(508 58) scale(.7)" fill={paper}/>
      <use href="#shine" transform="translate(678 227) rotate(9) scale(.85)"/>
      <use href="#shine" transform="translate(22 200) scale(.68)"/>
      <path d="m208 81 22 16m4-48 14 28M448 60l16-22m1 43 23-8" fill="none" strokeWidth="8"/>
      <path d="M294 125Q224 93 196 180M415 112Q469 96 498 153" fill="none" strokeWidth="16"/>
    </g>
    <g transform="rotate(-10 350 100)" stroke={ink} strokeWidth="6">
      <path d="M273 52Q273 42 283 39L327 18Q337 14 349 18L422 41Q433 44 433 57V155L381 191L283 168Q273 167 273 154Z" fill="#ff9170"/>
      <path d="M381 69L432 48V155L381 191Z" fill="#cc3a36"/>
      <path d="M273 53Q273 40 288 44L370 62Q383 65 383 78V191L283 168Q273 166 273 154Z" fill={red}/>
      <g fill={paper} stroke="none">
        <ellipse cx="329" cy="34" rx="10" ry="5"/>
        <ellipse cx="378" cy="46" rx="10" ry="5"/>
        <ellipse cx="419" cy="69" rx="6" ry="8"/>
        <ellipse cx="407" cy="98" rx="6" ry="8"/>
        <ellipse cx="395" cy="128" rx="6" ry="8"/>
      </g>
      <g transform="rotate(9 329 110)">
        <g fill={ink} stroke="none">
          <ellipse cx="311" cy="91" rx="6.7" ry="15"/>
          <ellipse cx="348" cy="91" rx="6.7" ry="15"/>
          <ellipse cx="300" cy="110" rx="10" ry="5" fill="#ffafa0"/>
          <ellipse cx="359" cy="110" rx="10" ry="5" fill="#ffafa0"/>
        </g>
        <path d="M309 114Q329 123 350 112Q347 140 330 140Q316 140 309 114Z" strokeWidth="4" fill={ink}/>
        <path d="M319 130Q330 122 342 130Q331 146 319 130" fill="#ff9787" stroke="none"/>
      </g>
    </g>
    <g transform="rotate(-4 350 210)" stroke={ink} fill={paper}>
      <use href="#letters" strokeWidth="22" y="11" x="1"/>
      <use href="#letters" strokeWidth="20"/>
      <use href="#letters" stroke="none"/>
    </g>
    {[0,1].map(i => <g key={i} transform={i ? 'translate(524 126) rotate(-7)' : 'translate(200 163) rotate(-4)'}
      stroke={ink} fill={paper} strokeWidth="5">
      <path d="M-38 9Q-42-20-18-22Q-6-33 10-25Q32-27 37-6Q44 20 29 20Q22 20 20 13Q21 26 9 26Q-3 26-4 16Q-7 27-18 25Q-27 23-26 12Q-33 21-38 9Z"/>
      <path d="M-26 12Q-26 3-23-2M-4 16V0M20 13L17-2" fill="none" strokeWidth="4"/>
    </g>)}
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
