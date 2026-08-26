(() => {
  'use strict';

  const GEOCODE_URL = 'https://geocoding-api.open-meteo.com/v1/search';
  const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

  // ---------- DOM refs ----------
  const searchForm = document.getElementById('searchForm');
  const cityInput = document.getElementById('cityInput');
  const locateBtn = document.getElementById('locateBtn');
  const statusLine = document.getElementById('statusLine');
  const reportPanel = document.getElementById('reportPanel');
  const clockNow = document.getElementById('clockNow');

  const locName = document.getElementById('locName');
  const locMeta = document.getElementById('locMeta');
  const updatedAt = document.getElementById('updatedAt');
  const weatherIcon = document.getElementById('weatherIcon');
  const condText = document.getElementById('condText');
  const dayBadge = document.getElementById('dayBadge');
  const tempMain = document.getElementById('tempMain');
  const feelsLike = document.getElementById('feelsLike');
  const gaugeHumidity = document.getElementById('gaugeHumidity');
  const gaugeWind = document.getElementById('gaugeWind');
  const gaugeWindDir = document.getElementById('gaugeWindDir');
  const gaugePressure = document.getElementById('gaugePressure');
  const gaugePrecip = document.getElementById('gaugePrecip');

  // ---------- WMO weather code lookup ----------
  // Reference: https://open-meteo.com/en/docs (WMO Weather interpretation codes)
  // Each entry maps to a "group" used to pick an icon + glow color, with a
  // separate day/night variant for clear and partly-cloudy conditions.
  const WEATHER_GROUPS = {
    0:  { text: 'Clear sky',              group: 'clear' },
    1:  { text: 'Mainly clear',           group: 'clear' },
    2:  { text: 'Partly cloudy',          group: 'partly' },
    3:  { text: 'Overcast',               group: 'cloud' },
    45: { text: 'Fog',                    group: 'fog' },
    48: { text: 'Depositing rime fog',    group: 'fog' },
    51: { text: 'Light drizzle',          group: 'drizzle' },
    53: { text: 'Moderate drizzle',       group: 'drizzle' },
    55: { text: 'Dense drizzle',          group: 'drizzle' },
    56: { text: 'Freezing drizzle',       group: 'drizzle' },
    57: { text: 'Dense freezing drizzle', group: 'drizzle' },
    61: { text: 'Slight rain',            group: 'rain' },
    63: { text: 'Moderate rain',          group: 'rain' },
    65: { text: 'Heavy rain',             group: 'rain' },
    66: { text: 'Freezing rain',          group: 'rain' },
    67: { text: 'Heavy freezing rain',    group: 'rain' },
    71: { text: 'Slight snow',            group: 'snow' },
    73: { text: 'Moderate snow',          group: 'snow' },
    75: { text: 'Heavy snow',             group: 'snow' },
    77: { text: 'Snow grains',            group: 'snow' },
    80: { text: 'Slight rain showers',    group: 'rain' },
    81: { text: 'Moderate rain showers',  group: 'rain' },
    82: { text: 'Violent rain showers',   group: 'rain' },
    85: { text: 'Slight snow showers',    group: 'snow' },
    86: { text: 'Heavy snow showers',     group: 'snow' },
    95: { text: 'Thunderstorm',           group: 'storm' },
    96: { text: 'Thunderstorm, slight hail', group: 'storm' },
    99: { text: 'Thunderstorm, heavy hail',  group: 'storm' }
  };

  // ---------- Illustrated, animated SVG icon set ----------
  // Colors are baked into each SVG (not currentColor) so the icon reads
  // clearly regardless of theme, and a matching "glow" class lights the
  // panel behind it in renderReport().
  const ICONS = {
    'clear-day': `<svg viewBox="0 0 100 100">
      <g class="sun-rays" stroke="#f2a63d" stroke-width="4" stroke-linecap="round">
        <line x1="50" y1="6" x2="50" y2="18"/><line x1="50" y1="82" x2="50" y2="94"/>
        <line x1="6" y1="50" x2="18" y2="50"/><line x1="82" y1="50" x2="94" y2="50"/>
        <line x1="19" y1="19" x2="27" y2="27"/><line x1="73" y1="73" x2="81" y2="81"/>
        <line x1="81" y1="19" x2="73" y2="27"/><line x1="27" y1="73" x2="19" y2="81"/>
      </g>
      <circle cx="50" cy="50" r="21" fill="#ffcf6b" stroke="#f2a63d" stroke-width="2"/>
    </svg>`,

    'clear-night': `<svg viewBox="0 0 100 100">
      <g class="stars-twinkle" fill="#e7ecfb">
        <circle cx="22" cy="26" r="2"/><circle cx="18" cy="48" r="1.4" style="animation-delay:.4s"/>
        <circle cx="30" cy="64" r="1.6" style="animation-delay:.9s"/>
      </g>
      <path d="M66 18a28 28 0 1 0 14 44 22 22 0 0 1-14-44z" fill="#d7deef" stroke="#b7c1de" stroke-width="1.5"/>
    </svg>`,

    'partly-day': `<svg viewBox="0 0 100 100">
      <g class="sun-rays" stroke="#f2a63d" stroke-width="3.5" stroke-linecap="round" transform="translate(6,-4)">
        <line x1="60" y1="14" x2="60" y2="22"/><line x1="30" y1="26" x2="24" y2="20"/>
        <line x1="86" y1="26" x2="92" y2="20"/><line x1="88" y1="44" x2="96" y2="44"/>
      </g>
      <circle cx="60" cy="34" r="15" fill="#ffcf6b" stroke="#f2a63d" stroke-width="2" transform="translate(6,-4)"/>
      <path class="cloud-shape" d="M24 74a15 15 0 0 1-3-29.7A20 20 0 0 1 61 48a13 13 0 0 1-3 26H24z" fill="#cbd5e1" stroke="#aab4c4" stroke-width="1.5"/>
    </svg>`,

    'partly-night': `<svg viewBox="0 0 100 100">
      <path d="M70 16a20 20 0 1 0 8 32 16 16 0 0 1-8-32z" fill="#d7deef" stroke="#b7c1de" stroke-width="1.5" transform="translate(4,-2)"/>
      <path class="cloud-shape" d="M24 74a15 15 0 0 1-3-29.7A20 20 0 0 1 61 48a13 13 0 0 1-3 26H24z" fill="#bcc6d6" stroke="#9aa5ba" stroke-width="1.5"/>
    </svg>`,

    'cloud': `<svg viewBox="0 0 100 100">
      <path class="cloud-shape" d="M22 68a17 17 0 0 1-3-33.6A23 23 0 0 1 64 40a15 15 0 0 1-3 30H22z" fill="#c3cddb" stroke="#a3aec1" stroke-width="1.5"/>
      <path d="M22 68a17 17 0 0 1-3-33.6" fill="none" stroke="#e7ecf3" stroke-width="2" opacity="0.6"/>
    </svg>`,

    'fog': `<svg viewBox="0 0 100 100">
      <g stroke="#b9c2cf" stroke-width="4" stroke-linecap="round">
        <path class="fog-line" d="M14 34h50" style="animation-delay:0s"/>
        <path class="fog-line" d="M10 50h72" style="animation-delay:.5s"/>
        <path class="fog-line" d="M18 66h56" style="animation-delay:1s"/>
        <path class="fog-line" d="M26 82h40" style="animation-delay:1.5s"/>
      </g>
    </svg>`,

    'drizzle': `<svg viewBox="0 0 100 100">
      <path class="cloud-shape" d="M22 54a17 17 0 0 1-3-33.6A23 23 0 0 1 64 26a15 15 0 0 1-3 30H22z" fill="#c3cddb" stroke="#a3aec1" stroke-width="1.5"/>
      <g stroke="#6fa6d8" stroke-width="3" stroke-linecap="round">
        <line class="rain-drop" x1="30" y1="70" x2="27" y2="78" style="animation-delay:0s"/>
        <line class="rain-drop" x1="46" y1="72" x2="43" y2="80" style="animation-delay:.3s"/>
        <line class="rain-drop" x1="60" y1="70" x2="57" y2="78" style="animation-delay:.6s"/>
      </g>
    </svg>`,

    'rain': `<svg viewBox="0 0 100 100">
      <path class="cloud-shape" d="M20 50a17 17 0 0 1-3-33.6A23 23 0 0 1 62 22a15 15 0 0 1-3 30H20z" fill="#aeb9c9" stroke="#8f9bb0" stroke-width="1.5"/>
      <g stroke="#4c86c4" stroke-width="3.5" stroke-linecap="round">
        <line class="rain-drop" x1="26" y1="66" x2="22" y2="78" style="animation-delay:0s"/>
        <line class="rain-drop" x1="42" y1="68" x2="38" y2="82" style="animation-delay:.2s"/>
        <line class="rain-drop" x1="58" y1="66" x2="54" y2="78" style="animation-delay:.4s"/>
        <line class="rain-drop" x1="72" y1="68" x2="68" y2="80" style="animation-delay:.6s"/>
      </g>
    </svg>`,

    'snow': `<svg viewBox="0 0 100 100">
      <path class="cloud-shape" d="M20 48a17 17 0 0 1-3-33.6A23 23 0 0 1 62 20a15 15 0 0 1-3 30H20z" fill="#c9d3e0" stroke="#a9b4c6" stroke-width="1.5"/>
      <g class="snow-flake" stroke="#7fa9d6" stroke-width="2.4" stroke-linecap="round" style="animation-delay:0s">
        <g transform="translate(28,70)"><line x1="-6" y1="0" x2="6" y2="0"/><line x1="0" y1="-6" x2="0" y2="6"/><line x1="-4" y1="-4" x2="4" y2="4"/><line x1="4" y1="-4" x2="-4" y2="4"/></g>
      </g>
      <g class="snow-flake" stroke="#7fa9d6" stroke-width="2.4" stroke-linecap="round" style="animation-delay:.5s">
        <g transform="translate(52,78)"><line x1="-6" y1="0" x2="6" y2="0"/><line x1="0" y1="-6" x2="0" y2="6"/><line x1="-4" y1="-4" x2="4" y2="4"/><line x1="4" y1="-4" x2="-4" y2="4"/></g>
      </g>
      <g class="snow-flake" stroke="#7fa9d6" stroke-width="2.4" stroke-linecap="round" style="animation-delay:1s">
        <g transform="translate(70,68)"><line x1="-6" y1="0" x2="6" y2="0"/><line x1="0" y1="-6" x2="0" y2="6"/><line x1="-4" y1="-4" x2="4" y2="4"/><line x1="4" y1="-4" x2="-4" y2="4"/></g>
      </g>
    </svg>`,

    'storm': `<svg viewBox="0 0 100 100">
      <path class="cloud-shape" d="M20 46a17 17 0 0 1-3-33.6A23 23 0 0 1 62 18a15 15 0 0 1-3 30H20z" fill="#7d8698" stroke="#636c7c" stroke-width="1.5"/>
      <path class="lightning-bolt" d="M50 52l-12 20h11l-6 18 20-26H51l7-12z" fill="#f2c14e" stroke="#d69f2e" stroke-width="1"/>
    </svg>`
  };

  const GLOW = {
    'clear-day': 'glow-warm', 'clear-night': 'glow-night',
    'partly-day': 'glow-warm', 'partly-night': 'glow-night',
    'cloud': 'glow-cool', 'fog': 'glow-cool',
    'drizzle': 'glow-cool', 'rain': 'glow-cool',
    'snow': 'glow-ice', 'storm': 'glow-storm'
  };

  function describeWeather(code, isDay) {
    const entry = WEATHER_GROUPS[code] || { text: 'Unknown conditions', group: 'cloud' };
    let iconKey = entry.group;
    if (entry.group === 'clear') iconKey = isDay ? 'clear-day' : 'clear-night';
    else if (entry.group === 'partly') iconKey = isDay ? 'partly-day' : 'partly-night';
    return { text: entry.text, iconKey };
  }

  function windDirection(deg) {
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    return dirs[Math.round(deg / 45) % 8];
  }

  // ---------- Status / clock ----------
  function setStatus(msg, isError = false) {
    statusLine.textContent = msg;
    statusLine.classList.toggle('error', isError);
  }

  function tickClock() {
    const now = new Date();
    clockNow.textContent = now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  }
  tickClock();
  setInterval(tickClock, 30000);

  // ---------- API calls ----------
  async function geocodeCity(name) {
    const url = `${GEOCODE_URL}?name=${encodeURIComponent(name)}&count=1&language=en&format=json`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Geocoding service unavailable');
    const data = await res.json();
    if (!data.results || data.results.length === 0) {
      throw new Error(`Couldn't find a place named "${name}"`);
    }
    return data.results[0];
  }

  async function fetchWeather(lat, lon) {
    const params = new URLSearchParams({
      latitude: lat,
      longitude: lon,
      current: 'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m,surface_pressure,is_day',
      timezone: 'auto'
    });
    const res = await fetch(`${FORECAST_URL}?${params.toString()}`);
    if (!res.ok) throw new Error('Weather service unavailable');
    const data = await res.json();
    if (!data.current) throw new Error('No current weather data returned');
    return data.current;
  }

  // ---------- Render ----------
  function renderReport(place, current) {
    const isDay = current.is_day === 1;
    const { text, iconKey } = describeWeather(current.weather_code, isDay);

    locName.textContent = place.name;
    const region = [place.admin1, place.country].filter(Boolean).join(', ');
    locMeta.textContent = region || `${place.latitude.toFixed(2)}, ${place.longitude.toFixed(2)}`;

    updatedAt.textContent = 'Updated ' + new Date().toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });

    weatherIcon.className = 'weather-icon ' + (GLOW[iconKey] || 'glow-cool');
    weatherIcon.innerHTML = ICONS[iconKey] || ICONS.cloud;
    condText.textContent = text;
    dayBadge.textContent = isDay ? 'DAY' : 'NIGHT';
    dayBadge.className = 'day-badge ' + (isDay ? 'is-day' : 'is-night');

    tempMain.textContent = Math.round(current.temperature_2m) + '°C';
    feelsLike.textContent = `Feels like ${Math.round(current.apparent_temperature)}°C`;

    gaugeHumidity.textContent = Math.round(current.relative_humidity_2m) + '%';
    gaugeWind.textContent = Math.round(current.wind_speed_10m) + ' km/h';
    gaugeWindDir.textContent = windDirection(current.wind_direction_10m);
    gaugePressure.textContent = Math.round(current.surface_pressure) + ' hPa';
    gaugePrecip.textContent = current.precipitation.toFixed(1) + ' mm';

    reportPanel.hidden = false;
  }

  // ---------- Actions ----------
  async function lookupCity(name) {
    setStatus(`Searching for "${name}"…`);
    reportPanel.hidden = true;
    try {
      const place = await geocodeCity(name);
      setStatus('Fetching current conditions…');
      const current = await fetchWeather(place.latitude, place.longitude);
      renderReport(place, current);
      setStatus('');
    } catch (err) {
      setStatus(err.message || 'Something went wrong. Try again.', true);
    }
  }

  async function lookupCoords(lat, lon, label) {
    setStatus('Fetching current conditions…');
    reportPanel.hidden = true;
    try {
      const current = await fetchWeather(lat, lon);
      renderReport(
        { name: label || 'Current location', admin1: '', country: '', latitude: lat, longitude: lon },
        current
      );
      setStatus('');
    } catch (err) {
      setStatus(err.message || 'Something went wrong. Try again.', true);
    }
  }

  // ---------- Event wiring ----------
  searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = cityInput.value.trim();
    if (!name) {
      setStatus('Type a city name first.', true);
      return;
    }
    lookupCity(name);
  });

  locateBtn.addEventListener('click', () => {
    if (!navigator.geolocation) {
      setStatus('Geolocation is not supported by this browser.', true);
      return;
    }
    setStatus('Requesting your location…');
    navigator.geolocation.getCurrentPosition(
      (pos) => lookupCoords(pos.coords.latitude, pos.coords.longitude, 'Current location'),
      () => setStatus('Location access was denied or unavailable.', true),
      { timeout: 10000 }
    );
  });

  // ---------- Init ----------
  setStatus('Search a city or use your current location to begin.');
})();
