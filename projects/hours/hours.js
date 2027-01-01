// The parts of the hour project (except the moving squares, in squares.js).
{
  const find = (s) => document.querySelector(s);
  const escapeHtml = (s) =>
    String(s).replace(
      /[&<>"]/g,
      (c) =>
        ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
        })[c],
    );
  const DOING = CATEGORIES.map((c) => c.doing);
  const NAMES = CATEGORIES.map((c) => c.name);
  document
    .querySelectorAll('[data-sorted]')
    .forEach(
      (x) =>
        (x.innerHTML = CATEGORIES.map(
          (c) => `<dt><i style="background:${c.color}"></i>${c.name}</dt><dd>${c.rule}</dd>`,
        ).join('')),
    );
  document
    .querySelectorAll('[data-key]')
    .forEach(
      (x) =>
        (x.innerHTML = CATEGORIES.map((c) => `<li><i style="background:${c.color}"></i>${c.name}</li>`).join(
          '',
        )),
    );
  const COLORS = CATEGORIES.map((c) => c.color);
  const DAY_COUNT = HOURS.length / 24;
  const firstDayOf = (m) => Math.round((Date.UTC(2026, m, 1) - Date.UTC(2026, 0, 1)) / 864e5);
  const MONTHS = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const dayToDate = (i) => new Date(Date.UTC(2026, 0, 1 + i));
  const dateLabel = (i, wd) =>
    dayToDate(i).toLocaleDateString('en-US', {
      timeZone: 'UTC',
      month: 'long',
      day: 'numeric',
      ...(wd
        ? {
            weekday: 'long',
          }
        : {}),
    });
  const hourLabel = (h) => String(h).padStart(2, '0') + ':00';

  const categoryAt = (d, h) => {
    const c = HOURS[d * 24 + h];
    return d < 0 || c === undefined || c === '.' ? -1 : +c;
  };

  // Hour and date in New York, because that is the clock the log was kept on.

  const newYorkNow = () => {
    const p = Object.fromEntries(
      new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/New_York',
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        hour: 'numeric',
        hourCycle: 'h23',
      })
        .formatToParts(new Date())
        .map((x) => [x.type, +x.value]),
    );
    return {
      y: p.year,
      h: p.hour % 24,
      // 2026 had no February 29, so that day shows February 28
      d: firstDayOf(p.month - 1) + (p.month === 2 ? Math.min(p.day, 28) : p.day) - 1,
      left: Math.round((Date.UTC(2027, 0, 1) - Date.UTC(p.year, p.month - 1, p.day)) / 864e5),
    };
  };
  const yearsAgoLabel = (y) => {
    const years = y - 2026;
    return years === 1
      ? 'A year ago'
      : `${['', '', 'Two', 'Three', 'Four', 'Five'][years] || years} years ago`;
  };

  const blockAround = (d, h) => {
    const k = d * 24 + h;
    const c = HOURS[k];
    let a = k;
    let b = k;
    while (a > 0 && HOURS[a - 1] === c) {
      a--;
    }
    while (HOURS[b + 1] === c) {
      b++;
    }
    return [k - a + 1, b - a + 1];
  };

  const countsAtHour = (h) => {
    const v = Array(10).fill(0);
    for (let d = 0; d < DAY_COUNT; d++) {
      const c = categoryAt(d, h);
      if (c >= 0) {
        v[c]++;
      }
    }
    return v;
  };

  const mostCommonAt = (h) => {
    const v = countsAtHour(h);
    const m = Math.max(...v);
    const c = v.indexOf(m);
    return `At ${hourLabel(h)} in 2026 I was most often ${DOING[c]}: ${m} of ${v.reduce((a, b) => a + b)} days.`;
  };

  const sentenceFor = (d, h) => {
    const c = categoryAt(d, h);
    const [k, n] = blockAround(d, h);
    return `I was ${DOING[c]}${n > 1 ? `, hour ${k} of ${n}` : ', for one hour'}.`;
  };

  // ---------- A year ago ----------

  const drawYearAgo = () => {
    const t = newYorkNow();
    const pre = t.y < 2027;
    const h = t.h;
    const d = pre ? 0 : t.d;
    find('#year-ago-when').textContent =
      `${pre ? '' : yearsAgoLabel(t.y) + ', '}${dateLabel(d, 1)}, 2026, ${hourLabel(h)}`;
    find('#year-ago-what').textContent = sentenceFor(d, h);
    find('#year-ago-most').textContent = mostCommonAt(h);
    find('#year-ago-note').textContent = pre
      ? `From January 1, 2027, this shows the current hour, one year earlier. That is ${t.left} ${t.left === 1 ? 'day' : 'days'} away. Until then it shows January 1, 2026.`
      : 'This changes at the top of every hour, New York time.';
  };

  let timer;

  const everyHour = () => {
    drawYearAgo();
    clearTimeout(timer);
    timer = setTimeout(everyHour, 36e5 - (Date.now() % 36e5) + 500);
  };
  everyHour();
  document.addEventListener('visibilitychange', () => document.hidden || everyHour());

  // ---------- High school to college ----------
  const PERIODS = {
    year: ['Whole year', 0, DAY_COUNT - 1],
    hs: ['High school', 4, 76],
    sum: ['Summer', 163, 234],
    col: ['College', 235, 340],
  };
  const DAY_TYPES = {
    all: 'All days',
    wd: 'Weekdays',
    we: 'Weekends',
  };
  let period = 'col';
  let dayType = 'wd';
  let openHour = null;

  const drawAverageDay = () => {
    const [, a, b] = PERIODS[period];
    const V = Array.from(
      {
        length: 24,
      },
      () => Array(10).fill(0),
    );
    for (let d = a; d <= b; d++) {
      const w = dayToDate(d).getUTCDay();
      const we = w === 0 || w === 6;
      if ((dayType === 'wd' && we) || (dayType === 'we' && !we)) {
        continue;
      }
      for (let h = 0; h < 24; h++) {
        const c = categoryAt(d, h);
        if (c >= 0) {
          V[h][c]++;
        }
      }
    }
    const tot = V.map((v) => v.reduce((x, y) => x + y));
    const sh = V.map((v, h) => v.map((x) => x / tot[h]));
    const day = NAMES.map((_, c) => sh.reduce((x, v) => x + v[c], 0));
    const f1 = (x) => x.toFixed(1);
    find('#day-chart').innerHTML = sh
      .map(
        (v, h) =>
          `<button type="button" data-h="${h}" aria-pressed="${h === openHour}" aria-label="${hourLabel(h)}: ${NAMES.map((name, c) => name + ' ' + Math.round(v[c] * 100) + '%').join(', ')}">${v.map((x, c) => `<i style="height:${x * 100}%;background:${COLORS[c]}"></i>`).join('')}</button>`,
      )
      .join('');
    const rows =
      openHour === null
        ? day.map((x, c) => [x / Math.max(...day), c, f1(x) + ' h', x])
        : sh[openHour].map((x, c) => [x, c, x > 0 && x < 0.005 ? '<1%' : Math.round(x * 100) + '%', x]);
    find('#day-heading').textContent =
      openHour === null ? 'Hours in an average day' : `At ${hourLabel(openHour)}`;
    find('#whole-day').hidden = openHour === null;
    find('#day-bars').innerHTML = rows
      .filter((r) => r[3] > 0)
      .sort((a, b) => b[3] - a[3])
      .map(
        (r) =>
          `<div class="bar"><span>${NAMES[r[1]]}</span><i><b style="width:${r[0] * 100}%;background:${COLORS[r[1]]}"></b></i><span>${r[2]}</span></div>`,
      )
      .join('');
  };
  const onAverageDayButtons = (id, set) =>
    (find(id).onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) {
        return;
      }
      [...find(id).children].forEach((x) => x.setAttribute('aria-pressed', x === b));
      set(b.dataset.k);
      drawAverageDay();
    });
  find('#day-periods').innerHTML = Object.entries(PERIODS)
    .map(([k, v]) => `<button type="button" data-k="${k}" aria-pressed="${k === period}">${v[0]}</button>`)
    .join('');
  find('#day-types').innerHTML = Object.entries(DAY_TYPES)
    .map(([k, v]) => `<button type="button" data-k="${k}" aria-pressed="${k === dayType}">${v}</button>`)
    .join('');
  onAverageDayButtons('#day-periods', (k) => (period = k));
  onAverageDayButtons('#day-types', (k) => (dayType = k));
  find('#whole-day').onclick = () => {
    openHour = null;
    drawAverageDay();
  };

  // On phones, scrolls just enough to show what is in the hour
  const showHourText = () => {
    if (innerWidth <= 700) find('#day-heading').scrollIntoView({ block: 'nearest' });
  };
  const selectHour = (h) => {
    openHour = h;
    drawAverageDay();
    find(`#day-chart [data-h="${h}"]`).focus({ preventScroll: true });
    showHourText();
  };
  find('#day-chart').onclick = (e) => {
    const b = e.target.closest('button');
    if (b) {
      if (+b.dataset.h === openHour) {
        openHour = null;
        drawAverageDay();
      } else {
        selectHour(+b.dataset.h);
      }
    }
  };
  // On a touch screen, slide across the chart to go through the hours
  let slideFrom = null;
  find('#day-chart').onpointerdown = (e) => (slideFrom = e.pointerType === 'touch' ? e.clientX : null);
  find('#day-chart').onpointerup = find('#day-chart').onpointercancel = (e) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) showHourText();
    slideFrom = null;
  };
  find('#day-chart').onpointermove = (e) => {
    const chart = e.currentTarget;
    if (slideFrom === null || (!chart.hasPointerCapture(e.pointerId) && Math.abs(e.clientX - slideFrom) < 8))
      return;
    chart.setPointerCapture(e.pointerId); // The bars are redrawn, so the chart has to keep the finger
    const { left, width } = chart.getBoundingClientRect();
    const hour = Math.max(0, Math.min(23, Math.floor(((e.clientX - left) / width) * 24)));
    if (hour !== openHour) {
      openHour = hour;
      drawAverageDay();
    }
  };
  find('#day-chart').onkeydown = (e) => {
    const k = {
      ArrowLeft: -1,
      ArrowRight: 1,
    }[e.key];
    if (k) {
      e.preventDefault();
      selectHour((+e.target.dataset.h + k + 24) % 24);
    }
  };
  drawAverageDay();

  // ---------- Week by week ----------
  const DAILY_HOURS = [...Array(DAY_COUNT).keys()].map((d) => {
    const t = Array(10).fill(0);
    for (let h = 0; h < 24; h++) {
      const c = categoryAt(d, h);
      if (c >= 0) {
        t[c]++;
      }
    }
    return t;
  });
  const TRAVEL_STARTS = 191;

  // 365 days are 52 weeks and a day, so the last week has eight days, December 24 to 31
  const WEEK_COUNT = Math.floor(DAY_COUNT / 7);

  // travel / eating has its own category from July 11
  const WEEKLY_AVERAGES = NAMES.map((_, c) =>
    Array.from(
      {
        length: WEEK_COUNT,
      },
      (_, w) => {
        const x = DAILY_HOURS.slice(w * 7, w === WEEK_COUNT - 1 ? DAY_COUNT : w * 7 + 7);
        return x.reduce((s, t) => s + t[c], 0) / x.length;
      },
    ),
  );
  // A category's own color on average days, darker for fewer hours and lighter for more
  const mix = (a, b, t) =>
    '#' +
    [1, 3, 5]
      .map((i) => {
        const [x, y] = [a, b].map((c) => parseInt(c.slice(i, i + 2), 16));
        return Math.round(x + (y - x) * t)
          .toString(16)
          .padStart(2, '0');
      })
      .join('');
  const stripeColor = (c, z) =>
    z < 0
      ? mix(COLORS[c], '#071133', Math.min(1, -z / 1.8) * 0.92)
      : mix(COLORS[c], '#ffffff', Math.min(1, z / 2) * 0.8);
  let activity = 0;

  // Every activity is drawn to the same scale
  const drawActivities = () => {
    const mx = Math.max(...WEEKLY_AVERAGES.flat());
    find('#activity-buttons').innerHTML = NAMES.map((n, c) => {
      const v = WEEKLY_AVERAGES[c];
      const top = Math.max(...v);
      const a = c === 9 ? 27 : 0;
      return `<button type="button" data-k="${c}" aria-pressed="${c === activity}"><b>${n}</b><svg viewBox="0 0 ${v.length} 100" preserveAspectRatio="none" aria-hidden="true"><path fill="${COLORS[c]}" d="M${a} 100${v.map((x, i) => (i < a ? '' : `V${100 - (x / mx) * 96}H${i + 1}`)).join('')}V100z"/></svg><span>Most: ${top.toFixed(1)} h a day, week of ${MONTHS_SHORT[dayToDate(v.indexOf(top) * 7).getUTCMonth()]}\u00a0${dayToDate(v.indexOf(top) * 7).getUTCDate()}</span></button>`;
    }).join('');
  };

  const drawStripes = () => {
    const c = activity;
    const from = c === 9 ? TRAVEL_STARTS : 0;
    const days = [...Array(DAY_COUNT - from).keys()].map((i) => i + from);
    const avg = days.reduce((s, d) => s + DAILY_HOURS[d][c], 0) / days.length;
    const sd = Math.sqrt(days.reduce((s, d) => s + (DAILY_HOURS[d][c] - avg) ** 2, 0) / days.length) || 1;
    find('#stripes-heading').textContent = `${NAMES[c]} stripes`;
    find('#stripes-note').textContent =
      `One stripe for each day. The lighter the stripe, the more hours.` +
      (c === 9
        ? ' Travel / eating was added on July 11.'
        : c === 8
          ? ' Until July 11 this includes travel / eating.'
          : '');
    find('#stripes').innerHTML = DAILY_HOURS.map(
      (t, d) => `<i style="background:${d < from ? 'none' : stripeColor(c, (t[c] - avg) / sd)}"></i>`,
    ).join('');
  };
  find('#activity-buttons').onclick = (e) => {
    const b = e.target.closest('button');
    if (b) {
      activity = +b.dataset.k;
      drawActivities();
      drawStripes();
      find(`#activity-buttons [data-k="${activity}"]`).focus({
        preventScroll: true,
      });
      if (find('#stripes-heading').getBoundingClientRect().top > innerHeight - 120) {
        find('#stripes-heading').scrollIntoView({
          behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth',
        });
      }
    }
  };
  find('#stripes-months').innerHTML = MONTHS_SHORT.map(
    (m, i) => `<span style="left:${(firstDayOf(i) / DAY_COUNT) * 100}%">${m[0]}<em>${m.slice(1)}</em></span>`,
  ).join('');

  // ---------- Connections: findings ----------
  document.querySelectorAll('[data-links]').forEach((x) => {
    x.innerHTML = LINKS.filter((l) => l.group === x.dataset.links)
      .map((l) => {
        const bars = Object.entries(l.bars || {});
        const most = Math.max(...bars.map((b) => b[1]));
        return `<article class="finding"><div><p class="finding-number">${l.figure}</p><p class="meta">${l.what}</p></div><div><p>${l.text}</p>${bars.map(([name, n]) => `<div class="bar"><span>${name}</span><i><b${n === most ? ' class="most"' : ''} style="width:${(n / most) * 100}%"></b></i><span>${n.toLocaleString('en-US')}${l.unit}</span></div>`).join('')}</div></article>`;
      })
      .join('');
  });

  // ---------- Sleep ----------

  // Sun times are calculated for where I was each day, to within about five minutes, on New York time like the log.
  // The chart moves them, and the hours, to local time.
  // [first day, name, latitude, longitude, hours ahead of New York]. Days are the log's, so a flight counts
  // as the place it left or reached. March 27 to 29 isn't recorded, and is counted as Huangshan.
  const NEW_YORK = ['New York', 40.76, -73.95, 0];
  const ITHACA = ['Ithaca', 42.45, -76.5, 0];
  const PLACES = [
    [1, 1, ...NEW_YORK],
    [2, 20, 'Boston', 42.36, -71.06, 0],
    [2, 22, ...NEW_YORK],
    [3, 21, 'Shanghai', 31.23, 121.47, 12],
    [3, 24, 'Huangshan', 29.71, 118.34, 12],
    [3, 30, 'Jinan', 36.65, 117.12, 12],
    [3, 31, 'Zaozhuang', 34.81, 117.32, 12],
    [4, 3, 'Beijing', 39.9, 116.41, 12],
    [4, 5, ...NEW_YORK],
    [4, 13, 'Houston', 29.76, -95.37, -1],
    [4, 15, ...NEW_YORK],
    [4, 18, ...ITHACA],
    [4, 20, ...NEW_YORK],
    [6, 25, 'Hong Kong', 22.32, 114.17, 12],
    [6, 26, 'Guangzhou', 23.13, 113.26, 12],
    [6, 28, 'Shenzhen', 22.54, 114.06, 12],
    [6, 30, 'Dali', 25.61, 100.27, 12],
    [7, 3, 'Kunming', 25.04, 102.71, 12],
    [7, 4, 'Bangkok', 13.76, 100.5, 11],
    [7, 8, 'Shanghai', 31.23, 121.47, 12],
    [7, 11, ...NEW_YORK],
    [8, 14, ...ITHACA],
    [10, 9, ...NEW_YORK],
    [10, 14, ...ITHACA],
    [11, 25, ...NEW_YORK],
    [11, 30, ...ITHACA],
    [12, 17, ...NEW_YORK],
    [12, 21, 'Orlando', 28.54, -81.38, 0],
  ].map(([month, day, name, lat, lon, ahead]) => ({
    from: firstDayOf(month - 1) + day - 1,
    name,
    lat,
    lon,
    ahead,
  }));
  const placeOf = (i) => PLACES.findLast((p) => p.from <= i);
  const RADIANS = Math.PI / 180;
  // The parts of each day with the sun up. In Asia there are two: the end of one local day and the start of the next.
  const SUN_UP = [...Array(DAY_COUNT).keys()].map((i) => {
    const n = i + 1;
    const { lat, lon } = placeOf(i);
    const d = -23.44 * Math.cos((360 / 365) * (n + 10) * RADIANS);
    const B = (360 / 364) * (n - 81) * RADIANS;
    const e = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
    const h =
      Math.acos(
        -Math.tan(lat * RADIANS) * Math.tan(d * RADIANS) -
          0.0145 / (Math.cos(lat * RADIANS) * Math.cos(d * RADIANS)),
      ) / RADIANS;
    const m = 12 - (lon + 75) / 15 - e / 60 + (i >= 66 && i < 304 ? 1 : 0);
    return [-24, 0, 24]
      .map((k) => [Math.max(0, m - h / 15 + k), Math.min(24, m + h / 15 + k)])
      .filter(([up, down]) => down > up);
  });

  // Daylight slept through before a given hour, by the clock where I was
  const daylightSlept = (i, cut = 24) => {
    let s = 0;
    for (let h = 0; h < 24; h++) {
      if (categoryAt(i, h) === 0 && (h + placeOf(i).ahead + 24) % 24 < cut) {
        for (const [up, down] of SUN_UP[i]) s += Math.max(0, Math.min(h + 1, down) - Math.max(h, up));
      }
    }
    return s;
  };
  const ALL_DAYS = [...Array(DAY_COUNT).keys()];
  const ALL_DAYLIGHT_SLEPT = ALL_DAYS.reduce((x, d) => x + daylightSlept(d), 0);

  // Every logged hour on the clock where I was, counted from the start of the year, with the parts of it that had
  // sun. Flying to Asia skips 12 hours, which stay blank. Flying back repeats 12 (the flights, all awake), and the
  // later ones are shown.
  const LOCAL_HOURS = new Map();
  ALL_DAYS.forEach((d) => {
    for (let h = 0; h < 24; h++) {
      const cell = d * 24 + h + placeOf(d).ahead;
      if (categoryAt(d, h) !== -1 && cell < DAY_COUNT * 24) {
        const sunUp = SUN_UP[d]
          .map(([up, down]) => [Math.max(0, up - h), Math.min(1, down - h)])
          .filter(([up, down]) => down > up);
        LOCAL_HOURS.set(cell, { asleep: categoryAt(d, h) === 0, sunUp });
      }
    }
  });

  const drawSun = () => {
    const s = find('#sleep-chart');
    const W = s.clientWidth;
    if (!W) {
      return;
    }
    const H = 380;
    const g = W / DAY_COUNT;
    const Y = (h) => (h / 24) * 350;
    s.setAttribute('viewBox', `0 0 ${W} ${H}`);
    // One path for each color. An hour with sunrise or sunset in it is split at that minute.
    const dark = [];
    const light = [];
    const asleepInDark = [];
    const asleepInLight = [];
    for (const [cell, { asleep, sunUp }] of LOCAL_HOURS) {
      const x = Math.floor(cell / 24) * g;
      const box = (from, to) =>
        `M${x.toFixed(2)} ${Y(from).toFixed(2)}h${(g + 0.3).toFixed(2)}V${(Y(to) + 0.2).toFixed(2)}h${(-g - 0.3).toFixed(2)}z`;
      const top = cell % 24;
      (asleep ? asleepInDark : dark).push(box(top, top + 1));
      for (const [up, down] of sunUp) (asleep ? asleepInLight : light).push(box(top + up, top + down));
    }
    const path = (boxes, fill) => `<path d="${boxes.join('')}" fill="${fill}"/>`;
    s.innerHTML =
      path(dark, '#071133') +
      path(asleepInDark, COLORS[0]) +
      path(light, '#5d5638') +
      path(asleepInLight, '#ffd23f') +
      MONTHS_SHORT.map((m, i) =>
        W > 560 || i % 2 === 0 ? `<text x="${firstDayOf(i) * g}" y="372">${m}</text>` : '',
      ).join('');
  };

  const showSunCutoff = () => {
    const h = +find('#sleep-cutoff').value;
    const s = ALL_DAYLIGHT_SLEPT - ALL_DAYS.reduce((x, d) => x + daylightSlept(d, h), 0);
    find('#sleep-cutoff-label').textContent = hourLabel(h);
    find('#sleep-cutoff').setAttribute('aria-valuetext', hourLabel(h));
    find('#sleep-result').textContent =
      `${Math.round(s)} hours of light back, about ${Math.round((s / ALL_DAYS.length) * 60)} minutes a day.`;
  };
  find('#sleep-cutoff').oninput = showSunCutoff;
  showSunCutoff();
  const sunResize = new ResizeObserver(drawSun);
  sunResize.observe(find('#sleep-box'));

  // ---------- Connections: correlations ----------

  // Correlations between daily hours, without the two trips to Asia (March 20 to April 5, June 24 to July 11)
  const DAYS_AT_HOME = ALL_DAYS.filter((d) => !((d >= 78 && d <= 94) || (d >= 174 && d <= 191)));
  const HOURS_BY_CATEGORY = NAMES.map((_, c) => DAYS_AT_HOME.map((d) => DAILY_HOURS[d][c]));
  const average = (a) => a.reduce((x, y) => x + y, 0) / a.length;

  const correlation = (a, b) => {
    const x = average(a);
    const y = average(b);
    let p = 0;
    let q = 0;
    let r = 0;
    a.forEach((v, i) => {
      p += (v - x) * (b[i] - y);
      q += (v - x) ** 2;
      r += (b[i] - y) ** 2;
    });
    return p / Math.sqrt(q * r);
  };
  const CORRELATIONS = HOURS_BY_CATEGORY.map((a) => HOURS_BY_CATEGORY.map((b) => correlation(a, b)));
  const signed = (v) => (v < 0 ? '−' : '+') + Math.abs(v).toFixed(2);
  let pairWith = 0;

  const drawPairs = () => {
    find('#pair-buttons').innerHTML = NAMES.map(
      (n, i) => `<button type="button" data-k="${i}" aria-pressed="${i === pairWith}">${n}</button>`,
    ).join('');
    find('#pair-bars').innerHTML = NAMES.map((n, i) => [n, CORRELATIONS[pairWith][i], i])
      .filter((x) => x[2] !== pairWith)
      .sort((a, b) => a[1] - b[1])
      .map(([n, v, c]) => {
        const weak = Math.abs(v) < 0.12;
        const w = (Math.abs(v) / 0.4) * 50;
        return `<div class="pair-bar"><span>${n}</span><i><b style="${v < 0 ? 'right' : 'left'}:50%;width:${w}%;background:${COLORS[c]};opacity:${weak ? 0.35 : 1}"></b></i><span>${signed(v)}</span></div>`;
      })
      .join('');
  };
  find('#pair-buttons').onclick = (e) => {
    const b = e.target.closest('button');
    if (b) {
      pairWith = +b.dataset.k;
      drawPairs();
      find(`#pair-buttons [data-k="${pairWith}"]`).focus({ preventScroll: true });
      // On phones, bring the bars that changed onto the screen, with the buttons still above them
      if (innerWidth <= 700 && find('#pair-bars').getBoundingClientRect().bottom > innerHeight)
        find('#pair-buttons').scrollIntoView({
          behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth',
        });
    }
  };
  drawPairs();

  // ---------- Words ----------

  const countByMonth = (w) => {
    const m = Array(12).fill(0);
    w.days.forEach((i) => m[dayToDate(i).getUTCMonth()]++);
    return m;
  };
  const joinWithAnd = (a) =>
    a.length < 3 ? a.join(' and ') : a.slice(0, -1).join(', ') + ', and ' + a[a.length - 1];
  const SORT_BY = {
    az: (a, b) => a.word.localeCompare(b.word),
    most: (a, b) => b.days.length - a.days.length || a.word.localeCompare(b.word),
    peak: (a, b) => {
      const p = (w) => {
        const m = countByMonth(w);
        return m.indexOf(Math.max(...m));
      };
      return p(a) - p(b) || a.word.localeCompare(b.word);
    },
  };
  const monthBars = (m, x) =>
    `<div class="month-bars" role="img" aria-label="Days used in each month: ${m.map((v, i) => MONTHS_SHORT[i] + ' ' + v).join(', ')}">${m.map((v, i) => `<span><em>${v || ''}</em><i class="${v === x && x > 1 ? 'peak' : ''}" style="height:${v * (x > 6 ? 96 / x : 18)}px"></i>${MONTHS_SHORT[i][0]}</span>`).join('')}</div>`;

  const peakText = (w, m, x) => {
    const pk = MONTHS.filter((_, i) => m[i] === x);
    return x === 1
      ? 'No month stands out.'
      : `Peaks in ${joinWithAnd(pk)}: ${x} of ${w.days.length} days${pk.length > 1 ? ' each' : ''}.`;
  };

  const drawCommonWords = (j) => {
    const mx = COMMON[0].days.length;
    find('#common-word-buttons').innerHTML = COMMON.map(
      (w, i) =>
        `<button type="button" data-i="${i}" aria-pressed="${i === j}"><span>${escapeHtml(w.word)}</span><i><b style="width:${(w.days.length / mx) * 100}%"></b></i><span>${w.days.length}</span></button>`,
    ).join('');
    const w = COMMON[j];
    const m = countByMonth(w);
    const x = Math.max(...m);
    find('#common-word-months').innerHTML =
      `<h3>${escapeHtml(w.word)}</h3>${monthBars(m, x)}<figcaption>${peakText(w, m, x)}</figcaption>`;
  };
  find('#common-word-buttons').onclick = (e) => {
    const b = e.target.closest('button');
    if (b) {
      drawCommonWords(+b.dataset.i);
      find(`#common-word-buttons [data-i="${b.dataset.i}"]`).focus();
    }
  };
  drawCommonWords(0);

  const drawDictionary = (k) => {
    find('#words').innerHTML = [...WORDS]
      .sort(SORT_BY[k])
      .map((w) => {
        const m = countByMonth(w);
        const x = Math.max(...m);
        return `<article class="word-entry"><div><h2>${escapeHtml(w.word)}</h2><p class="meta">${escapeHtml(w.part)}</p><p>${escapeHtml(w.definition)}</p><ul>${w.quotes.map((e) => `<li>“${escapeHtml(e[1])}” <span>${dateLabel(e[0])}</span></li>`).join('')}</ul></div><figure>${monthBars(m, x)}<figcaption>${peakText(w, m, x)}</figcaption></figure></article>`;
      })
      .join('');
  };
  document.querySelectorAll('#word-order button').forEach(
    (b) =>
      (b.onclick = () => {
        document
          .querySelectorAll('#word-order button')
          .forEach((x) => x.setAttribute('aria-pressed', x === b));
        drawDictionary(b.dataset.s);
      }),
  );
  drawDictionary('peak');
  drawActivities();
  drawStripes();

  // ---------- Links to the parts: mark the part being read
  const PART_LINKS = [...document.querySelectorAll('.part-links a:not([hidden])')];

  // The height of these links, which take two lines on phones, for the squares pinned below them (phone.css)
  const partLinks = document.querySelector('.part-links');
  new ResizeObserver(() => {
    if (partLinks.offsetHeight)
      document.documentElement.style.setProperty('--links', partLinks.offsetHeight + 'px');
  }).observe(partLinks);

  const markCurrentPart = () => {
    if (!find('[data-page="hours"]').offsetParent) {
      return;
    }
    let k = null;
    PART_LINKS.forEach((a) => {
      const part = document.getElementById('s-' + a.hash.slice(1));
      // On phones, the squares are above the text of "The year," so that part starts with them
      if ((part.closest('#year-squares') || part).getBoundingClientRect().top < innerHeight * 0.35) {
        k = a;
      }
    });
    PART_LINKS.forEach((a) => {
      const on = a === k;
      if (on && !a.classList.contains('on')) {
        const p = a.parentNode;
        p.scrollLeft = a.offsetLeft - p.clientWidth / 2 + a.offsetWidth / 2;
      }
      a.classList.toggle('on', on);
    });
  };
  addEventListener('scroll', markCurrentPart, {
    passive: true,
  });
  markCurrentPart();
}
