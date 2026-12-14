// Inlined with the game so the single-file pages also carry their own HUD.
export const hudStyle = `
  #stage {
    --safe-top: max(12px, env(safe-area-inset-top)); --safe-left: max(14px, env(safe-area-inset-left));
    --safe-right: max(14px, env(safe-area-inset-right)); --safe-bottom: max(14px, env(safe-area-inset-bottom));
    --hud-dark: #171d1de8; --hud-cream: #fff3d6; --pixel: 'Pixelify Sans',ui-monospace,monospace;
  }
  #stage kbd { display: inline-block; box-sizing: border-box; color: var(--hud-cream); border: 1px solid #c2c7b5a8;
    min-width: 17px; padding: 2px 3px; text-align: center; font: 600 11px/1 ui-monospace,monospace; border-radius: 3px; }
  #stage :is(.life-shortcuts,.game-actions,.drive-controls) button { -webkit-tap-highlight-color: transparent; }
  #stage .life-shortcuts button[hidden], #stage .game-actions button[hidden] { display: none; }
  #stage.armed .gear-key { color:#ffdd91; border-color:#f3c36c; }
  #stage .gear-key[hidden] { display:none; }
  #stage.armed .game-actions { opacity:1;visibility:visible;pointer-events:auto; }
  #stage.armed::after { content:''; position:absolute; z-index:1; pointer-events:none;
    top:50%; left:50%; width:10px; height:10px; transform:translate(-50%,-50%);
    border:2px solid #fff8d8; border-radius:50%; box-shadow:0 0 0 1px #252420, inset 0 0 0 1px #252420; }
  #stage .game-actions [data-action="fire"] { color:#ffdc94; border-color:#e9c888; }
  #stage.cat-toss .gear-key, #stage.cat-toss .game-actions [data-action="fire"] { color:#bdfff0; border-color:#64ccba; }
  #stage.cat-toss::after { border-color:#b4f5df; }
  #stage.driving .gear-key { display:none; }
  #stage :is(#title,#caption) {
    top: auto; left: auto; right: 4%; max-width: 87%; padding: 0;
    text-align: right; color: var(--chapter-ink,#ffd288); line-height: 1;
    transition: opacity .55s ease-out, transform .55s ease-out;
  }
  #stage #title { bottom: 23%; }
  #stage #caption { bottom: max(100px,14%); }
  #stage :is(#title,#caption).off { transform: translateY(5px); }
  #stage:has(#caption:not(.off)) #title.off,
  #stage:has(#title:not(.off)) #caption.off { transition: none; }
  #stage #title-main, #stage #caption span {
    display: block; padding: 0 .08em .08em 0;
    font: italic 900 clamp(36px,calc(54 * var(--u,1px)),88px)/.98 Georgia,'Times New Roman',serif;
    letter-spacing: -.055em; -webkit-text-stroke: .082em #211d20; paint-order: stroke fill;
    text-shadow: .045em .065em 0 #211d20,.06em .095em 0 #211d20,0 .11em .14em #140e146b;
  }
  #stage #caption span { font-size: clamp(25px,calc(36 * var(--u,1px)),57px); }
  #stage :is(#title-top,#caption small) {
    display: flex; align-items: center; justify-content: flex-end; gap: .65em; margin-bottom: .45em;
    color: #fff3d7; font: bold clamp(10px,calc(11 * var(--u,1px)),17px)/1.1 'Pixelify Sans',monospace;
    text-transform: uppercase; letter-spacing: .16em;
  }
  #stage :is(#title-top,#caption small)::before { content: ''; width: 2.1em; height: 2px; background: var(--chapter-ink); box-shadow: 1px 1px #211d20; }
  #stage :is(#title-top,#caption small):empty { display: none; }
  #stage #title-sub { margin-top: .35em; color: #fff3db; font-size: clamp(12px,calc(15 * var(--u,1px)),23px); }
  #stage #hint { bottom: calc(var(--safe-bottom) + 4px); left: var(--safe-left); right: auto;
    padding: 10px 14px; border-left: 3px solid var(--chapter-ink); text-align: left; border-radius: 1px;
    background: linear-gradient(90deg,#101b1de8,#11191acc 85%,#11191aa6); color: var(--hud-cream);
    font: 500 clamp(13px,1.18vw,17px)/1.3 var(--pixel); text-shadow: 1px 1px #171715; transition: opacity .28s; }
  #stage #hint span { display: flex; gap: .5em; align-items: center; }
  #stage #hint i { width: 2px; height: 2px; background: #f8eaca9c; }
  #stage #hint .hint-route { margin-top: 5px; font-size: .92em; color: #f4ecd9; }
  #stage #hint b { color: #ffd36e; font: 14px/1 system-ui,sans-serif; }
  #stage #hint b:last-of-type { color: #93f1d2; }
  #stage #hint .fingers { display: none; }
  #stage:has(.life-radar:not([hidden])) #hint { left: calc(var(--safe-left) + 160px); }
  #stage:has(.game-actions.nearby, #caption:not(.off)) #hint { visibility: hidden; }
  #stage:has(.game-actions.touch) #hint .keys { display: none; }
  #stage:has(.game-actions.touch) #hint .fingers { display: flex; }
  #stage .game-actions { position: absolute; right: var(--safe-right); bottom: var(--safe-bottom);
    z-index: 3; display: flex; gap: 6px; opacity: 0; visibility: hidden; pointer-events: none; transition: opacity .15s; }
  #stage .game-actions:is(.active,.nearby) { visibility: visible; opacity: 1; }
  #stage .game-actions.nearby:not(.active) button:not([data-action="interact"]) { visibility: hidden; }
  .game-actions button { pointer-events: auto; border: 1px solid #eee3c57a; border-bottom-width: 2px;
    background: #121918bf; color: #fbf4df; height: 34px; border-radius: 5px; padding: 0 9px; cursor: pointer;
    font: 500 14px/1 var(--pixel); text-shadow: 0 1px 1px #0008; touch-action: none; }
  .game-actions:not(.touch) button:not([data-action="interact"])::before { content: attr(aria-keyshortcuts);
    font: 600 10px/1 ui-monospace,monospace; color: var(--chapter-ink); text-transform: uppercase; margin-right: 5px; }
  .game-actions button:active,.game-actions button[aria-pressed="true"] { background: #786342e6; }
  .game-actions button:focus-visible { outline: 2px solid white; outline-offset: 3px; }
  #stage .game-actions [data-action="interact"] { position: absolute; right: 0; bottom: calc(100% + 10px);
    width: max-content; max-width: min(90vw,420px); height: auto; min-height: 46px; padding: 7px 13px 7px 11px;
    background: #17201ef2; border: 1px solid #fff4ccbd; border-left: 4px solid #8ae6ce;
    color: #fff5d9; font: 500 clamp(16px,1.6vw,21px)/1.18 var(--pixel); box-shadow: 0 2px 0 #1117; }
  #stage .game-actions kbd { font-size: .85em; padding: 2px 5px; margin-right: 8px; }
  #stage .game-actions.touch kbd { display: none; }
  .game-actions.touch button:not([data-action="interact"]) { padding: 0; width: clamp(49px,14vw,67px);
    height: auto; aspect-ratio: 1; border-radius: 50%; font-size: 13px; background: #141e20b8; border-color: #f8edda99; }
  .game-actions.touch button:is(:active,[aria-pressed="true"]) { color: #111; background: var(--chapter-ink); }
  .life-stick { pointer-events: none; width: 90px; height: 90px; border: 2px solid #fff9da70; background: #15202659;
    border-radius: 50%; box-shadow: 0 1px 4px #17171445; position: absolute; z-index: 2; translate: -50% -50%; }
  .life-stick i { display: block; margin: 27px; height: 36px; border-radius: 50%; background: #fff9d9b8;
    box-shadow: 0 2px 4px #191d2277, inset 0 0 0 2px #fffdebbd; }
  .life-stick.fast { border-color: var(--chapter-ink); }
  .life-stick.fast i { background: var(--chapter-ink); }
  #stage:has(.game-actions.touch) #caption { bottom: max(155px,24%); }
  #stage.driving #caption { bottom: max(138px,24%); }
  #stage.driving .game-actions [data-action="interact"] { bottom: 0; }
  #stage.driving .game-actions { bottom: calc(var(--safe-bottom) + 62px); }
  #stage.driving #hint, #stage.driving .game-actions button:not([data-action="interact"]) { display: none; }
  @media (prefers-reduced-motion: reduce) {
    #stage :is(#title,#caption) { transition: none; }
    #stage :is(#title,#caption).off { transform: none; }
  }
  .life-ident, .life-radar, .life-shortcuts, .inventory-pickup {
    --ink: #171c1e; --cream: #fff2c8; position: absolute; z-index: 1;
    font-family: 'Pixelify Sans', ui-monospace, monospace;
  }
  .life-ident { top: calc(var(--safe-top) + 2px); left: var(--safe-left); pointer-events: none; color: #fff9e7; line-height: 1; }
  .life-ident h1 { margin: 0; font-size: clamp(20px, 2.3vw, 32px); font-weight: 600;
    text-shadow: -2px -1px var(--ink), 2px -1px var(--ink), -2px 2px var(--ink), 2px 2px var(--ink), 0 3px var(--ink); }
  .life-location { display: flex; align-items: center; gap: 7px; width: max-content; margin-top: 5px;
    padding: 3px 9px 3px 6px; background: linear-gradient(100deg,#11191be8,#11191bae);
    border-left: 3px solid var(--chapter-ink); color: var(--cream); font-size: 13px; }
  .life-location b { color: var(--chapter-ink); font-size: 11px; font-weight: 500; }
  .life-radar { left: var(--safe-left); bottom: calc(var(--safe-bottom) + 24px); width: clamp(78px, 9vw, 116px); aspect-ratio: 1;
    border-radius: 50%; padding: 3px; box-sizing: border-box; background: #171e1e; border: 2px solid #e3e3ce;
    box-shadow: 0 0 0 2px #222725, 1px 4px 4px #0009; pointer-events: none; }
  #stage .life-radar canvas { width: 100%; height: 100%; border-radius: 50%; image-rendering: pixelated; }
  .life-radar span { position: absolute; left: 50%; top: -8px; transform: translateX(-50%); background: #1b2423;
    color: var(--cream); padding: 0 3px; font: 600 12px 'Pixelify Sans',monospace; line-height: 1; }
  .destination { position: absolute; bottom: -24px; left: -2px; width: max-content; padding: 3px 6px;
    color: #ffde91; background: var(--hud-dark); font: 500 12px/1 var(--pixel); border-radius: 3px; }
  .destination::before { content: '◆ '; font: 10px/1 monospace; }
  .destination:empty { display: none; }
  #stage.cycling .life-radar { bottom: calc(var(--safe-bottom) + 90px); }
  .life-shortcuts { top: var(--safe-top); right: var(--safe-right); z-index: 3; display: flex; align-items: center; gap: 6px; }
  #stage .life-shortcuts button { position: static; display: flex; align-items: center; justify-content: center;
    min-width: 44px; width: auto; height: 44px; padding: 0 10px; gap: 7px; cursor: pointer; touch-action: manipulation;
    box-sizing: border-box; border: 1px solid #e9e2c4a8; border-bottom-width: 2px; border-radius: 6px; color: var(--hud-cream);
    background: linear-gradient(#293331e8,#141b1ae8); opacity: 1; box-shadow: 0 0 0 1px #161b1b,0 2px 3px #14161944;
    font: 500 16px/1 var(--pixel); transition: background-color .12s; }
  .life-shortcuts i { display: flex; }
  #stage .life-shortcuts svg { flex: none; width: 20px; height: 20px; }
  #stage .life-shortcuts #full { padding: 0; }
  #stage .life-shortcuts #full svg { width: 17px; height: 17px; }
  .life-shortcuts .gear-key i svg+svg, #stage.armed:not(.cat-toss) .gear-key i svg:first-child { display: none; }
  #stage.armed:not(.cat-toss) .gear-key i svg+svg { display: block; }
  #stage .life-shortcuts button:is(:hover,:focus-visible) { outline: 2px solid var(--chapter-ink); outline-offset: 2px; }
  #stage .life-shortcuts button:active { translate: 0 1px; }
  #stage .life-shortcuts button:disabled { opacity: .55; cursor: default; }
  #stage.driving .life-shortcuts .gear-key { display: none; }
  .life-radio { position: absolute; z-index: 2; right: var(--safe-right); top: calc(var(--safe-top) + 54px);
    display: flex; align-items: center; gap: 9px; max-width: min(270px,46vw); min-height: 46px;
    border: 1px solid #e9e2c46e; border-left: 3px solid #e9ce93; border-radius: 4px;
    background: var(--hud-dark); color: var(--hud-cream); padding: 5px 10px; cursor: pointer;
    text-align: left; font: 500 15px/1.15 var(--pixel); touch-action: manipulation; }
  .life-radio:is(:hover,:focus-visible) { outline: 2px solid var(--chapter-ink); outline-offset: 2px; }
  .life-radio svg { flex: none; width: 26px; height: 26px; }
  .life-radio span { min-width: 0; }
  .life-radio strong, .life-radio small { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .life-radio small { color: #e9ce93; font-size: 12px; }
  .life-radio[data-live="true"] { border-left-color: #8fe6be; }
  .life-radio[data-live="true"] small { color: #8fe6be; }
  .radio-display { padding: 10px 12px; background: #22382e; color: #d9edb7; border-radius: 4px;
    box-shadow: inset 1px 2px 2px #0c201b; text-align: center; overflow-wrap: anywhere; }
  .radio-band { display: flex; gap: 10px; align-items: center; font-size: 13px; text-transform: uppercase; }
  .radio-band i { flex: 1; height: 8px; border-bottom: 1px solid; background: repeating-linear-gradient(90deg,currentColor 0 1px,transparent 1px 5px); }
  .radio-band span::before { content: ''; display: inline-block; width: 7px; height: 7px; background: #86957c; margin-right: 5px; }
  .phone-radio[data-live="true"] .radio-band span::before { background: #8fe6a2; box-shadow: 0 0 5px #8fe6a28c; }
  .radio-cover { width: min(154px,32dvh,100%); aspect-ratio: 1; margin: 12px auto; display: grid; place-items: center; background: #1b2e26; }
  .radio-cover > * { grid-area: 1 / 1; }
  .radio-cover svg { width: 54%; height: 54%; }
  .radio-cover img { width: 100%; height: auto; }
  .radio-display strong { display: block; font: 600 20px/1.1 var(--pixel,'Pixelify Sans',monospace); }
  .radio-display small { display: block; margin-top: 4px; font: 13px/1.3 system-ui,sans-serif; }
  .radio-timeline:not([hidden]) { display: flex; align-items: center; gap: 7px; margin-top: 12px; font: 12px ui-monospace,monospace; }
  .radio-timeline progress { flex: 1; width: 0; height: 7px; accent-color: #cce7a3; }
  .phone-radio nav { margin-top: 12px; }
  .phone-radio nav[hidden] { display: none; }
  @media(max-height:480px) {
    .phone-screen .phone-radio:not([hidden]) h2 { margin: 7px 0; font-size: 22px; }
    .radio-display { display: grid; grid-template-columns: min(27dvh,30%) 1fr; gap: 6px 12px; align-items: center; text-align: left; }
    .radio-cover { grid-column: 1; grid-row: 1 / 4; width: 100%; margin: 0; }
    .radio-timeline:not([hidden]) { margin: 0; }
    .phone-radio nav { margin-top: 6px; }
  }
  @media(max-width:540px), (max-height:480px) {
    .life-radio { max-width: min(225px,58vw); padding: 5px 7px; font-size: 13px; gap: 6px; }
    #stage.driving .life-radio { max-width: 44vw; }
    .life-radio small { font-size: 11px; }
    #stage:has(.inventory-pickup:not(:empty)) .life-radio { visibility: hidden; }
  }
  @media(max-width:342px) {
    #stage:not(.driving) .life-radio { top: calc(var(--safe-top) + 102px); }
    .life-radio svg { display: none; }
  }
  .inventory-pickup { left: var(--safe-left); top: calc(var(--safe-top) + 68px); max-width: min(260px,calc(100% - 36px)); pointer-events: none;
    color: #fff3cb; font-size: 15px; line-height: 1.25; }
  .inventory-pickup:not(:empty) { display: flex; align-items: center; gap: 10px; padding: 8px 11px;
    background: #17201eee; border-left: 3px solid #88e3cb; border-radius: 2px; }
  .inventory-pickup svg { width: 28px; height: 28px; flex-shrink: 0; }
  .inventory-pickup small { display: block; color: #97eacf; font-size: 13px; }
  @media(prefers-reduced-motion:no-preference) {
    .inventory-pickup:not(:empty) { animation: bag-in .22s ease-out; }
    @keyframes bag-in { from { opacity: 0; transform: translateX(-12px); } }
  }
  .drive-gauges { position: absolute; left: var(--safe-left); top: calc(var(--safe-top) + 66px); z-index: 1;
    color: #fff2c8; background: #17201ee8; padding: 4px 7px; border-left: 3px solid #8ed2bf;
    font-size: 13px; line-height: 1.2; pointer-events: none; border-radius: 2px; }
  #stage .drive-gauges canvas { width: 90px; height: 74px; margin: 3px auto; }
  #stage.driving:not(.cycling) #title { top: 25%; bottom: auto; max-width: 75%; }
  #stage.driving #title-main { font-size: clamp(36px,6vw,70px); }
  .drive-gauges strong { font-size: 20px; } .drive-gauges span { margin-left: 9px; color: #f3c36c; }
  #stage[data-shape="tall"] .drive-gauges { top: calc(var(--safe-top) + 52px); }
  @media(max-height:480px), (max-width:359px) {
    #stage .drive-gauges canvas { display: none; }
    #stage.driving:not(.cycling) #title { top: 27%; max-width: 68%; }
  }
  .drive-controls:not([hidden]) { display: flex; justify-content: space-between; position: absolute; z-index: 3;
    bottom: var(--safe-bottom); left: var(--safe-left); right: var(--safe-right); pointer-events: none; }
  .drive-controls div { display: flex; gap: 5px; }
  .drive-controls button { touch-action: none; pointer-events: auto; min-width: 44px; height: 49px; padding: 5px 8px; border-radius: 5px;
    border: 1px solid #e8deba; border-bottom-width: 3px; color: #fff6d5; background: #202a27da; cursor: pointer; font: 500 15px 'Pixelify Sans',monospace; }
  .drive-controls button:active { background: #655c3d; } .drive-controls button:focus-visible { outline: 2px solid #ffd58e; }
  .drive-controls kbd { font: 11px ui-monospace,monospace; color: #e8d491; }
  @media(pointer:coarse), (max-width:450px) { #stage .drive-controls kbd { display: none; } }
  .life-phone { box-sizing: border-box; width: min(336px,calc(100vw - 26px)); max-height: calc(100dvh - 20px);
    margin: auto; padding: 16px 17px 18px; overflow: auto; overscroll-behavior: contain; touch-action: pan-y;
    border: 3px solid #424a4b; border-radius: 38px 38px 31px 31px;
    background: linear-gradient(105deg,#374044 0%,#657070 6%,#424b4e 15%,#293135 65%,#465053 94%,#252c2e 100%);
    box-shadow: inset 1px 2px 0 #a5abaa,inset -2px -3px 0 #171b1d,0 0 0 2px #111718,4px 10px 0 #161d1eb0,0 18px 48px #07101388;
    font-family: 'Pixelify Sans', ui-monospace, monospace; color: #202e23; }
  .life-phone::backdrop { background: #0b1519a8; }
  .life-phone[open] { display: flex; flex-direction: column; }
  .phone-speaker, .phone-softkeys { flex-shrink: 0; }
  .phone-screen { min-height: 0; overflow-y: auto; }
  .phone-speaker { width: 60px; height: 6px; margin: 1px auto 14px; border-radius: 8px; border: 1px solid #202729;
    background: repeating-linear-gradient(90deg,#111718 0 3px,#475153 3px 5px); box-shadow: 0 1px #7d8585; }
  .phone-screen { padding: 12px 13px 13px; border: 5px solid #1a2223; border-radius: 11px; color: #1d3228;
    background: repeating-linear-gradient(0deg,transparent 0 2px,#4056380c 2px 3px),linear-gradient(120deg,#d5dfa9,#b0c393);
    box-shadow: 0 1px 0 #88918d,inset 2px 2px 8px #586a4f62; }
  .phone-status { display: flex; justify-content: space-between; align-items: center; padding-bottom: 5px;
    border-bottom: 2px solid #405440; font: 600 12px 'Pixelify Sans',monospace; text-transform: uppercase; letter-spacing: .06em; }
  .phone-contact { display: flex; align-items: center; gap: 10px; margin-top: 14px; }
  .phone-photo { display: block; flex: none; width: 59px; height: 59px; border: 2px solid #41523e;
    mix-blend-mode: multiply; image-rendering: pixelated; }
  .life-phone h2 { margin: 0; font-size: 27px; font-weight: 600; line-height: 1; }
  .life-phone h2:focus { outline: none; }
  .phone-role { display: block; margin-top: 4px; font-size: 15px; }
  .phone-bio { margin: 12px 0; font: 14px/1.42 system-ui,sans-serif; }
  .phone-list { display: grid; border-top: 1px solid #718469; }
  .phone-list > * { display: flex; justify-content: space-between; align-items: center; gap: 7px;
    width: 100%; min-height: 44px; padding: 5px 4px; box-sizing: border-box; border: 0; border-bottom: 1px solid #718469;
    background: none; color: inherit; font: 500 18px 'Pixelify Sans',monospace; text-align: left; text-decoration: none; cursor: pointer; }
  .phone-list > :is(a,button):is(:hover,:focus-visible) { outline: 0; background: #263d30; color: #dfebbc; }
  .phone-list button:disabled { opacity: .55; cursor: default; }
  .phone-audio { border-top: 0; }
  .phone-drive[hidden] { display: none; }
  .phone-drive button { grid-column: 1 / -1; font-weight: 600; }
  .phone-bag button { grid-column: 1 / -1; }
  .phone-list:not([hidden]) + .phone-list { border-top: 0; }
  .phone-audio button { grid-column: 1 / -1; }
  .phone-audio span { border: 1px solid currentColor; padding: 1px 5px; font-size: 14px; }
  .phone-list small { display: block; font: 12px/1.3 system-ui,sans-serif; }
  .phone-list .phone-number { font: 13px ui-monospace,monospace; }
  .phone-list .chapter-name { flex: 1; }
  .phone-list [aria-current="location"] { font-weight: 600; }
  .phone-screen section:not(.phone-profile) h2 { margin: 14px 0 10px; }
  .phone-camera img:not([hidden]) { display: block; max-width: 96%; max-height: min(48dvh,385px);
    transform: rotate(-1.4deg); margin: 14px auto 18px; box-shadow: 1px 2px 4px #2f311c66; }
  .phone-camera nav[hidden] { display: none; }
  .phone-camera p { font: 14px/1.4 system-ui,sans-serif; }
  .phone-camera a { justify-content: center; font-weight: 600; }
  .phone-camera a span { font: 600 18px system-ui,sans-serif; }
  .bag-intro, .bag-items p, .phone-help p, .phone-help dl { font: 14px/1.45 system-ui,sans-serif; }
  .bag-intro, .phone-help p, .phone-help dl { margin: 0 0 12px; }
  .phone-help h3 { margin: 14px 0 5px; border-bottom: 1px solid #718469; font-size: 18px; }
  .phone-help dl { display: grid; grid-template-columns: auto 1fr; gap: 4px 10px; font-size: 13px; }
  .phone-help dt { font-weight: bold; }
  .phone-help dd { margin: 0; text-align: right; }
  .phone-fullscreen p, .phone-fullscreen ol { font: 15px/1.4 system-ui,sans-serif; margin: 10px 0; }
  .phone-fullscreen ol { padding-left: 22px; }
  .phone-fullscreen li + li { margin-top: 7px; }
  .bag-items details { border-bottom: 1px solid #718469; }
  .bag-items details:first-child { border-top: 1px solid #718469; }
  .bag-items summary { display: grid; grid-template-columns: auto 1fr auto; column-gap: 10px; align-content: center;
    min-height: 56px; padding: 6px 4px; box-sizing: border-box; list-style: none; cursor: pointer; }
  .bag-items summary::-webkit-details-marker { display: none; }
  .bag-items summary i { display: grid; place-items: center; width: 36px; height: 36px; background: #334b39;
    align-self: center; grid-column: 1; grid-row: 1 / 3; border: 1px solid #20392c; border-radius: 4px; }
  .bag-items svg { width: 27px; height: 27px; }
  .bag-items .missing i { border: 1px dashed currentColor; background: #6078421f; }
  .bag-items .missing svg { opacity: .48; filter: brightness(.15); }
  .bag-items summary strong { font-weight: 600; font-size: 16px; line-height: 1.12; }
  .bag-items summary small { grid-column: 2; font: 12px/1.3 system-ui,sans-serif; }
  .bag-items summary::after { content: '›'; grid-column: 3; grid-row: 1 / 3; align-self: center; font-size: 20px; }
  .bag-items details[open] summary::after { transform: rotate(90deg); }
  .bag-items summary:hover, .bag-items summary:focus-visible { outline: 0; color: #dfebbc; background: #263d30; }
  .bag-items p { margin: 0; padding: 3px 4px 8px; }
  .mixtape { display: flex; align-items: center; gap: 10px; width: 100%; margin-top: 12px; padding: 7px 9px;
    border-radius: 4px; color: #e2efbd; background: #253e32; border: 1px solid currentColor; text-align: left;
    font: 500 16px/1.25 'Pixelify Sans',monospace; cursor: pointer; }
  .mixtape svg { width: 35px; height: 35px; flex-shrink: 0; }
  .mixtape small { display: block; font: 12px/1.4 system-ui,sans-serif; }
  .mixtape:disabled { cursor: default; color: #344c38; background: #81945c36; }
  .mixtape:disabled svg { filter: grayscale(1); mix-blend-mode: multiply; }
  .mixtape:enabled:is(:hover,:focus-visible) { outline: 2px solid #253e32; outline-offset: 1px; }
  .phone-legend { display: flex; flex-wrap: wrap; gap: 4px 12px; margin: 12px 0 0; font: 12px system-ui,sans-serif; }
  .phone-softkeys { display: grid; grid-template-columns: 1fr 1fr; gap: 13px; margin: 12px 9px 0; }
  .phone-softkeys button { cursor: pointer; min-height: 44px; color: #182022; background: linear-gradient(#e0e0d5,#adb4ac 76%,#919b94);
    border: 1px solid #252e2f; border-bottom-width: 3px; border-radius: 9px 9px 17px 17px;
    box-shadow: inset 0 1px 0 #faf9e8,0 1px #919a96; font: 600 16px 'Pixelify Sans',monospace; }
  .phone-softkeys button:active { background: #a9b4a5; }
  .phone-softkeys button:focus-visible { outline: 2px solid #ffd686; outline-offset: 2px; }
  @media(pointer:coarse), (max-width:830px) {
    #stage :is(.life-shortcuts,.life-radio) kbd { display: none; }
  }
  @media(max-width:670px), (max-height:450px) {
    #stage { --safe-left: max(10px,env(safe-area-inset-left)); --safe-right: max(10px,env(safe-area-inset-right));
      --safe-top: max(10px,env(safe-area-inset-top)); --safe-bottom: max(12px,env(safe-area-inset-bottom)); }
    #stage .life-shortcuts button { padding: 0; }
    #stage .life-shortcuts :is(span,kbd) { display: none; }
    .life-shortcuts { gap: 5px; }
    #stage .life-shortcuts svg { width: 24px; height: 24px; }
    .life-location { font-size: 12px; gap: 5px; padding: 3px 5px; }
    .life-location b { font-size: 10px; }
    #stage .life-radar { width: 76px; }
    #stage #hint { font-size: 13px; padding: 8px 10px; }
    #stage #title { bottom: max(24%,95px); }
    #stage #caption span { font-size: clamp(23px,5vw,34px); }
  }
  @media(max-width:540px) {
    #stage:has(.life-radar:not([hidden])) #hint { bottom: calc(var(--safe-bottom) + 114px); left: var(--safe-left); }
    #stage:not(.driving) .game-actions:not(.touch) button:not([data-action="interact"]) { font-size: 0; padding: 0 7px; }
    #stage:not(.driving) .game-actions:not(.touch) button:not([data-action="interact"])::before { margin-right: 0; font-size: 11px; }
    .drive-controls button { padding: 5px; }
  }
  @media(max-width:380px) {
    .life-location b { display: none; }
    .life-ident h1 { font-size: 17px; }
    .life-location { font-size: 11px; }
    .drive-controls div { gap: 2px; }
    .drive-controls button { font-size: 13px; padding: 3px; }
    .life-shortcuts { gap: 3px; }
  }
  @media(max-width:342px) {
    #stage .life-shortcuts { display: grid; grid-template-columns: repeat(2, 44px); }
    #stage.driving .life-shortcuts { display: flex; }
    #stage .inventory-pickup { max-width: calc(100vw - 128px); }
    #stage .drive-gauges { max-width: 155px; }
  }
  @media(max-height:450px) {
    #stage #title { bottom: 32%; }
    #stage #title-main { font-size: clamp(31px,6vw,44px); }
    #stage #caption, #stage:has(.game-actions.touch) #caption { bottom: 43%; }
  }
  @media(max-height:480px) {
    .life-phone { width: min(440px,calc(100vw - 26px)); padding: 9px 13px 10px; border-radius: 26px; }
    .phone-speaker { margin-bottom: 6px; }
    .phone-contact, .phone-chapters h2, .phone-inventory h2 { margin-top: 7px; }
    .phone-photo { width: 43px; height: 43px; }
    .phone-profile .phone-list { grid-template-columns: 1fr 1fr; }
    .phone-profile .phone-list a + a { border-left: 1px solid #718469; padding-left: 9px; }
    .phone-bio { margin: 7px 0; } .phone-softkeys { margin-top: 6px; }
  }
`;
