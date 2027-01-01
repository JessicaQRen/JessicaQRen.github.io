// Mostly movies. The films are in movies-data.js. The words are in movies.html, and the look is in movies.css.
{
  const find = (s) => document.querySelector(s);
  const findAll = (s) => [...document.querySelectorAll(s)];

  // "a | b" lines to rows, with numbers after the title
  const rows = (text) =>
    text
      .trim()
      .split('\n')
      .filter(Boolean)
      .map((l) => {
        const [title, ...rest] = l.split(' | ');
        return [title, ...rest.map(Number)];
      });
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const average = (a) => (a.length ? sum(a) / a.length : 0);
  const randomBelow = (n) => Math.floor(Math.random() * n);
  const escapeHtml = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;',
        })[c],
    );

  const chart = (el, H, fn) => {
    let w = 0;
    const go = () => {
      const W = el.clientWidth || 600;
      el.setAttribute('viewBox', `0 0 ${W} ${H}`);
      el.style.height = H + 'px';
      el.innerHTML = fn(W, H);
    };
    new ResizeObserver(() => {
      if (el.clientWidth !== w) {
        w = el.clientWidth;
        go();
      }
    }).observe(el);
    go();
    return go;
  };

  const copyText = async (s, el) => {
    try {
      await navigator.clipboard.writeText(s);
      el.textContent = 'Copied.';
    } catch {
      el.textContent = 'Copying was blocked here. The text: ' + s;
    }
  };
  const REDUCED_MOTION = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const isWide = () => innerWidth >= 960;
  // The same test as in movies.css. On phones the screen stays on top, and the cards slide up from below it.
  const isPhone = () => matchMedia('(max-width: 700px), (max-width: 959px) and (pointer: coarse)').matches;

  const onCardScroll = (sel, fn) => {
    const cs = findAll(sel + ' .card');
    let cur = -1;
    const f = () => {
      const line = isPhone() ? 0.86 : 0.72;
      let k = 0;
      cs.forEach((c, i) => {
        if (c.getBoundingClientRect().top < innerHeight * line) {
          k = i;
        }
      });
      if (k !== cur) {
        cur = k;
        fn(k);
      }
    };
    addEventListener('scroll', f, {
      passive: true,
    });
    addEventListener('resize', f);
    f();
  };

  const fitCanvas = (cv, draw) => {
    const g = cv.getContext('2d');
    let W = 0;
    let H = 0;
    const f = () => {
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      if (!w || (w === W && h === H)) {
        return;
      }
      W = w;
      H = h;
      const d = Math.min(devicePixelRatio || 1, 2);
      cv.width = w * d;
      cv.height = h * d;
      g.setTransform(d, 0, 0, d, 0, 0);
      draw(g, W, H);
    };
    new ResizeObserver(f).observe(cv);
    f();
  };

  const mixColors = (a, b, t) => {
    const p = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
    const x = p(a);
    const y = p(b);
    return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join()})`;
  };

  // RA is [title, year, stars]; FR is [series, [[year, title, stars], ...]]
  const RATED = rows(FILMS);
  const stars = Object.fromEntries(RATED.map((r) => [r[0] + r[1], r[2]]));
  const SERIES_LIST = SERIES.trim()
    .split(/^# /m)
    .filter(Boolean)
    .map((s) => {
      const [name, ...films] = s.trim().split('\n');
      return [name, rows(films.join('\n')).map(([t, y]) => [y, t, stars[t + y]])];
    })
    .sort((a, b) => (a[0] < b[0] ? -1 : 1));
  const WATCH = rows(WATCHLIST);
  const canvas = find('#c');
  const FILM_COUNT = RATED.length;
  const from = new Float32Array(FILM_COUNT * 3);
  const target = new Float32Array(FILM_COUNT * 3);
  const shown = new Float32Array(FILM_COUNT * 3);
  let pen;
  let width = 0;
  let height = 0;
  let currentStep = 0;
  let startTime = 0;
  let frame = 0;
  let labels = [];
  let lines = [];
  let boxes = []; // the small charts: x, y, width, height, series, row height
  let hovered = -1;
  let hoveredBox = -1;
  const MY_AVERAGE = average(RATED.map((r) => r[2]));
  const shade = (r) => mixColors('#f0c9b8', '#850d14', (r - 0.5) / 4.5);
  const seats = () => (height > 520 ? (isPhone() ? 34 : 62) : 0);
  const chartArea = () =>
    isWide()
      ? [532, 70, width - 54, height - 84 - seats()]
      : [38, 62, width - 22, height * (isPhone() ? 0.47 : 0.55)];

  // the charts are shown on a screen, with two rows of seats below it

  const drawTheater = () => {
    const [x0, , , y1] = chartArea();
    const l = isWide() ? x0 - 46 : 4;
    const R = isWide() ? width - 18 : width - 4;
    const b = y1 + 54;
    if (isPhone()) {
      // Hides the cards that have gone behind the screen
      pen.fillStyle = '#8e181e';
      pen.fillRect(0, 0, width, 8);
    }
    pen.fillStyle = '#4d070b';
    pen.fillRect(l - 4, 8, R - l + 8, b);
    pen.fillStyle = '#fff3d9';
    pen.fillRect(l + 4, 16, R - l - 8, b - 16);
    if (!seats()) {
      return;
    }
    [
      [height - seats() + 10, '#a51f27', 0],
      [height - seats() / 2 + 5, '#6b0f14', 0.5],
    ].forEach(([y, c, o]) => {
      const w = 54;
      pen.fillStyle = c;
      for (let x = -w + o * w; x < width + w; x += w) {
        pen.beginPath();
        pen.roundRect(x + 4, y, w - 8, 70, [13, 13, 0, 0]);
        pen.fill();
      }
    });
  };

  const place = (k, x, y, r) => {
    target[k * 3] = x;
    target[k * 3 + 1] = y;
    target[k * 3 + 2] = r;
  };

  // ---------- Arrangements of the dots ----------
  const filmIndex = {};
  RATED.forEach((r, k) => (filmIndex[r[0] + r[1]] = k));
  const SERIES_DOTS = SERIES_LIST.map((f) => f[1].map((x) => filmIndex[x[1] + x[0]]));

  const arrangePile = () => {
    const [x0, y0, x1, y1] = chartArea();
    const c = Math.ceil(Math.sqrt((FILM_COUNT * (x1 - x0)) / (y1 - y0)));
    const s = (x1 - x0) / c;
    RATED.forEach((r, k) =>
      place(
        k,
        x0 + ((k % c) + 0.5) * s + (Math.floor(k / c) % 2 ? s * 0.25 : -s * 0.25),
        y0 + (Math.floor(k / c) + 0.5) * s,
        s * 0.4,
      ),
    );
  };

  const arrangeByRating = () => {
    const [x0, y0, x1, y1] = chartArea();
    const w = (x1 - x0) / 10;
    const c = {};
    const per = 4;
    const mx = Math.max(
      ...[...Array(10).keys()].map((i) => RATED.filter((r) => r[2] === (i + 1) / 2).length),
    );
    const s = Math.min((w * 0.92) / per, (y1 - y0 - 30) / Math.ceil(mx / per));
    RATED.forEach((r, k) => {
      const j = r[2] * 2 - 1;
      const q = (c[j] = (c[j] ?? -1) + 1);
      place(k, x0 + j * w + w / 2 + ((q % per) - 1.5) * s, y1 - (Math.floor(q / per) + 0.5) * s, s * 0.44);
    });
    for (let j = 0; j < 10; j++) {
      labels.push([(j + 1) / 2 + '', x0 + j * w + w / 2, y1 + 20]);
      labels.push([
        (c[j] ?? -1) + 1 + '',
        x0 + j * w + w / 2,
        y1 - Math.ceil(((c[j] ?? -1) + 1) / per) * s - 9,
      ]);
    }
    labels.push(['stars', x0 + (x1 - x0) / 2, y1 + 40]);
    return (v) => x0 + (v * 2 - 1 + 0.5) * w;
  };

  const drawStarLines = () => {
    const [x0, y0, x1, y1] = chartArea();
    [1, 2, 3, 4, 5].forEach((v) => {
      const y = y1 - ((v - 0.5) / 4.5) * (y1 - y0);
      lines.push([x0, y, x1, y, '#3a050826', 1]);
      labels.push([v + '★', x0 - 14, y + 5]);
    });
    return (v) => y1 - ((v - 0.5) / 4.5) * (y1 - y0);
  };
  const STEPS = [
    arrangePile,
    () => {
      const X = arrangeByRating();
      const [, y0, , y1] = chartArea();
      lines.push([X(MY_AVERAGE), y0 - 18, X(MY_AVERAGE), y1, '#15296b', 3]);
      labels.push(['average ' + MY_AVERAGE.toFixed(1), X(MY_AVERAGE), y0 - 26, '#15296b']);
    },
    () => {
      const [x0, , x1, y1] = chartArea();
      const D = [1930, 1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020];
      const w = (x1 - x0) / D.length;
      const Y = drawStarLines();
      const c = {};
      RATED.forEach((r, k) => {
        const j = D.indexOf(Math.floor(r[1] / 10) * 10);
        const z = j + '|' + r[2];
        const q = (c[z] = (c[z] ?? -1) + 1);
        const mxq = RATED.filter((a) => Math.floor(a[1] / 10) * 10 === D[j] && a[2] === r[2]).length;
        const s = Math.min((w * 0.86) / mxq, 10);
        place(k, x0 + (j + 0.5) * w + (q - (mxq - 1) / 2) * s, Y(r[2]), isWide() ? 4.4 : 2.8);
      });
      let pv = null;
      D.forEach((d, j) => {
        const m = average(RATED.filter((r) => Math.floor(r[1] / 10) * 10 === d).map((r) => r[2]));
        const x = x0 + (j + 0.5) * w;
        if (pv) {
          lines.push([...pv, x, Y(m), '#15296b', 4]);
        }
        pv = [x, Y(m)];
        if (width > 700 || j % 2 === 0) {
          labels.push([d + 's', x, y1 + 24]);
        }
      });
    },
    () => arrangeSharedLines(),
    () => arrangeSmallCharts(),
  ];

  // red if the final film is lower than the first, orange if level, yellow if higher
  const change = (f) => f[1][f[1].length - 1][2] - f[1][0][2];
  const changeColor = (f) => (change(f) < 0 ? '#9b1c22' : change(f) > 0 ? '#e0a010' : '#d2601a');
  const hideDots = (x, y) => RATED.forEach((r, k) => place(k, x, y, 0));

  // series with the same ratings in the same order share one line
  const sameRatings = {};
  SERIES_LIST.forEach((f, i) => (sameRatings[f[1].map((x) => x[2])] ??= []).push(i));
  const SHARED_LINES = Object.values(sameRatings).sort(
    (p, q) => change(SERIES_LIST[p[0]]) - change(SERIES_LIST[q[0]]) || q.length - p.length,
  );

  // first film on the left, final film on the right, any others evenly between
  const arrangeSharedLines = () => {
    const [x0, , x1, y1] = chartArea();
    const Y = drawStarLines();
    hideDots((x0 + x1) / 2, y1 + height);
    const left = x0 + (x1 - x0) * 0.1;
    const right = x0 + (x1 - x0) * 0.9;
    SHARED_LINES.forEach((group) => {
      const f = SERIES_LIST[group[0]];
      const X = (n) => left + (n / (f[1].length - 1)) * (right - left);
      f[1].forEach((x, n) => {
        group.forEach((i) => place(SERIES_DOTS[i][n], X(n), Y(x[2]), isWide() ? 4.5 : 3));
        if (n) {
          const thickness = 1.4 + (group.length - 1) * (isWide() ? 2.6 : 1.8);
          lines.push([X(n - 1), Y(f[1][n - 1][2]), X(n), Y(x[2]), changeColor(f) + 'b0', thickness]);
        }
      });
    });
    labels.push(['first film', left, y1 + 24], ['final film', right, y1 + 24]);
  };

  // one small chart per series, from the biggest drop to the biggest rise
  const BY_CHANGE = SERIES_LIST.map((f, i) => i).sort(
    (p, q) => change(SERIES_LIST[p]) - change(SERIES_LIST[q]) || p - q,
  );

  const shorten = (text, w) => {
    if (pen.measureText(text).width <= w) {
      return text;
    }
    let t = text;
    while (t && pen.measureText(t + '…').width > w) {
      t = t.slice(0, -1);
    }
    return t.trim() + '…';
  };

  // The name in as many lines as it needs, up to a limit. Only the last line is ever cut.
  const wrapName = (name, w, limit) => {
    const words = name.split(' ');
    const rows = [];
    while (words.length && rows.length < limit - 1) {
      let row = words.shift();
      while (words.length && pen.measureText(row + ' ' + words[0]).width <= w) {
        row += ' ' + words.shift();
      }
      rows.push(row);
    }
    if (words.length) {
      rows.push(shorten(words.join(' '), w));
    }
    return rows;
  };

  const arrangeSmallCharts = () => {
    const [x0, , x1, y1] = chartArea();
    const left = isWide() ? x0 - 28 : 12;
    const right = isWide() ? width - 36 : width - 12;
    const top = 28;
    const bottom = y1 + 50;
    const columns = isWide() ? 10 : 7;
    const w = (right - left) / columns;
    const h = (bottom - top) / Math.ceil(SERIES_LIST.length / columns);
    const named = w > 62 && h > 48;
    const size = clamp(w * 0.127, 10.5, 12);
    const boxW = w - 7;
    // Every chart leaves room for two lines, so all names are one size and all charts are one height
    const nameRows = h > 66 ? 2 : 1;
    const boxH = named ? h - size * 1.12 * nameRows - 9 : h - 6;
    hideDots((x0 + x1) / 2, y1 + height);
    pen.font = `500 ${size}px Atkinson Hyperlegible,sans-serif`;
    BY_CHANGE.forEach((i, at) => {
      const f = SERIES_LIST[i];
      const x = left + (at % columns) * w + 3.5;
      const y = top + Math.floor(at / columns) * h;
      const X = (n) => x + 7 + (n / (f[1].length - 1)) * (boxW - 14);
      const Y = (v) => y + boxH - 6 - ((v - 0.5) / 4.5) * (boxH - 12);
      boxes.push([x, y, boxW, boxH, i, h]);
      f[1].forEach((film, n) => {
        place(SERIES_DOTS[i][n], X(n), Y(film[2]), clamp(w * 0.04, 2, 4));
        if (n) {
          lines.push([X(n - 1), Y(f[1][n - 1][2]), X(n), Y(film[2]), changeColor(f), isWide() ? 2.5 : 2]);
        }
      });
      if (named) {
        wrapName(f[0], w - 3, nameRows).forEach((row, n) =>
          labels.push([row, x + boxW / 2, y + boxH + size * (1 + 1.12 * n) + 1, '', size]),
        );
      }
    });
  };

  // ---------- Drawing ----------

  // hover labels stay on the screen, clear of the text beside it
  const noteEdges = () => (isWide() ? [chartArea()[0] - 38, width - 26] : [6, width - 6]);
  const noteSpace = () => noteEdges()[1] - noteEdges()[0];
  const noteLeft = (center, w) => clamp(center - w / 2, noteEdges()[0], noteEdges()[1] - w);
  const wrapText = (text, w) => {
    const wrapped = [];
    let line = '';
    text.split(' ').forEach((word) => {
      if (line && pen.measureText(line + ' ' + word).width > w) {
        wrapped.push(line);
        line = '   ' + word;
      } else {
        line = line ? line + ' ' + word : word;
      }
    });
    return [...wrapped, line];
  };

  const draw = (p) => {
    if (!pen) {
      return;
    }
    pen.clearRect(0, 0, width, height);
    drawTheater();
    const d = REDUCED_MOTION ? 1 : ease(p);
    pen.globalAlpha = clamp(p * 2.5 - 1.5, 0, 1);
    boxes.forEach((b, i) => {
      pen.fillStyle = i === hoveredBox ? '#f2b82a' : '#fbe3bb';
      pen.fillRect(b[0], b[1], b[2], b[3]);
    });
    lines.forEach((l) => {
      pen.strokeStyle = l[4];
      pen.lineWidth = l[5];
      pen.beginPath();
      pen.moveTo(l[0], l[1]);
      pen.lineTo(l[2], l[3]);
      pen.stroke();
    });
    pen.globalAlpha = 1;
    for (let k = 0; k < FILM_COUNT; k++) {
      for (let j = 0; j < 3; j++) {
        shown[k * 3 + j] = from[k * 3 + j] + (target[k * 3 + j] - from[k * 3 + j]) * d;
      }
      if (shown[k * 3 + 2] < 0.3) {
        continue;
      }
      pen.fillStyle = shade(RATED[k][2]);
      pen.beginPath();
      pen.arc(shown[k * 3], shown[k * 3 + 1], shown[k * 3 + 2], 0, 7);
      pen.fill();
    }
    pen.globalAlpha = clamp(p * 2.5 - 1.5, 0, 1);
    pen.textAlign = 'center';
    labels.forEach((l) => {
      pen.font = `500 ${l[4] || 14}px Atkinson Hyperlegible,sans-serif`;
      pen.fillStyle = l[3] || '#3a0508';
      pen.fillText(l[0], l[1], l[2]);
    });
    pen.globalAlpha = 1;
    if (hovered >= 0 && shown[hovered * 3 + 2] > 0.3) {
      const r = RATED[hovered];
      // films whose dots are stacked on the same spot
      const under =
        currentStep === 3
          ? RATED.filter(
              (f, k) =>
                k !== hovered &&
                target[k * 3 + 2] > 0.3 &&
                Math.abs(target[k * 3] - target[hovered * 3]) < 1 &&
                Math.abs(target[k * 3 + 1] - target[hovered * 3 + 1]) < 1,
            ).length
          : 0;
      const s = `${r[0]} (${r[1]}), ${r[2]}★${under ? `, and ${under} more` : ''}`;
      pen.font = '700 15px Atkinson Hyperlegible,sans-serif';
      const text = wrapText(s, noteSpace() - 22);
      const w = Math.max(...text.map((t) => pen.measureText(t).width)) + 22;
      const h = 30 + (text.length - 1) * 20;
      const x = noteLeft(shown[hovered * 3], w);
      const above = shown[hovered * 3 + 1] - shown[hovered * 3 + 2] - 10 - h;
      const below = shown[hovered * 3 + 1] + shown[hovered * 3 + 2] + 10;
      const y = above >= 8 ? above : text.length > 1 ? below : 8;
      pen.fillStyle = '#15296b';
      pen.fillRect(x, y, w, h);
      pen.fillStyle = '#fff';
      pen.textAlign = 'left';
      text.forEach((t, i) => pen.fillText(t, x + 11, y + 20 + i * 20));
      pen.strokeStyle = '#f2b82a';
      pen.lineWidth = 4;
      pen.beginPath();
      pen.arc(shown[hovered * 3], shown[hovered * 3 + 1], shown[hovered * 3 + 2] + 2, 0, 7);
      pen.stroke();
    }
    drawSeriesNote();
  };

  // the films and ratings of the small chart under the pointer
  const drawSeriesNote = () => {
    const b = boxes[hoveredBox];
    if (!b) {
      return;
    }
    const [name, films] = SERIES_LIST[b[4]];
    const size = 14;
    const setFont = (bold) => (pen.font = `${bold ? 700 : 500} ${size}px Atkinson Hyperlegible,sans-serif`);
    const text = []; // [line, bold], with long titles wrapped
    let widest = 0;
    [name, ...films.map((x) => `${x[1]} (${x[0]}), ${x[2]}★`)].forEach((t, i) => {
      setFont(!i);
      wrapText(t, Math.min(460, noteSpace() - 24)).forEach((line) => text.push([line, !i]));
    });
    text.forEach(([t, bold]) => {
      setFont(bold);
      widest = Math.max(widest, pen.measureText(t).width);
    });
    const row = size * 1.4;
    const w = widest + 24;
    const h = text.length * row + 18;
    const x = noteLeft(b[0] + b[2] / 2, w);
    const y = b[1] - h - 6 > 6 ? b[1] - h - 6 : b[1] + b[5] + 2;
    pen.fillStyle = '#15296b';
    pen.fillRect(x, y, w, h);
    pen.fillStyle = '#fff';
    pen.textAlign = 'left';
    text.forEach(([t, bold], i) => {
      setFont(bold);
      pen.fillText(t, x + 12, y + 8 + (i + 0.75) * row);
    });
  };

  const animate = (t) => {
    const p = REDUCED_MOTION ? 1 : Math.min(1, (t - startTime) / 1000);
    draw(p);
    frame = p < 1 ? requestAnimationFrame(animate) : 0;
  };

  const goToStep = (s, j) => {
    currentStep = s;
    labels = [];
    lines = [];
    boxes = [];
    from.set(shown);
    if (!width) {
      return;
    }
    STEPS[s]();
    if (j) {
      from.set(target);
      shown.set(target);
      draw(1);
      return;
    }
    startTime = performance.now();
    if (!frame) {
      frame = requestAnimationFrame(animate);
    }
  };
  fitCanvas(canvas, (G, w, h) => {
    pen = G;
    width = w;
    height = h;
    goToStep(currentStep, true);
  });
  onCardScroll('#A', (k) => {
    hovered = -1;
    hoveredBox = -1;
    goToStep(k);
  });

  const onPoint = (e) => {
    const r = canvas.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    if (boxes.length) {
      const at = boxes.findIndex((b) => x >= b[0] && x <= b[0] + b[2] && y >= b[1] && y <= b[1] + b[5]);
      if (at !== hoveredBox) {
        hoveredBox = at;
        if (!frame) {
          draw(1);
        }
      }
      return;
    }
    let b = -1;
    let m = 500;
    for (let k = 0; k < FILM_COUNT; k++) {
      if (shown[k * 3 + 2] < 0.3) {
        continue;
      }
      const d = (shown[k * 3] - x) ** 2 + (shown[k * 3 + 1] - y) ** 2;
      if (d < m) {
        m = d;
        b = k;
      }
    }
    if (b !== hovered) {
      hovered = b;
      if (!frame) {
        draw(1);
      }
    }
  };
  canvas.onpointermove = onPoint;
  canvas.onclick = onPoint;

  // ---------- Counts ----------
  find('#n5').textContent = RATED.filter((r) => r[2] === 5).length;
  find('#n1').textContent = RATED.filter((r) => r[2] <= 1).length;
  const decadeAverage = (d) =>
    average(RATED.filter((r) => Math.floor(r[1] / 10) * 10 === d).map((r) => r[2])).toFixed(1);
  find('#d80').textContent = decadeAverage(1980);
  find('#d20').textContent = decadeAverage(2020);

  // ---------- Your turn ----------
  const FIRST_ASKED = ASK_FIRST.trim().split('\n');
  const filmByTitle = {};
  RATED.forEach((r) => (filmByTitle[r[0]] ??= r));
  const QUESTIONS = FIRST_ASKED.filter((f) => filmByTitle[f]).map((f) => filmByTitle[f]);
  QUESTIONS.push(...RATED.filter((r) => !FIRST_ASKED.includes(r[0]) && r[0] !== 'Fifty Shades of Grey'));
  let asked = 0;
  let ANSWERS = [];
  let resultText = '';

  // five stars that fill to the pointer; the left half of a star is a half star
  const starRow = `<svg viewBox="0 0 120 24" aria-hidden="true">${[0, 1, 2, 3, 4]
    .map(
      (i) =>
        `<path transform="translate(${i * 24})" d="M12 1.6l3.2 6.9 7.5.9-5.5 5.2 1.4 7.4L12 18.3 5.4 22l1.4-7.4L1.3 9.4l7.5-.9z"/>`,
    )
    .join('')}</svg>`;
  const starInput = find('#rt');
  starInput.innerHTML = starRow + starRow.replace('<svg', '<svg class="lit"');
  let starValue = 0;
  let pressing = false;
  const showStars = (value) => {
    starValue = value;
    starInput.querySelector('.lit').style.clipPath = `inset(0 ${100 - value * 20}% 0 0)`;
    starInput.setAttribute('aria-valuenow', value);
    starInput.setAttribute(
      'aria-valuetext',
      value ? `${value} ${value === 1 ? 'star' : 'stars'}` : 'not rated',
    );
  };
  const starsAt = (e) => {
    const r = starInput.getBoundingClientRect();
    return clamp(Math.ceil(((e.clientX - r.left) / r.width) * 10) / 2, 0.5, 5);
  };

  const correlation = (x, y) => {
    const a = average(x);
    const b = average(y);
    const u = Math.sqrt(sum(x.map((v) => (v - a) ** 2)));
    const w = Math.sqrt(sum(y.map((v) => (v - b) ** 2)));
    return u && w ? sum(x.map((v, i) => (v - a) * (y[i] - b))) / u / w : null;
  };
  const drawComparison = chart(find('#g'), 360, (w) => {
    const r = ANSWERS.filter((a) => a[1]).slice(-9);
    const X = (v) => 14 + ((v - 0.5) / 4.5) * (w - 34);
    const h = 36;
    return `<g style="font-weight:500">${[1, 2, 3, 4, 5].map((v) => `<line x1="${X(v)}" x2="${X(v)}" y1="24" y2="352" stroke="#ffffff40"/><text x="${X(v)}" y="14" text-anchor="middle">${v}★</text>`).join('')}${
      r.length
        ? r
            .map(([f, u], i) => {
              const y = 48 + i * h;
              return `<line x1="${X(u)}" x2="${X(f[2])}" y1="${y}" y2="${y}" stroke="#fff" stroke-width="3"/><circle cx="${X(u)}" cy="${y}" r="9" fill="#fff"/><circle cx="${X(f[2])}" cy="${y}" r="6" fill="#f2b82a" stroke="#15296b" stroke-width="2"/><text x="2" y="${y - 11}">${escapeHtml(f[0].length > 34 ? f[0].slice(0, 32) + '…' : f[0])}</text>`;
            })
            .join('')
        : `<text x="${w / 2}" y="180" text-anchor="middle" style="font-size:17px">Your ratings (white) will line up</text><text x="${w / 2}" y="204" text-anchor="middle" style="font-size:17px">against mine (yellow) here.</text>`
    }</g>`;
  });

  const drawYourTurn = () => {
    const q = QUESTIONS[asked];
    const r = ANSWERS.filter((a) => a[1]);
    const m = r.length;
    const l = ANSWERS[ANSWERS.length - 1];
    find('#fl').textContent = q ? `${q[0]} (${q[1]})` : 'That was all of them.';
    find('#ct').textContent = m + ' rated';
    showStars(0);
    starInput.setAttribute('aria-disabled', !q);
    find('#un').disabled = !ANSWERS.length;
    find('#last').textContent = l
      ? l[1]
        ? `${l[0][0]}: ${l[1]} from you, ${l[0][2]} from me.`
        : `${l[0][0]}: skipped. I gave it ${l[0][2]}.`
      : '';
    const c =
      m >= 8
        ? correlation(
            r.map((a) => a[1]),
            r.map((a) => a[0][2]),
          )
        : null;
    if (m < 8) {
      resultText = `${8 - m} more to go.`;
    } else if (c == null) {
      resultText = 'You gave everything the same rating, so there is nothing to compare.';
    } else {
      const z = Math.atanh(clamp(c, -0.999, 0.999));
      const e = 1.96 / Math.sqrt(m - 3);
      const lo = Math.tanh(z - e);
      const hi = Math.tanh(z + e);
      const df = average(r.map((a) => a[1] - a[0][2]));
      const W = [...r].sort((a, b) => Math.abs(b[1] - b[0][2]) - Math.abs(a[1] - a[0][2]))[0];
      resultText = `${lo > 0.5 ? 'We clearly like the same films.' : lo > 0 ? 'We agree more than chance would explain.' : hi < 0 ? 'We reliably disagree.' : 'It could still be chance. Rate a few more.'} Our correlation is ${c.toFixed(2)} over ${m} films (95% interval ${lo.toFixed(2)} to ${hi.toFixed(2)}). ${Math.abs(df) < 0.15 ? 'We are about equally generous.' : `You are ${Math.abs(df).toFixed(1)} stars ${df > 0 ? 'more generous' : 'harsher'}.`} We are furthest apart on ${W[0][0]}: ${W[1]} from you, ${W[0][2]} from me.`;
    }
    find('#v').textContent = resultText;
    const s = ANSWERS.filter((a) => !a[1] && a[0][2] >= 4.5);
    find('#see').innerHTML = s.length
      ? `<p><b>You haven’t seen, and I gave at least 4.5:</b> ${s.map((a) => escapeHtml(a[0][0])).join(', ')}.</p>`
      : '';
    drawComparison();
  };
  const rate = () => {
    if (starValue && QUESTIONS[asked]) {
      ANSWERS.push([QUESTIONS[asked++], starValue]);
      drawYourTurn();
    }
  };
  starInput.onpointerdown = (e) => {
    if (e.button || !QUESTIONS[asked]) {
      return;
    }
    pressing = true;
    starInput.setPointerCapture(e.pointerId);
    showStars(starsAt(e));
  };
  starInput.onpointermove = (e) => {
    if (QUESTIONS[asked] && (pressing || e.pointerType === 'mouse')) {
      showStars(starsAt(e));
    }
  };
  starInput.onpointerup = () => {
    if (pressing) {
      pressing = false;
      rate();
    }
  };
  starInput.onpointercancel = () => {
    pressing = false;
    showStars(0);
  };
  starInput.onpointerleave = () => {
    if (!pressing) {
      showStars(0);
    }
  };
  starInput.onkeydown = (e) => {
    const next = {
      ArrowRight: starValue + 0.5,
      ArrowUp: starValue + 0.5,
      ArrowLeft: starValue - 0.5,
      ArrowDown: starValue - 0.5,
      Home: 0.5,
      End: 5,
    }[e.key];
    if (next !== undefined && QUESTIONS[asked]) {
      e.preventDefault();
      showStars(clamp(next, 0.5, 5));
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      rate();
    }
  };
  find('#sk').onclick = () => {
    if (QUESTIONS[asked]) {
      ANSWERS.push([QUESTIONS[asked++], 0]);
      drawYourTurn();
    }
  };
  find('#un').onclick = () => {
    if (ANSWERS.length) {
      ANSWERS.pop();
      asked--;
      drawYourTurn();
    }
  };
  find('#cp').onclick = () => copyText('Film match with Jessica: ' + resultText, find('#cs'));
  drawYourTurn();

  // ---------- What should we watch? ----------
  find('#nw').textContent = WATCH.length;
  let decade = 0;
  find('#dc').innerHTML = [
    [0, 'Any year'],
    [1, 'Before 1990'],
    [1990, '1990s'],
    [2000, '2000s'],
    [2010, '2010s'],
    [2020, '2020s'],
  ]
    .map((d) => `<button data-d="${d[0]}" aria-pressed="${!d[0]}">${d[1]}</button>`)
    .join('');

  const drawPicks = () => {
    const p = WATCH.filter(
      (w) => !decade || (decade === 1 ? w[1] < 1990 : w[1] >= decade && w[1] < decade + 10),
    );
    const o = [];
    while (o.length < 3 && o.length < p.length) {
      const x = p[randomBelow(p.length)];
      if (!o.includes(x)) {
        o.push(x);
      }
    }
    find('#pk').innerHTML = o.map((x) => `<div><p class="d">${escapeHtml(x[0])}</p>${x[1]}</div>`).join('');
  };
  find('#dc').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) {
      return;
    }
    decade = +b.dataset.d;
    findAll('#dc button').forEach((x) => x.setAttribute('aria-pressed', x === b));
    drawPicks();
  };
  find('#dr').onclick = drawPicks;
  drawPicks();
}
