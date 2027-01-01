// The moving squares: one for each logged hour, rearranged as the reader scrolls. The text beside them is in index.html.
{
  const find = (s) => document.querySelector(s);
  const findAll = (s) => [...document.querySelectorAll(s)];
  const DAY_COUNT = HOURS.length / 24;
  const COLORS = CATEGORIES.map((c) => c.color);
  const NAMES = CATEGORIES.map((c) => c.name.toLowerCase());
  const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dayToDate = (i) => new Date(2026, 0, 1 + i);
  const dayNumber = (m, d) => Math.round((Date.UTC(2026, m - 1, d) - Date.UTC(2026, 0, 1)) / 864e5);
  const hourLabel = (h) => String(h).padStart(2, '0') + ':00';

  const categoryAt = (i, h) => {
    const c = HOURS[i * 24 + h];
    return c === '.' ? null : +c;
  };
  const hoursOf = (i) =>
    Array.from(
      {
        length: 24,
      },
      (_, h) => categoryAt(i, h),
    );
  const DAYS = [...Array(DAY_COUNT).keys()];
  const isWeekday = (i) => dayToDate(i).getDay() % 6 > 0;
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const average = (a) => (a.length ? sum(a) / a.length : 0);
  const DAILY_HOURS = DAYS.map((i) => {
    const t = Array(10).fill(0);
    hoursOf(i).forEach((v) => {
      if (v != null) {
        t[v]++;
      }
    });
    return t;
  });
  const HIGH_SCHOOL = DAYS.filter((i) => i >= dayNumber(1, 5) && i <= dayNumber(3, 18));
  const COLLEGE = DAYS.filter((i) => i >= dayNumber(8, 24) && i <= dayNumber(12, 7));
  const SQUARES = [];
  for (let i = 0; i < DAY_COUNT; i++) {
    for (let h = 0; h < 24; h++) {
      const c = categoryAt(i, h);
      if (c != null) {
        SQUARES.push([i, h, c]);
      }
    }
  }
  const SQUARE_COUNT = SQUARES.length;
  const hourNumber = (i, h) => i * 24 + h;
  const squareAt = {};
  SQUARES.forEach((t, k) => (squareAt[hourNumber(t[0], t[1])] = k));

  // The last three are finals.
  const EXAM_DAYS = [
    [3, 17],
    [5, 7],
    [5, 20],
    [10, 6],
    [10, 15],
    [11, 12],
    [11, 19],
    [12, 11],
    [12, 12],
    [12, 14],
  ].map((e) => dayNumber(...e));
  // The squares from three days before an exam to three days after, one column a day. The finals are so close
  // together that some hours belong in several columns, so each extra use of a square gets a copy of it.
  // Copies come after the real squares, and only this step shows them.
  const COPIES = [];
  const usedInExams = new Set();
  const EXAM_COLUMNS = [-3, -2, -1, 0, 1, 2, 3].map((offset) =>
    EXAM_DAYS.flatMap((e) => [...Array(24).keys()].map((h) => squareAt[hourNumber(e + offset, h)]))
      .filter((k) => k != null)
      .map((k) => {
        if (usedInExams.has(k)) return SQUARE_COUNT + COPIES.push(k) - 1;
        usedInExams.add(k);
        return k;
      }),
  );
  const DRAWN = [...SQUARES, ...COPIES.map((k) => SQUARES[k])];
  const STEPS = findAll('#year-squares .step');
  // On a wide screen one pinned chart serves every step. Otherwise each step has a chart of its own, in the text.
  const isPinned = matchMedia('(min-width: 900px)');
  const pinnedCanvas = find('#year-canvas');
  const stepCanvases = STEPS.map((step) => {
    const c = pinnedCanvas.cloneNode();
    c.removeAttribute('id');
    c.className = 'step-canvas';
    c.setAttribute('aria-label', 'Chart of logged hours: ' + step.querySelector('h2').textContent);
    step.insertBefore(c, step.querySelector('.small'));
    return c;
  });
  let canvas = pinnedCanvas;
  let pen = canvas.getContext('2d');
  const from = new Float32Array(DRAWN.length * 5);
  const target = new Float32Array(DRAWN.length * 5);
  const shown = new Float32Array(DRAWN.length * 5);
  let width = 0;
  let height = 0;
  let currentStep = 0;
  let startTime = 0;
  let labels = [];
  // Lines under and over the squares: { points: [[x, y], …], color, width }
  let lines = [];
  // Squares drawn in another color than their activity's
  let tints = {};
  // Where each label was drawn last, so a label in both steps slides instead of fading
  let previousLabels = {};
  let frame = 0;
  let firstDraw = true;
  const REDUCED_MOTION = matchMedia('(prefers-reduced-motion:reduce)').matches;

  const place = (k, x, y, w, h, a) => {
    const o = k * 5;
    target[o] = x;
    target[o + 1] = y;
    target[o + 2] = w;
    target[o + 3] = h;
    target[o + 4] = a;
  };
  const TOTALS = Array(10).fill(0);
  SQUARES.forEach((t) => TOTALS[t[2]]++);
  const HIGH_SCHOOL_WEEKDAYS = HIGH_SCHOOL.filter(isWeekday);
  const COLLEGE_WEEKDAYS = COLLEGE.filter(isWeekday);
  // Days by hours with friends, in the same four groups as Connections
  const FRIEND_GROUPS = [
    ['0 h', 0, 0],
    ['1 to 3 h', 1, 3],
    ['4 to 6 h', 4, 6],
    ['7+ h', 7, 24],
  ].map(([name, least, most]) => ({
    name,
    days: DAYS.filter((i) => DAILY_HOURS[i][6] >= least && DAILY_HOURS[i][6] <= most),
  }));
  const averageWords = (days) => average(days.map((i) => NOTE_LENGTHS[i]));

  const arrangeYear = () => {
    const top = 22;
    const cw = width / DAY_COUNT;
    const ch = (height - top - 6) / 24;
    SQUARES.forEach((t, k) => place(k, t[0] * cw, top + t[1] * ch, Math.max(cw * 0.94, 0.7), ch * 0.9, 1));
    for (let m = 0; m < 12; m++) {
      if (width > 520 || m % 2 == 0) {
        labels.push([MONTHS_SHORT[m], dayNumber(m + 1, 1) * cw, 14]);
      }
    }
  };

  const arrangeStacks = (cols, x0, w, y0, h, unit, ord, al) => {
    cols.forEach((ks, j) => {
      ks.sort((a, b) => ord(DRAWN[a][2]) - ord(DRAWN[b][2]) || a - b);
      ks.forEach((k, q) =>
        place(
          k,
          x0 + j * w + w * 0.06,
          y0 + h - ((q + 1) * h) / unit,
          w * 0.88,
          (h / unit) * 0.94 + 0.15,
          al(k),
        ),
      );
    });
  };

  // One day, or the first week with one row a day

  // On phones, the day takes two rows of 12, so that its squares are larger
  const arrangeHalves = () => {
    const s = Math.min(width / 12, (height - 70) / 2, 120);
    const ox = (width - s * 12) / 2;
    const oy = height / 2 - s;
    SQUARES.forEach(([d, h], k) =>
      place(k, ox + (h % 12) * s + s * 0.05, oy + (h < 12 ? 0 : s) + s * 0.05, s * 0.9, s * 0.9, d ? 0 : 1),
    );
    [0, 6, 12, 18].forEach((h) =>
      labels.push([hourLabel(h), ox + (h % 12) * s + 2, h < 12 ? oy - 9 : oy + 2 * s + 20]),
    );
  };

  const arrangeDays = (rows) => {
    if (rows === 1 && innerWidth <= 700) return arrangeHalves();
    const half = rows === 1;
    const cols = 24;
    const rw = half ? 1 : 7;
    const pad = half ? 0 : 52;
    const s = Math.min((width - pad) / cols, (height - 70) / rw, 120);
    const ox = pad + (width - pad - s * cols) / 2;
    const oy = (height - s * rw) / 2;
    SQUARES.forEach((t, k) => {
      const c = t[1];
      const r = t[0];
      place(
        k,
        ox + c * s + s * 0.05,
        oy + Math.min(r, rw) * s + s * 0.05,
        s * 0.9,
        s * 0.9,
        t[0] < rows ? 1 : 0,
      );
    });
    if (!half) {
      for (let r = 0; r < 7; r++) {
        labels.push([
          WEEKDAYS[dayToDate(r).getDay()].slice(0, 3) + ' ' + (r + 1),
          ox - pad,
          oy + (r + 0.5) * s + 5,
        ]);
      }
    }
    [0, 6, 12, 18].forEach((h) => labels.push([hourLabel(h), ox + h * s + 2, oy - 9]));
  };

  // One arrangement for each step of the text, in order
  const ARRANGEMENTS = [
    () => {
      const s = Math.min(width, height) * 0.45;
      SQUARES.forEach((t, k) => place(k, (width - s) / 2, (height - s) / 2, s, s, k ? 0 : 1));
      labels.push(['January 1, 00:00', width / 2, (height - s) / 2 - 12, 1]);
    },
    () => arrangeDays(1),
    () => arrangeDays(7),
    () => arrangeYear(),
    () => {
      const o = [...Array(10).keys()].sort((a, b) => TOTALS[b] - TOTALS[a]);
      const rh = (height - 6) / 10;
      const bh = rh - 22;
      const s = Math.min(Math.sqrt((width * bh) / TOTALS[o[0]]) * 0.99, bh);
      const m = Math.max(1, Math.floor(bh / s));
      const q = Array(10).fill(0);
      const r = [];
      o.forEach((c, j) => {
        r[c] = j;
        labels.push([
          NAMES[c][0].toUpperCase() + NAMES[c].slice(1) + '  ' + TOTALS[c].toLocaleString() + ' h',
          0,
          j * rh + 15,
        ]);
      });
      const cols = Math.ceil(TOTALS[o[0]] / m);
      const u = Math.min(s, width / cols);
      SQUARES.forEach((t, k) => {
        const z = q[t[2]]++;
        place(k, ((z / m) | 0) * u, r[t[2]] * rh + 20 + (z % m) * s, u * 0.86, s * 0.86, 1);
      });
    },
    () => {
      const c = Array.from(
        {
          length: 24,
        },
        () => [],
      );
      SQUARES.forEach((t, k) => c[t[1]].push(k));
      arrangeStacks(
        c,
        0,
        width / 24,
        4,
        height - 30,
        DAY_COUNT,
        (x) => x,
        () => 1,
      );
      for (let h = 0; h < 24; h += width > 520 ? 3 : 6) {
        labels.push([hourLabel(h), (h * width) / 24 + 2, height - 8]);
      }
    },
    () => {
      const ph = (height - 66) / 2;
      SQUARES.forEach((t, k) => place(k, (t[0] * width) / DAY_COUNT, height / 2, 0.5, 0.5, 0));
      [
        [HIGH_SCHOOL_WEEKDAYS, 24, 'High school weekdays (' + HIGH_SCHOOL_WEEKDAYS.length + ')'],
        [COLLEGE_WEEKDAYS, 24 + ph + 22, 'College weekdays, fall (' + COLLEGE_WEEKDAYS.length + ')'],
      ].forEach(([ds, y, l]) => {
        const c = Array.from(
          {
            length: 24,
          },
          (_, h) => ds.map((i) => squareAt[hourNumber(i, h)]).filter((k) => k != null),
        );
        arrangeStacks(
          c,
          0,
          width / 24,
          y,
          ph,
          ds.length,
          (x) => x,
          (k) => (SQUARES[k][1] === 7 ? 1 : 0.42),
        );
        labels.push([l, 0, y - 7]);
      });
      for (let h = 1; h < 24; h += width > 520 ? 3 : 6) {
        labels.push([hourLabel(h), (h * width) / 24 + 2, height - 4]);
      }
    },
    () => {
      SQUARES.forEach((t, k) => place(k, (t[0] * width) / DAY_COUNT, height / 2, 0.5, 0.5, 0));
      const c = EXAM_COLUMNS;
      const slots = EXAM_DAYS.length * 24;
      const st = (x) => x === 2 || x === 3;
      arrangeStacks(
        c,
        0,
        width / 7,
        26,
        height - 56,
        slots,
        (x) => (st(x) ? x - 5 : x),
        (k) => (st(DRAWN[k][2]) ? 1 : 0.16),
      );
      const uh = (height - 56) / slots;
      c.forEach((ks, j) => {
        const x = (j * width) / 7 + width / 14;
        const studying = ks.filter((k) => st(DRAWN[k][2])).length;
        const hours = (n) => (n / EXAM_DAYS.length).toFixed(1) + (width > 520 ? ' h' : '');
        labels.push([hours(studying), x, height - 30 - studying * uh - 8, 1]);
        labels.push([
          j === 3
            ? 'Exam'
            : (j > 3 ? '+' : '−') +
              Math.abs(j - 3) +
              (width > 520 ? (Math.abs(j - 3) > 1 ? ' days' : ' day') : ''),
          (j * width) / 7 + width / 14,
          height - 8,
          1,
        ]);
      });
    },
    () => {
      SQUARES.forEach((t, k) => place(k, (t[0] * width) / DAY_COUNT, height / 2, 0.5, 0.5, 0));
      // One square a day, in a pile for each group: words in the note up, and as wide as there are days.
      // The rest of a day's squares fade into it.
      const isWide = width > 520;
      const left = isWide ? 34 : 26;
      const top = 58;
      const bottom = height - 62;
      const LONGEST = 90; // Longer notes sit above the scale, with their number of words
      const w = (width - left) / FRIEND_GROUPS.length;
      const Y = (words) => bottom - (words * (bottom - top)) / LONGEST;
      // A row is two words tall, and the widest row fills its group
      const rowOf = (d) => (NOTE_LENGTHS[d] > LONGEST ? 'over' : Math.floor((NOTE_LENGTHS[d] - 1) / 2));
      const piles = FRIEND_GROUPS.map(({ days }) => {
        const rows = {};
        for (const d of days) (rows[rowOf(d)] ??= []).push(d);
        return rows;
      });
      const rowHeight = (2 * (bottom - top)) / LONGEST;
      const across = Math.min(
        rowHeight,
        (w * 0.96) / Math.max(...piles.flatMap((p) => Object.values(p).map((x) => x.length))),
      );
      const space = isWide ? 1.5 : 0.8;
      for (const words of [0, 30, 60, 90]) {
        lines.push({
          points: [
            [left, Y(words)],
            [width, Y(words)],
          ],
          color: '#26397a',
          width: 1,
        });
        labels.push([String(words), 0, Y(words) + 5]);
      }
      labels.push(['words', 0, 12]);
      FRIEND_GROUPS.forEach(({ name, days }, j) => {
        const middle = left + (j + 0.5) * w;
        for (const [row, inRow] of Object.entries(piles[j])) {
          const isOver = row === 'over';
          const gap = isOver ? (isWide ? 44 : 27) : across;
          inRow.sort((a, b) => NOTE_LENGTHS[a] - NOTE_LENGTHS[b] || a - b);
          inRow.forEach((d, n) => {
            const x = middle + (n - (inRow.length - 1) / 2) * gap;
            const y = isOver ? top - rowHeight - 6 : bottom - (Number(row) + 1) * rowHeight;
            if (isOver) labels.push([String(NOTE_LENGTHS[d]), x, top - rowHeight - 11, 1]);
            const squares = [...Array(24).keys()]
              .map((h) => squareAt[hourNumber(d, h)])
              .filter((k) => k != null);
            const shownSquare = squares.find((k) => SQUARES[k][2] === (j ? 6 : 0)) ?? squares[0];
            if (!j) tints[shownSquare] = COLORS[0];
            for (const k of squares)
              place(
                k,
                x - (across - space) / 2,
                y,
                across - space,
                rowHeight - space,
                k === shownSquare ? 1 : 0,
              );
          });
        }
        const average = averageWords(days);
        const half = w * (isWide ? 0.4 : 0.42);
        lines.push({
          points: [
            [middle - half, Y(average)],
            [middle + half, Y(average)],
          ],
          color: '#ffd23f',
          width: 3,
        });
        labels.push([
          average.toFixed(0) + ' ',
          middle + half - (isWide ? 10 : 8),
          Y(average) - 7,
          1,
          '#ffd23f',
          '#0c1b4a',
        ]);
        labels.push([name, middle, height - 42, 1]);
        labels.push([days.length + ' days', middle, height - 24, 1, '#b7c5ea']);
      });
      labels.push(['with friends', (left + width) / 2, height - 5, 1]);
    },
  ];

  // ---------- Drawing ----------
  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

  const draw = (p) => {
    pen.clearRect(0, 0, width, height);
    for (let c = 0; c < 10; c++) {
      pen.fillStyle = COLORS[c];
      for (let k = 0; k < DRAWN.length; k++) {
        if (DRAWN[k][2] !== c) {
          continue;
        }
        const o = k * 5;
        const d = REDUCED_MOTION
          ? 1
          : ease(Math.max(0, Math.min(1, p * 1.45 - (DRAWN[k][0] / DAY_COUNT) * 0.45)));
        for (let j = 0; j < 5; j++) {
          shown[o + j] = from[o + j] + (target[o + j] - from[o + j]) * d;
        }
        if (shown[o + 4] < 0.02) {
          continue;
        }
        pen.globalAlpha = shown[o + 4];
        pen.fillStyle = tints[k] || COLORS[c];
        pen.fillRect(shown[o], shown[o + 1], shown[o + 2], shown[o + 3]);
      }
    }
    pen.globalAlpha = Math.max(0, p * 3 - 2);
    for (const line of lines) {
      pen.strokeStyle = line.color;
      pen.lineWidth = line.width;
      pen.lineJoin = 'round';
      pen.beginPath();
      line.points.forEach(([x, y]) => pen.lineTo(x, y));
      pen.stroke();
    }
    pen.fillStyle = '#f3f6ff';
    pen.font = '700 14px "Atkinson Hyperlegible",sans-serif';
    const fade = Math.max(0, p * 3 - 2);
    const slide = REDUCED_MOTION ? 1 : ease(Math.min(1, p * 1.45));
    labels.forEach((l) => {
      const o = previousLabels[l[0]];
      l.x = o ? o[0] + (l[1] - o[0]) * slide : l[1];
      l.y = o ? o[1] + (l[2] - o[1]) * slide : l[2];
      pen.globalAlpha = o ? 1 : fade;
      pen.textAlign = l[3] ? 'center' : 'left';
      pen.fillStyle = l[4] || '#f3f6ff';
      if (l[5]) {
        // An outline, to read over the squares
        pen.strokeStyle = l[5];
        pen.lineWidth = 5;
        pen.strokeText(l[0], l.x, l.y);
      }
      pen.fillText(l[0], l.x, l.y);
    });
    pen.globalAlpha = 1;
  };

  const animate = (t) => {
    const p = REDUCED_MOTION ? 1 : Math.min(1, (t - startTime) / 1300);
    draw(p);
    frame = p < 1 ? requestAnimationFrame(animate) : 0;
  };

  const EXAM_STEP = 7; // Its place in ARRANGEMENTS
  const goToStep = (s, jump) => {
    currentStep = s;
    if (!width) {
      return;
    }
    previousLabels = Object.fromEntries(labels.map((l) => [l[0], [l.x ?? l[1], l.y ?? l[2]]]));
    labels = [];
    lines = [];
    tints = {};
    from.set(shown);
    ARRANGEMENTS[s]();
    if (s !== EXAM_STEP) {
      // A copy waits, unseen, where its square is
      COPIES.forEach((k, j) => place(SQUARE_COUNT + j, ...target.subarray(k * 5, k * 5 + 4), 0));
    }
    if (firstDraw || jump) {
      from.set(target);
      shown.set(target);
      firstDraw = false;
      draw(1);
      return;
    }
    startTime = performance.now();
    if (!frame) {
      frame = requestAnimationFrame(animate);
    }
  };

  const setCanvas = (c, w, h) => {
    canvas = c;
    pen = c.getContext('2d');
    width = w;
    height = h;
    const d = Math.min(devicePixelRatio || 1, 2);
    if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) {
      c.width = Math.round(w * d);
      c.height = Math.round(h * d);
    }
    pen.setTransform(d, 0, 0, d, 0, 0);
  };
  const stopAnimation = () => {
    if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
      draw(1);
    }
  };

  // Each step's own chart waits in the previous step's arrangement, and rearranges once, when it is scrolled to
  let lastPlayed = 0;
  const useStepCanvas = (s) => {
    const c = stepCanvases[s];
    setCanvas(c, c.clientWidth, c.clientHeight);
  };
  const playStep = (s, jump) => {
    stopAnimation();
    useStepCanvas(s);
    goToStep(Math.max(0, s - 1), true);
    goToStep(s, jump);
  };
  const drawStepCanvases = () => {
    stopAnimation();
    STEPS.forEach((_, s) => {
      useStepCanvas(s);
      goToStep(s <= lastPlayed ? s : s - 1, true);
    });
  };

  const resize = () => {
    const box = isPinned.matches ? pinnedCanvas.parentNode : stepCanvases[0];
    const cs = getComputedStyle(box);
    const w = Math.round(box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight));
    const h = Math.round(box.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom));
    if (w <= 0 || h <= 0) {
      return;
    }
    if (!isPinned.matches) {
      drawStepCanvases();
    } else if (canvas !== pinnedCanvas || w !== width || h !== height) {
      stopAnimation();
      setCanvas(pinnedCanvas, w, h);
      pinnedCanvas.style.height = h + 'px';
      goToStep(currentStep, true);
    }
    onScroll();
  };

  const onScroll = () => {
    if (!width || !canvas.offsetParent) {
      return;
    }
    if (isPinned.matches) {
      let b = 0;
      STEPS.forEach((e, j) => {
        if (e.getBoundingClientRect().top < innerHeight * 0.55) {
          b = j;
        }
      });
      if (b !== currentStep) {
        goToStep(b);
      }
      return;
    }
    while (lastPlayed < STEPS.length - 1) {
      const r = stepCanvases[lastPlayed + 1].getBoundingClientRect();
      if (r.top + r.height * 0.6 > innerHeight) {
        break;
      }
      lastPlayed++;
      playStep(lastPlayed, r.bottom < 0);
    }
  };
  const resizeWatcher = new ResizeObserver(resize);
  resizeWatcher.observe(pinnedCanvas.parentNode);
  resizeWatcher.observe(stepCanvases[0]);
  // The labels are drawn, so they need the font to have loaded
  document.fonts.load('700 14px "Atkinson Hyperlegible"').then(() => !isPinned.matches && resize());
  addEventListener('scroll', onScroll, {
    passive: true,
  });

  // ---------- Numbers in the text ----------
  const withCommas = (x) => x.toLocaleString();
  const percent = (x) => Math.round(x * 100);
  find('#sleep-hours').textContent = withCommas(TOTALS[0]);
  find('#sleep-share').textContent = percent(TOTALS[0] / SQUARE_COUNT);
  find('#leisure-hours').textContent = withCommas(TOTALS[5]);
  find('#academic-hours').textContent = withCommas(TOTALS[3]);
  const countsByHour = Array.from(
    {
      length: 24,
    },
    () => Array(10).fill(0),
  );
  SQUARES.forEach((t) => countsByHour[t[1]][t[2]]++);
  const topShareByHour = countsByHour.map((r) => Math.max(...r) / sum(r));
  const leastPredictableHour = topShareByHour.indexOf(Math.min(...topShareByHour));
  find('#asleep-at-5').textContent = percent(countsByHour[5][0] / sum(countsByHour[5]));
  find('#least-predictable-hour').textContent = hourLabel(leastPredictableHour);
  find('#least-predictable-share').textContent = percent(topShareByHour[leastPredictableHour]);
  const asleepAt7 = (d) => percent(d.filter((i) => categoryAt(i, 7) === 0).length / d.length);
  find('#asleep-at-7-high-school').textContent = asleepAt7(HIGH_SCHOOL_WEEKDAYS);
  find('#asleep-at-7-college').textContent = asleepAt7(COLLEGE_WEEKDAYS);
  // Schoolwork and academic activities together
  const fromExam = (...offsets) =>
    average(
      offsets.flatMap((o) => EXAM_DAYS.map((e) => DAILY_HOURS[e + o][2] + DAILY_HOURS[e + o][3])),
    ).toFixed(1);
  find('#schoolwork-exam-day').textContent = fromExam(0) + ' h';
  find('#schoolwork-day-before').textContent = fromExam(-1);
  find('#schoolwork-3-days-before').textContent = fromExam(-3);
  find('#friends-short-notes').textContent = averageWords(FRIEND_GROUPS[0].days).toFixed(0);
  find('#friends-long-notes').textContent = averageWords(FRIEND_GROUPS[3].days).toFixed(0);
  // The slope of the best straight line through the days
  const friendMean = average(DAYS.map((i) => DAILY_HOURS[i][6]));
  find('#ye3').textContent = (
    sum(DAYS.map((i) => (DAILY_HOURS[i][6] - friendMean) * NOTE_LENGTHS[i])) /
    sum(DAYS.map((i) => (DAILY_HOURS[i][6] - friendMean) ** 2))
  ).toFixed(1);
  find('#schoolwork-days-after').textContent = fromExam(1, 2, 3);

  window.scrollToPart();
}
