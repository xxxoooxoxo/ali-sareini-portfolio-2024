import { chapters, profile, souvenirs, tapeUnlocked } from '../story.js';
import { mixtape } from '../engine/radio-score.js';
import { circuitMap, drawRadar } from './radar.js';
import { hudStyle } from './hud-style.js';
import { portrait } from './phone-portrait.js';
import { icon } from './icons.js';
import { makeRadio } from './radio.js';

/** @param {HTMLElement} stage
 * @param {{playable: (id:string)=>boolean, visit: (index:number)=>void, drive: ()=>void, pause: (paused:boolean)=>void,
 * inventory: ReturnType<typeof import('../engine/inventory.js').makeInventory>,
 * firearms: {enabled:boolean, setEnabled:(value:boolean)=>void},
 * toggleTape: ()=>void, takePhoto: ()=>string,
 * sound: {muted: boolean, playingTape:boolean, setMuted: (value:boolean)=>void}}} controls */
export function makeSiteHud(stage, { playable, visit, drive, pause, sound, inventory, firearms, toggleTape, takePhoto }) {
  const style = document.createElement('style');
  style.textContent = hudStyle;
  document.head.append(style);
  const hud = document.createElement('div');
  hud.innerHTML = `
    <div class="life-ident"><h1></h1><div class="life-location" role="status" aria-label="Current chapter"><b></b><span></span></div></div>
    <div class="drive-gauges" hidden><strong></strong> mph <span></span>
      <canvas width="180" height="148" role="img" aria-label="City circuit. Gold marks your progress this lap."></canvas>
    </div>
    <div class="life-radar" hidden><canvas width="112" height="112" role="img" aria-label="Radar. The arrow is you, dots are interactions, a note is a radio, a star is a souvenir, and the diamond is your destination."></canvas><span aria-hidden="true">N</span><div class="destination"></div></div>
    <div class="life-shortcuts">
      <button class="life-phone-key" type="button" aria-label="Phone" title="Phone (P)" aria-haspopup="dialog" aria-controls="life-phone" aria-expanded="false" aria-keyshortcuts="P">${icon('phone')}<span>Phone</span><kbd aria-hidden="true">P</kbd></button>
      <button class="life-inventory-key" type="button" aria-label="Inventory" title="Inventory (I)" aria-haspopup="dialog" aria-controls="life-phone" aria-expanded="false" aria-keyshortcuts="I">${icon('bag')}<span>Inventory</span><kbd aria-hidden="true">I</kbd></button>
    </div>
    <div class="inventory-pickup" role="status"></div>`;
  stage.append(hud);
  hud.querySelector('h1').textContent = profile.name;
  const chapterNumber = hud.querySelector('.life-location b'), location = hud.querySelector('.life-location span');
  const canvas = /** @type {HTMLCanvasElement} */ (hud.querySelector('.life-radar canvas')), radar = canvas.parentElement;
  const destination = radar.querySelector('.destination');
  const [launcher, bagLauncher] = hud.querySelectorAll('button');
  const shortcuts = hud.querySelector('.life-shortcuts'), gear = stage.querySelector('.gear-key');
  gear.querySelector('i').innerHTML = icon('cat') + icon('gear');
  shortcuts.append(gear);
  const full = stage.querySelector('#full');
  if (full) shortcuts.append(full);
  const pickup = hud.querySelector('.inventory-pickup');
  const gauges = /** @type {HTMLElement} */ (hud.querySelector('.drive-gauges'));
  const reading = gauges.querySelector('strong'), counter = gauges.querySelector('span');
  let drawLap;

  // A native modal keeps Tab and touch inside the handset. Outside the stage,
  // its links and scrolling never reach the game's drag/zoom handlers.
  const phone = document.createElement('dialog');
  phone.id = 'life-phone';
  phone.className = 'life-phone';
  phone.setAttribute('aria-label', profile.name + '’s phone');
  phone.innerHTML = `
    <div class="phone-speaker" aria-hidden="true"></div>
    <div class="phone-screen">
      <div class="phone-status"><span>Phonebook</span><time></time></div>
      <section class="phone-profile">
        <div class="phone-contact"><img class="phone-photo" alt=""><div><h2 tabindex="-1"></h2><span class="phone-role"></span></div></div>
        <p class="phone-bio"></p>
        <div class="phone-list phone-drive"><button type="button"><span>Drive the Mustang</span><span aria-hidden="true">›</span></button></div>
        <div class="phone-list phone-bag"><button type="button">Inventory <span aria-hidden="true">›</span></button></div>
        <div class="phone-list phone-guide">
          <button type="button" aria-keyshortcuts="V">Take a postcard <span aria-hidden="true">›</span></button>
          <button type="button">Controls <span aria-hidden="true">›</span></button>
        </div>
        <nav class="phone-list" aria-label="Profile links">
          <a target="_blank" rel="noopener noreferrer">Nautilus <span aria-hidden="true">↗</span></a>
          <a target="_blank" rel="noopener noreferrer">LinkedIn <span aria-hidden="true">↗</span></a>
        </nav>
        <div class="phone-list phone-audio"><button type="button" role="switch" aria-label="Game sound">Game sound <span aria-hidden="true"></span></button>
          <button type="button" role="switch" aria-label="Firearms">Firearms <span aria-hidden="true"></span></button></div>
      </section>
      <section class="phone-chapters" hidden><h2 tabindex="-1">Chapters</h2><nav class="phone-list" aria-label="Visit a chapter"></nav>
        <p class="phone-legend"><span>◆ Destination</span><span>✦ Souvenir</span><span>● Interaction</span><span>♪ Radio</span><span>▲ You</span></p></section>
      <section id="life-inventory" class="phone-inventory" hidden><h2 tabindex="-1">Inventory</h2>
        <p class="bag-intro"></p>
        <div class="bag-items"></div>
        <button class="mixtape" type="button">${icon('tape')}<span><strong></strong><small></small></span></button>
      </section>
      <section class="phone-fullscreen" hidden><h2 tabindex="-1">Full screen</h2>
        <p>Launch the game from your Home Screen to play without Safari’s address bar.</p>
        <ol>
          <li>In Safari’s page menu, tap <strong>Share</strong>.</li>
          <li>Choose <strong>Add to Home Screen</strong>. Tap <strong>View More</strong> if it’s hidden.</li>
          <li>Leave <strong>Open as Web App</strong> on and tap <strong>Add</strong>.</li>
          <li>Open <strong>AHS</strong> from your Home Screen.</li>
        </ol>
      </section>
      <section class="phone-help" hidden><h2 tabindex="-1">Controls</h2>
        <p>Walk into the gold light to change chapters. At Fort Point, walk past the Mustang to reach Nautilus. At your desk, use the action button to ship an update.</p>
        <h3>Touch</h3>
        <p class="drag-help">Drag on the left to move. Pull past the circle to sprint. Drag on the right to look. Tap an action when you get close.</p>
        <p class="pad-help" hidden>Move with the left stick or D-pad. Push the stick past its rim to sprint. Use the right stick to look and hold L to look back. Press R when an action lights up.</p>
        <h3>Keyboard &amp; mouse</h3>
        <dl>
          <dt>WASD / arrows</dt><dd>Move</dd><dt>Shift / Alt</dt><dd>Sprint / walk</dd>
          <dt>Space</dt><dd>Jump</dd><dt>Mouse / wheel</dt><dd>Look / zoom</dd>
          <dt>Click or L</dt><dd>Lock mouse</dd><dt>Esc</dt><dd>Free mouse</dd>
          <dt>Click while locked</dt><dd>Use gear / punch</dd><dt>C</dt><dd>Look back</dd>
          <dt>E</dt><dd>Interact</dd><dt>Q / J</dt><dd>Gear / use</dd>
          <dt>P / I</dt><dd>Phone / bag</dd><dt>1–${chapters.length}</dt><dd>Visit chapter</dd>
          <dt>M</dt><dd>Ali’s radio</dd><dt>V</dt><dd>Postcard</dd><dt>F</dt><dd>Full screen</dd>
        </dl>
        <h3>Wheels</h3>
        <p>Use W and S to accelerate or brake, A and D to steer. R tunes the car radio. Press E to get off or park.</p>
      </section>
      <section class="phone-camera" hidden><h2 tabindex="-1">Postcard</h2>
        <img alt="">
        <p role="alert" hidden>Couldn’t capture this frame. Close the phone and try again.</p>
        <nav class="phone-list"><a>Save PNG <span aria-hidden="true">↓</span></a></nav>
      </section>
    </div>
    <div class="phone-softkeys"><button type="button">Chapters</button><button type="button">Close</button></div>`;
  document.body.append(phone);
  const [about, directory, bag, fullscreen, help, photo] = phone.querySelectorAll('section');
  const radio = makeRadio(hud, phone);
  stage.querySelector('.gamepad').append(shortcuts, radio.button);
  const pages = phone.querySelectorAll('section');
  const print = photo.querySelector('img'), save = photo.querySelector('a');
  function clearPrint() {
    print.removeAttribute('src');
    save.removeAttribute('href');
  }
  function exposeFrame() {
    let url = '';
    try { url = takePhoto(); } catch (error) { console.warn('Postcard unavailable', error); }
    photo.querySelector('p').hidden = Boolean(url);
    print.hidden = save.parentElement.hidden = !url;
    if (!url) return;
    const chapter = chapters[current];
    print.alt = 'Postcard from ' + (gauges.hidden ? chapter.title : 'City Drive');
    save.download = 'ahs-' + (gauges.hidden ? chapter.id : 'city-drive') + '.png';
    print.src = save.href = url;
  }
  const itemList = bag.querySelector('.bag-items'), intro = bag.querySelector('p');
  const tape = bag.querySelector('button');
  const status = phone.querySelector('.phone-status span'), clock = phone.querySelector('time');
  const [menuKey, closeKey] = phone.querySelectorAll('.phone-softkeys button');
  phone.querySelector('img').src = portrait;
  about.querySelector('h2').textContent = profile.name;
  about.querySelector('.phone-role').textContent = profile.role;
  about.querySelector('.phone-bio').textContent = profile.bio;
  const [work, linkedin] = about.querySelectorAll('a');
  work.href = profile.work; linkedin.href = profile.linkedin;
  const driveRow = about.querySelector('.phone-drive'), driveButton = driveRow.querySelector('button');
  driveRow.toggleAttribute('hidden', !playable('sf'));
  driveButton.addEventListener('click', () => { closePhone(); drive(); });
  about.querySelector('.phone-bag button').addEventListener('click', () => openPage(bag));
  const [cameraButton, helpButton] = about.querySelectorAll('.phone-guide button');
  cameraButton.addEventListener('click', () => openPage(photo));
  helpButton.addEventListener('click', () => openPage(help));
  tape.addEventListener('click', () => { closePhone(); toggleTape(); });
  const soundSwitch = about.querySelector('[aria-label="Game sound"]');
  function showSoundSetting() {
    soundSwitch.setAttribute('aria-checked', String(!sound.muted));
    soundSwitch.querySelector('span').textContent = sound.muted ? 'Off' : 'On';
  }
  showSoundSetting();
  soundSwitch.addEventListener('click', () => {
    sound.setMuted(!sound.muted);
    showSoundSetting();
  });
  let current = -1, lastMapTime = -Infinity, clockTimer = 0, pickupTimer = 0;
  const firearmsSwitch=about.querySelector('[aria-label="Firearms"]');
  function showFirearmsSetting(){
    firearmsSwitch.setAttribute('aria-checked',String(firearms.enabled));
    firearmsSwitch.querySelector('span').textContent=firearms.enabled?'On':'Off';
  }
  showFirearmsSetting();
  firearmsSwitch.addEventListener('click',()=>{
    firearms.setEnabled(!firearms.enabled);
    showFirearmsSetting();
  });
  const chapterButtons = chapters.map((chapter, index) => {
    const row = document.createElement('button');
    row.type = 'button';
    row.innerHTML = '<span class="phone-number"></span><span class="chapter-name"></span><span class="chapter-state"></span>';
    row.querySelector('.phone-number').textContent = String(index + 1).padStart(2, '0');
    const name = row.querySelector('.chapter-name'), detail = document.createElement('small');
    name.textContent = chapter.name; detail.textContent = chapter.sub; name.append(detail);
    row.disabled = !playable(chapter.id);
    row.addEventListener('click', () => {
      closePhone();
      if (index !== current) visit(index);
    });
    directory.querySelector('nav').append(row);
    return row;
  });

  function renderBag() {
    const items = inventory.items();
    const complete = tapeUnlocked(inventory);
    status.textContent = `${items.length} / ${souvenirs.length} souvenirs`;
    intro.textContent = items.length === souvenirs.length ? 'Five stops, one tape. Take it for a drive.' :
      'Follow the ✦ on the radar. Open a missing souvenir for a clue.';
    itemList.replaceChildren(...souvenirs.map(item => {
      const found = inventory.has(item.id);
      const row = document.createElement('details'), summary = document.createElement('summary');
      const name = document.createElement('strong'), place = document.createElement('small');
      row.className = found ? 'found' : 'missing';
      const chapter = chapters.find(chapter => chapter.id === item.chapter);
      name.textContent = found ? item.name : chapter.name;
      place.textContent = found ? chapter.name : 'Missing · View clue';
      const stamp = document.createElement('i');
      stamp.innerHTML = icon(item.id);
      summary.append(stamp, name, place);
      const description = document.createElement('p');
      description.textContent = found ? item.description : item.clue;
      row.append(summary, description);
      return row;
    }));
    tape.disabled = !complete || (sound.muted && !sound.playingTape);
    tape.querySelector('strong').textContent = complete ? mixtape.name : 'Side B · Locked';
    tape.querySelector('small').textContent = !complete ? 'Collect the first four souvenirs to unlock' :
      sound.playingTape ? 'Stop tape' : sound.muted ? 'Turn on game sound to play' : 'Play mixtape · 0:40';
  }
  inventory.onCollect(item => {
    const count = inventory.items().length;
    pickup.innerHTML = icon(item.id) + '<div><strong></strong><small></small></div>';
    pickup.querySelector('strong').textContent = item.name;
    pickup.querySelector('small').textContent = item.chapter !== 'office' && tapeUnlocked(inventory) ?
      'Side B unlocked · Open Inventory' : `Souvenir ${count} of ${souvenirs.length} · Inventory`;
    clearTimeout(pickupTimer);
    pickupTimer = window.setTimeout(() => { pickup.textContent = ''; }, 4200);
  });

  function openPage(page) {
    if (launcher.disabled) return;
    if (page === directory) directory.insertBefore(driveRow,directory.querySelector('.phone-legend'));
    else if (driveRow.parentElement !== about) about.insertBefore(driveRow,about.querySelector('.phone-bag') ?? about.querySelector('nav'));
    for (const screen of pages) screen.hidden = page !== screen;
    phone.querySelector('.phone-screen').scrollTop = 0;
    clearPrint();
    if (page === bag) renderBag();
    else if (page === radio.page) status.textContent = 'Spotify';
    else if (page === photo) { status.textContent = chapters[current].name; exposeFrame(); }
    else status.textContent = page === about ? 'Phonebook' : page === directory ? 'Navigation' : 'Game guide';
    menuKey.textContent = page === about ? 'Chapters' : 'Back';
    phone.setAttribute('aria-label', page === about ? profile.name + '’s phone' : page.querySelector('h2').textContent);
    launcher.setAttribute('aria-expanded', String(page !== bag && page !== radio.page));
    radio.button.setAttribute('aria-expanded', String(page === radio.page));
    bagLauncher.setAttribute('aria-expanded', String(page === bag));
    if (!phone.open) {
      const refreshClock = () => { clock.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); };
      refreshClock();
      clockTimer = window.setInterval(refreshClock, 15000);
      if (document.pointerLockElement) document.exitPointerLock();
      pause(true);
      phone.showModal();
    }
    if (page === radio.page) radio.tick();
    const first = page === directory ? chapterButtons[current] : page.querySelector('h2');
    first?.focus();
  }
  function closePhone() {
    if (!phone.open) return;
    phone.close();
    clearPrint();
    clearInterval(clockTimer);
    pause(false);
    launcher.setAttribute('aria-expanded', 'false');
    radio.button.setAttribute('aria-expanded', 'false');
    bagLauncher.setAttribute('aria-expanded', 'false');
    stage.focus({ preventScroll: true });
  }
  function connectLauncher(button, page) {
    button.addEventListener('pointerdown', e => e.stopPropagation());
    button.addEventListener('dblclick', e => e.stopPropagation());
    button.addEventListener('click', e => { e.stopPropagation(); openPage(page); });
  }
  connectLauncher(launcher, about);
  connectLauncher(bagLauncher, bag);
  connectLauncher(radio.button, radio.page);
  radio.row.addEventListener('click', () => openPage(radio.page));
  menuKey.addEventListener('click', () => openPage(about.hidden ? about : directory));
  closeKey.addEventListener('click', closePhone);
  phone.addEventListener('cancel', e => { e.preventDefault(); closePhone(); });
  phone.addEventListener('click', e => {
    if (e.target !== phone) return;
    const r = phone.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closePhone();
  });
  const pageKeys = new Map([['KeyP', about], ['KeyI', bag], ['KeyV', photo], ['KeyM', radio.page]]);
  addEventListener('keydown', e => {
    const page = pageKeys.get(e.code);
    if (!page || e.repeat || e.ctrlKey || e.metaKey || e.altKey ||
        (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable="true"]'))) return;
    e.preventDefault();
    if (phone.open && (e.code === 'KeyP' ? bag.hidden : !page.hidden)) closePhone();
    else openPage(page);
  });
  phone.addEventListener('keydown', e => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const buttons = [...phone.querySelectorAll('a, button:not(:disabled), summary')].filter(b => b.getClientRects().length);
    const index = buttons.indexOf(document.activeElement);
    const next = index < 0 ? 0 : (index + (e.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length;
    const control = buttons[next];
    if (control instanceof HTMLElement) control.focus();
  });

  return {
    get isOpen() { return phone.open; },
    showFullscreenHelp() { openPage(fullscreen); },
    setTraveling(traveling) {
      launcher.disabled = bagLauncher.disabled = radio.button.disabled = traveling;
    },
    setDriving(driving, circuit = null) {
      gauges.toggleAttribute('hidden', !driving);
      drawLap = driving ? circuitMap(gauges.querySelector('canvas'), circuit) : null;
      if (driving) radar.hidden = true;
      driveButton.querySelector('span').textContent = driving ? 'Resume drive' : 'Drive the Mustang';
      if (current >= 0) location.textContent = driving ? 'City Drive' : chapters[current].name;
    },
    updateDrive({ speed, lap, lapDistance, length }) {
      const mph = String(Math.round(speed * 2.23694)), lapText = 'Lap ' + lap;
      if (reading.textContent !== mph) reading.textContent = mph;
      if (counter.textContent !== lapText) counter.textContent = lapText;
      drawLap(lapDistance/length);
    },
    setChapter(index) {
      current = index; lastMapTime = -Infinity;
      pickup.textContent = '';
      chapterNumber.textContent = `${String(index+1).padStart(2,'0')} / ${String(chapters.length).padStart(2,'0')}`;
      location.textContent = chapters[index].name;
      chapterButtons.forEach((row, i) => {
        if (i === index) row.setAttribute('aria-current','location'); else row.removeAttribute('aria-current');
        row.querySelector('.chapter-state').textContent = i === index ? 'Here' : row.disabled ? '—' : '›';
      });
    },
    updateMap(world, player, time, opening, viewHeading) {
      if (radar.hidden !== opening) radar.hidden = opening;
      if (opening || time - lastMapTime < .09) return;
      lastMapTime = time;
      const chapter = chapters[current];
      drawRadar(canvas, world, player, chapter.id === 'office' ? 8 : chapter.id === 'yc' ? 13 : 32, viewHeading);
      const label = world.exit ? chapter.destination + ' · ' +
        Math.round(Math.hypot(player.pos.x - world.exit.x, player.pos.z - world.exit.z)) + ' m' : '';
      if (destination.textContent !== label) destination.textContent = label;
    },
  };
}
