<script>
  import { translate as tr } from '../i18n/index.js';
  const wikiLinks = $derived([
    { id: 'openWiki', dialog: 'wiki', label: $tr("Header.entites"), icon: 'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15' },
    { id: 'learnHeader', dialog: 'learn', label: $tr("App.comportements"), icon: 'M2 12h5l3-9 4 18 3-9h5' },
  ]);
</script>

<header>
  <svg class="scene" viewBox="0 0 1100 220" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="fog" cx=".62" cy=".53" r=".55">
        <stop stop-color="#b6d6c6" /><stop offset=".35" stop-color="#5a8787" /><stop
          offset=".8"
          stop-color="#203e4a"
        /><stop offset="1" stop-color="#0b141a" />
      </radialGradient>
      <linearGradient id="edge">
        <stop stop-color="#0b141a" /><stop offset=".43" stop-color="#0b141a" stop-opacity="0" />
      </linearGradient>
      <linearGradient id="roof" x2="0" y2="1">
        <stop stop-color="#25393e" /><stop offset="1" stop-color="#090e12" />
      </linearGradient>
      <radialGradient id="lamp">
        <stop stop-color="#ffbf62" stop-opacity=".55" /><stop
          offset="1"
          stop-color="#ffb24c"
          stop-opacity="0"
        />
      </radialGradient>
      <pattern id="wall" width="8" height="4" patternUnits="userSpaceOnUse">
        <path fill="#142327" d="M0 0h8v4H0z" /><path stroke="#294045" stroke-width=".65" d="M0 0h8" />
      </pattern>
      <path
        id="pine"
        d="M0-150l-9 32 6-4-15 26 12-6-21 29 18-8-21 28 17-5-26 30 21-7-27 28 41-10V3h8v-20L41-6 15-35l18 6-21-26 19 5-23-32 19 11-22-32 13 5-15-26 6 6Z"
      />
      <g id="window" stroke="#080f13" stroke-width="2.6">
        <path d="M0 0h16v26H0z" /><path stroke-width="1.6" d="M0 12h16M8 0v26M-2 27h20" />
      </g>
      <filter id="film">
        <feTurbulence type="fractalNoise" baseFrequency=".59" numOctaves="3" stitchTiles="stitch" />
      </filter>
    </defs>
    <path fill="url(#fog)" d="M0 0h1100v220H0z" />
    <circle cx="622" cy="72" r="44" fill="#e1edcf" />
    <path fill="#527979" opacity=".58" d="M350 67l240-8 71 8 98-3-161 14zm140-24 112-7 125 11-104-4-29 5z" />
    <g fill="#385960">
      <use href="#pine" transform="translate(0 158) scale(0.41)" /><use
        href="#pine"
        transform="translate(29 163) scale(0.20)"
      /><use href="#pine" transform="translate(40 171) scale(0.57)" /><use
        href="#pine"
        transform="translate(67 176) scale(0.77)"
      /><use href="#pine" transform="translate(79 175) scale(0.32)" /><use
        href="#pine"
        transform="translate(100 167) scale(0.29)"
      /><use href="#pine" transform="translate(131 169) scale(0.55)" /><use
        href="#pine"
        transform="translate(150 170) scale(0.43)"
      /><use href="#pine" transform="translate(163 160) scale(0.25)" /><use
        href="#pine"
        transform="translate(174 170) scale(0.26)"
      /><use href="#pine" transform="translate(211 169) scale(0.20)" /><use
        href="#pine"
        transform="translate(214 178) scale(0.52)"
      /><use href="#pine" transform="translate(242 166) scale(0.67)" /><use
        href="#pine"
        transform="translate(258 173) scale(0.55)"
      /><use href="#pine" transform="translate(282 165) scale(0.79)" /><use
        href="#pine"
        transform="translate(302 169) scale(0.40)"
      /><use href="#pine" transform="translate(314 158) scale(0.57)" /><use
        href="#pine"
        transform="translate(347 168) scale(0.38)"
      /><use href="#pine" transform="translate(352 176) scale(0.30)" /><use
        href="#pine"
        transform="translate(379 178) scale(0.42)"
      /><use href="#pine" transform="translate(401 171) scale(0.72)" /><use
        href="#pine"
        transform="translate(411 173) scale(0.40)"
      /><use href="#pine" transform="translate(426 159) scale(0.68)" /><use
        href="#pine"
        transform="translate(457 169) scale(0.70)"
      /><use href="#pine" transform="translate(470 158) scale(0.29)" /><use
        href="#pine"
        transform="translate(495 172) scale(0.27)"
      /><use href="#pine" transform="translate(511 173) scale(0.20)" /><use
        href="#pine"
        transform="translate(538 166) scale(0.70)"
      /><use href="#pine" transform="translate(559 168) scale(0.76)" /><use
        href="#pine"
        transform="translate(572 179) scale(0.45)"
      /><use href="#pine" transform="translate(585 158) scale(0.23)" /><use
        href="#pine"
        transform="translate(613 171) scale(0.46)"
      /><use href="#pine" transform="translate(626 165) scale(0.30)" /><use
        href="#pine"
        transform="translate(647 165) scale(0.65)"
      /><use href="#pine" transform="translate(667 160) scale(0.51)" /><use
        href="#pine"
        transform="translate(678 168) scale(0.65)"
      /><use href="#pine" transform="translate(700 168) scale(0.78)" /><use
        href="#pine"
        transform="translate(718 174) scale(0.48)"
      /><use href="#pine" transform="translate(740 166) scale(0.60)" /><use
        href="#pine"
        transform="translate(769 167) scale(0.80)"
      /><use href="#pine" transform="translate(773 164) scale(0.22)" /><use
        href="#pine"
        transform="translate(801 171) scale(0.38)"
      /><use href="#pine" transform="translate(821 169) scale(0.28)" /><use
        href="#pine"
        transform="translate(835 166) scale(0.80)"
      /><use href="#pine" transform="translate(857 172) scale(0.72)" /><use
        href="#pine"
        transform="translate(886 168) scale(0.42)"
      /><use href="#pine" transform="translate(897 167) scale(0.53)" /><use
        href="#pine"
        transform="translate(925 175) scale(0.43)"
      /><use href="#pine" transform="translate(938 166) scale(0.34)" /><use
        href="#pine"
        transform="translate(964 175) scale(0.33)"
      /><use href="#pine" transform="translate(977 160) scale(0.74)" /><use
        href="#pine"
        transform="translate(995 165) scale(0.47)"
      /><use href="#pine" transform="translate(1021 179) scale(0.36)" /><use
        href="#pine"
        transform="translate(1031 173) scale(0.77)"
      /><use href="#pine" transform="translate(1060 172) scale(0.58)" /><use
        href="#pine"
        transform="translate(1075 175) scale(0.35)"
      /><use href="#pine" transform="translate(1095 167) scale(0.19)" />
    </g><g fill="#1c373d">
      <use href="#pine" transform="translate(10 187) scale(0.77)" /><use
        href="#pine"
        transform="translate(44 193) scale(0.84)"
      /><use href="#pine" transform="translate(57 185) scale(0.56)" /><use
        href="#pine"
        transform="translate(83 193) scale(0.67)"
      /><use href="#pine" transform="translate(121 206) scale(0.95)" /><use
        href="#pine"
        transform="translate(154 204) scale(0.79)"
      /><use href="#pine" transform="translate(186 203) scale(0.70)" /><use
        href="#pine"
        transform="translate(214 202) scale(0.49)"
      /><use href="#pine" transform="translate(237 204) scale(0.63)" /><use
        href="#pine"
        transform="translate(250 206) scale(0.87)"
      /><use href="#pine" transform="translate(279 200) scale(0.95)" /><use
        href="#pine"
        transform="translate(318 199) scale(0.47)"
      /><use href="#pine" transform="translate(352 193) scale(0.60)" /><use
        href="#pine"
        transform="translate(364 188) scale(0.28)"
      /><use href="#pine" transform="translate(406 206) scale(0.55)" /><use
        href="#pine"
        transform="translate(423 190) scale(0.23)"
      /><use href="#pine" transform="translate(452 193) scale(0.24)" /><use
        href="#pine"
        transform="translate(485 195) scale(0.51)"
      /><use href="#pine" transform="translate(501 192) scale(0.74)" /><use
        href="#pine"
        transform="translate(538 186) scale(0.92)"
      /><use href="#pine" transform="translate(562 196) scale(0.34)" /><use
        href="#pine"
        transform="translate(587 201) scale(0.96)"
      /><use href="#pine" transform="translate(612 190) scale(0.86)" /><use
        href="#pine"
        transform="translate(640 187) scale(0.79)"
      /><use href="#pine" transform="translate(675 193) scale(0.88)" /><use
        href="#pine"
        transform="translate(714 196) scale(0.59)"
      /><use href="#pine" transform="translate(719 185) scale(0.20)" /><use
        href="#pine"
        transform="translate(764 201) scale(0.46)"
      /><use href="#pine" transform="translate(786 200) scale(0.71)" /><use
        href="#pine"
        transform="translate(817 190) scale(0.43)"
      /><use href="#pine" transform="translate(826 188) scale(0.89)" /><use
        href="#pine"
        transform="translate(868 195) scale(0.92)"
      /><use href="#pine" transform="translate(905 204) scale(0.94)" /><use
        href="#pine"
        transform="translate(932 202) scale(0.96)"
      /><use href="#pine" transform="translate(940 205) scale(0.61)" /><use
        href="#pine"
        transform="translate(986 185) scale(0.76)"
      /><use href="#pine" transform="translate(1003 195) scale(0.39)" /><use
        href="#pine"
        transform="translate(1028 198) scale(0.68)"
      /><use href="#pine" transform="translate(1068 188) scale(0.31)" /><use
        href="#pine"
        transform="translate(1095 186) scale(0.22)"
      />
    </g>
    <path d="M0 160Q350 146 523 169T1100 162V220H0" fill="#11232b" />
    <path fill="url(#wall)" d="M652 102h250v84H652z" /><path
      fill="#0b1417"
      d="M860 73V26h17v46M857 26h23v5h-23z"
    />
    <path fill="url(#roof)" stroke="#0a1013" stroke-width="4" d="M636 103l48-55h182l57 55z" />
    <path
      fill="url(#wall)"
      stroke="#0c1416"
      stroke-width="4"
      d="M670 184V89l46-48 48 48v95M792 184V80l52-58 52 58v104"
    />
    <path fill="none" stroke="#081013" stroke-width="8" d="M657 101l59-63 63 63M781 90l63-70 65 70" />
    <path
      fill="none"
      stroke="#77948e"
      stroke-width="1.5"
      d="M655 97l61-65 64 63M778 87l66-73 68 74M642 98l44-54h18"
    />
    <g transform="translate(699 78)">
      <use href="#window" x="0" fill="#ffcd85" /><use href="#window" x="19" fill="#274348" />
    </g><g transform="translate(827 61)">
      <use href="#window" x="0" fill="#274348" /><use href="#window" x="19" fill="#274348" />
    </g><g transform="translate(811 112)">
      <use href="#window" x="0" fill="#274348" /><use href="#window" x="19" fill="#274348" /><use
        href="#window"
        x="38"
        fill="#ffcd85"
      />
    </g><g transform="translate(674 138)">
      <use href="#window" x="0" fill="#274348" /><use href="#window" x="19" fill="#274348" />
    </g><g transform="translate(750 138)"><use href="#window" x="0" fill="#ffcd85" /></g>
    <path
      d="M634 129l26-17h132l18 17zM644 130h155v5H644zM655 132h5v52h-5zM723 132h5v52h-5zM785 132h5v52h-5zM738 136h4v48h-4z"
      fill="#080f14"
    />
    <path stroke="#081014" stroke-width="4" d="M644 166h87m49 0h124M633 182h299" />
    <path d="M737 182h43l29 38H674z" fill="#3c5455" />
    <g fill="url(#lamp)">
      <circle cx="706" cy="90" r="41" /><circle cx="758" cy="149" r="39" /><circle cx="857" cy="124" r="44" />
    </g>
    <path d="M0 176Q410 161 733 192L680 220H0ZM1100 161L786 188l45 32h269Z" fill="#0b161a" />
    <g fill="#081115">
      <use href="#pine" transform="translate(495 192) scale(1.63)" /><use
        href="#pine"
        transform="translate(412 182) scale(1.2)"
      /><use href="#pine" transform="translate(563 191) scale(.85)" /><use
        href="#pine"
        transform="translate(983 193) scale(1.55)"
      /><use href="#pine" transform="translate(1051 193) scale(1.18)" />
    </g>
    <path d="M583 198l4-21-3 6-2-2 5-19 5-5q-5-14 3-14 7 0 3 14l5 5 5 19-4 1-3-8 4 24z" fill="#060d10" />
    <path d="M225 175Q428 151 639 186L380 175zM920 167l-167 29 337-27z" fill="#bbded7" opacity=".11" />
    <path filter="url(#film)" opacity=".21" d="M0 0h1100v220H0Z" /><path
      fill="url(#edge)"
      d="M0 0h1100v220H0Z"
    />
  </svg>
  <div class="copy">
    <div>
      <h1>{$tr("Header.carnet_d_enquete")}</h1>
      <small class="sub"><i></i> {$tr("Header.phasmophobia_version_0_21")}</small>
    </div>
    <div class="wikiLinks" role="group" aria-labelledby="wikiLinksTitle">
      <span id="wikiLinksTitle">{$tr("Header.wiki")}</span>
      {#each wikiLinks as link}
        <button id={link.id} type="button" aria-label={link.label + (" " + $tr("Header.wiki_2"))}
          aria-haspopup="dialog" aria-controls={link.dialog}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
            <path d={link.icon} />
          </svg>
          {link.label}
        </button>
      {/each}
    </div>
  </div>
</header>

<style>
  .copy {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 14px;
  }
  header .copy .wikiLinks {
    flex-direction: row;
    align-items: center;
    gap: 6px;
    padding: 5px;
    border: 1px solid var(--stroke);
    border-radius: 12px;
    background: #0b151af2;
  }
  #wikiLinksTitle {
    padding: 0 8px;
    font: 700 0.8rem var(--mono);
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--chosen);
  }
  .wikiLinks :is(#openWiki, #learnHeader) {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    min-height: 44px;
    padding: 8px 12px;
    font: 650 0.93rem var(--sans);
    color: var(--paper);
    background: var(--btn);
    border: 1px solid var(--stroke);
    border-radius: 8px;
  }
  .wikiLinks svg {
    color: var(--aux);
  }
  .wikiLinks :is(#openWiki, #learnHeader):is(:hover, :focus-visible) {
    background: var(--soft);
    border-color: var(--chosen);
    color: var(--chosen);
  }
  @media (width > 52rem) {
    header svg.scene {
      right: clamp(18rem, 50% - 7rem, 22rem);
      mask-image: linear-gradient(to right, black 80%, transparent);
    }
    header .copy {
      background: linear-gradient(to right, #0b141a 14rem, transparent 26rem);
    }
  }
  @media (max-width: 52rem) {
    header .copy .wikiLinks {
      width: 100%;
    }
    .wikiLinks :is(#openWiki, #learnHeader) {
      flex: 1 0 auto;
      font-size: 0.87rem;
      padding: 6px;
    }
  }
  @media (max-width: 24rem) {
    .wikiLinks :is(#openWiki, #learnHeader) {
      flex-direction: column;
      gap: 3px;
      font-size: 0.8rem;
    }
    #wikiLinksTitle {
      padding: 0 3px;
    }
  }
</style>
