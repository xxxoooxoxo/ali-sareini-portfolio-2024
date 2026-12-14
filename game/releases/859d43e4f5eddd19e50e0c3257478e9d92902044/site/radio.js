import { icon } from './icons.js';

const feed = 'https://ahs-now-playing.vercel.app/api/now-playing';

// The feed carries metadata only. No account, playback or game audio controls.
export function parseSong(data) {
  if (data?.playing !== true || typeof data.id !== 'string' ||
      !/^[a-zA-Z0-9]{22}$/.test(data.id) ||
      typeof data.title !== 'string' || !data.title.trim() ||
      typeof data.artist !== 'string' || !data.artist.trim()) return null;
  const duration = Number.isFinite(data.duration) && data.duration > 0 ? data.duration : 0;
  const position = Number.isFinite(data.position) ? Math.min(duration, Math.max(0, data.position)) : 0;
  const artwork = typeof data.artwork === 'string' && /^https:\/\/i\.scdn\.co\/image\/[a-f0-9]+$/.test(data.artwork)
    ? data.artwork : '';
  return { title: data.title, artist: data.artist, duration, position, artwork,
    href: 'https://open.spotify.com/track/' + data.id };
}

function timestamp(ms) {
  const seconds = Math.floor(ms / 1000);
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

export function makeRadio(hud, phone) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'life-radio';
  button.setAttribute('aria-haspopup', 'dialog');
  button.setAttribute('aria-controls', 'life-phone');
  button.setAttribute('aria-keyshortcuts', 'M');
  button.setAttribute('aria-expanded', 'false');
  button.title = 'Ali’s radio (M)';
  button.innerHTML = `${icon('radio')}<span><small></small><strong></strong></span><kbd aria-hidden="true">M</kbd>`;
  hud.append(button);

  const row = document.createElement('button');
  row.type = 'button';
  row.innerHTML = 'Ali’s radio <span aria-hidden="true">›</span>';
  phone.querySelector('.phone-bag').append(row);

  const page = document.createElement('section');
  page.hidden = true;
  page.className = 'phone-radio';
  page.innerHTML = `<h2 tabindex="-1">Ali’s radio</h2>
    <div class="radio-display">
      <div class="radio-band"><span></span><i aria-hidden="true"></i></div>
      <div class="radio-cover">${icon('radio')}<img hidden alt="" referrerpolicy="no-referrer"></div>
      <div role="status"><strong></strong><small></small></div>
      <div class="radio-timeline" hidden><span></span><progress aria-label="Song progress"></progress><span></span></div>
    </div>
    <nav class="phone-list" hidden><a target="_blank" rel="noopener noreferrer">Open in Spotify <span aria-hidden="true">↗</span></a></nav>`;
  phone.querySelector('.phone-screen').append(page);
  const art = page.querySelector('img'), link = page.querySelector('a');
  const timeline = page.querySelector('.radio-timeline'), progress = page.querySelector('progress');
  const [elapsed, length] = timeline.querySelectorAll('span');
  art.addEventListener('error', () => { art.hidden = true; });

  let current = null, received = 0;
  function tick() {
    if (!current?.duration || page.hidden || !phone.open || document.hidden) return;
    const ms = Math.min(current.duration, current.position + performance.now() - received);
    progress.value = ms;
    elapsed.textContent = timestamp(ms);
  }

  function render(song, idle = 'Off air') {
    current = song;
    received = performance.now();
    const state = song ? 'On air' : idle;
    button.dataset.live = page.dataset.live = String(Boolean(song));
    button.querySelector('small').textContent = song ? 'Ali’s radio · On air' : 'Spotify · ' + idle;
    button.querySelector('strong').textContent = song ? song.title + ' — ' + song.artist : 'Ali’s radio';
    page.querySelector('.radio-band span').textContent = state;
    const title = page.querySelector('strong'), artist = page.querySelector('small');
    const name = song?.title ?? (idle === 'Off air' ? 'Nothing playing' : idle);
    if (title.textContent !== name) title.textContent = name;
    const byline = song?.artist ?? (idle === 'Off air' ? 'Check back when Ali is listening.' : 'Spotify');
    if (artist.textContent !== byline) artist.textContent = byline;
    if (song?.artwork) {
      if (art.src !== song.artwork) { art.hidden = false; art.src = song.artwork; }
    } else { art.hidden = true; art.removeAttribute('src'); }
    timeline.toggleAttribute('hidden', !song?.duration);
    if (song?.duration) {
      progress.max = song.duration;
      length.textContent = timestamp(song.duration);
      tick();
    }
    link.parentElement.hidden = !song;
    if (song) link.href = song.href;
    else link.removeAttribute('href');
  }

  let timer, request;
  async function refresh() {
    clearTimeout(timer);
    request?.abort();
    request = null; // A cancelled read on tab hide is not a network failure.
    if (document.hidden) return;
    const controller = request = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);
    try {
      const response = await fetch(feed, {
        cache: 'no-store', credentials: 'omit', signal: controller.signal, referrerPolicy: 'no-referrer',
      });
      if (!response.ok) throw Error('Radio unavailable');
      const song = parseSong(await response.json());
      if (controller === request) render(song);
    } catch {
      if (controller === request) render(null, 'No signal');
    } finally {
      clearTimeout(timeout);
      if (controller === request && !document.hidden) timer = setTimeout(refresh, current ? 5000 : 15000);
    }
  }
  document.addEventListener('visibilitychange', refresh);
  render(null, 'Tuning in');
  refresh();
  setInterval(tick, 1000);
  return { page, button, row, tick };
}
