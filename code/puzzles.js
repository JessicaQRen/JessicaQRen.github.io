// PPP (Password Protected Puzzles). A joke page: nothing is scanned, sent or checked.
// First screen -> select the hand -> nine puzzles -> all solved -> an article and a song.
// Up up down down left right left right B A goes straight to the article.
// It ends on the page in ARTICLE, with VIDEO playing in the corner. The look is in puzzles.css.
{
  const box = document.querySelector('#ppp');

  // ---------- Boards: each has exactly one solution. In Sumbreak that ignores the order of merges that don’t affect each other, and which way the last one goes. ----------
  const PINPOINT = { clues: ['Map', 'Janitor', 'Florida', 'Computer', 'Piano'], answer: /\bkeys?\b/i };

  // The words in ladder order. The last two are the top and bottom.
  const CROSSCLIMB = {
    words: ['CHEAT', 'CLEAT', 'BLEAT', 'BLEAK', 'BREAK'],
    clues: [
      'What loaded dice help you do',
      'What a boat’s rope is tied to at the dock',
      'Sound from a goat',
      'Like the house in a Dickens title',
      'First shot in a game of pool',
    ],
    ends: ['WHEAT', 'BREAD'],
    endsClue: 'Top and bottom: one is ground into flour to make the other.',
    start: [2, 0, 4, 1, 3],
  };

  // One character per square: its color, 0 to a.
  const QUEENS =
    '1110011111211001112212111111122221134222252233344422522333334555223366333352237a6553555277a6a5558887aaaaa558997777aaaaa99';

  // squares: 0 is a moon, 1 is a sun. signs: two squares, then = or x.
  const TANGO = {
    squares: '........0.........1.0...0....1.0.1.............................0',
    signs:
      '44-45 =, 6-14 =, 49-50 =, 42-43 x, 10-11 x, 0-1 x, 10-18 x, 26-34 x, 12-13 x, 2-10 x, 37-45 =, 57-58 x, 40-41 x, 5-6 =',
  };

  // numbers are square:number. walls are between two squares.
  const ZIP = {
    numbers: '2:6 7:7 13:8 20:1 24:5 26:12 43:2 46:11 51:3 55:9 57:4 61:10',
    walls: '50-58 33-41 26-27 36-44 48-49 45-53 14-15 38-39',
  };

  // 0 is empty.
  const SUDOKU = '000600060002500030003504010020004000';
  const SUDOKU_ANSWER = '432651165342541236623514316425254163';

  // square:size:shape:color. Size 0 is not given. S is a square, W is wide, T is tall, A is any shape.
  const PATCHES =
    '9:0:T:0 3:12:A:1 17:4:A:2 30:0:S:3 67:0:T:4 51:0:T:5 54:12:A:6 39:4:S:7 53:0:T:0 75:0:T:1 60:4:A:2 78:4:A:3';

  // # is blocked.
  const WEND = {
    letters: '#OWT##TLEK#NIASDUMB##OLC#',
    words: ['OWL', 'MINT', 'CLOUD', 'BASKET'],
  };

  const SUMBREAK = [2, 2, 8, 32, 64, 4, 4, 16, 32, 128, 4, 4, 16, 16, 128, 2, 2, 16, 8, 4, 2, 2, 4, 8, 4];
  // The merges that solve it, as from-to.
  const SUMBREAK_ANSWER =
    '24-19 19-18 18-13 8-13 15-16 16-11 5-10 10-11 11-12 20-21 21-22 23-22 22-17 17-12 12-13 13-14 0-1 6-1 1-2 7-2 2-3 3-4 4-9 9-14';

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
  const newGame = () => ({
    done: {},
    boards: {},
    past: {}, // Earlier states of each board, for Undo.
    settings: {},
  });
  let progress = newGame();
  let screen = '';
  let current = '';
  try {
    progress = JSON.parse(sessionStorage.getItem('ppp-nine-8')) || progress;
  } catch {}

  const save = () => {
    try {
      sessionStorage.setItem('ppp-nine-8', JSON.stringify(progress));
    } catch {}
  };

  // Whether a setting of the open puzzle is on.
  const isOn = (id) =>
    progress.settings[`${current}-${id}`] ?? PUZZLES[current].options.find((option) => option.id === id).on;

  // ---------- Helpers for square grids ----------
  const rowOf = (i, n) => Math.floor(i / n);
  const touching = (i, j, n) => Math.abs(rowOf(i, n) - rowOf(j, n)) + Math.abs((i % n) - (j % n)) === 1;
  const placeLabel = (i, n) => `row ${rowOf(i, n) + 1}, column ${(i % n) + 1}`;
  const readPairs = (text) => text.split(' ').map((pair) => pair.split(/[-:]/).map(Number));

  // Makes the squares once, then calls update(button, i) for each, so a drag is never interrupted.
  const drawGrid = (el, n, className, update) => {
    if (!el.querySelector('.gr')) {
      const squares = Array.from({ length: n * n }, (_, i) => `<button id="sq-${i}" data-i="${i}"></button>`);
      el.innerHTML = `<div class="gr ${className}" style="--n:${n}">${squares.join('')}<div class="over"></div></div><div class="under"></div>`;
    }
    el.querySelectorAll('.gr > button').forEach(update);
    return { over: el.querySelector('.over'), under: el.querySelector('.under') };
  };
  const setSquare = (button, className, label, html) => {
    button.className = className;
    button.setAttribute('aria-label', label);
    if (button.innerHTML !== html) {
      button.innerHTML = html;
    }
  };

  // ---------- Puzzles: each has a name, rules, a drawing for its tile, a start and draw(el, state, won). ----------
  // hint returns the squares to outline and a message. options are the settings under the rules.
  // draw returns true once the puzzle is solved. tap is a square selected; down, over and up are a drag.
  const CROWN =
    '<svg class="crown" viewBox="0 0 24 24"><path d="M3 19h18l1.5-12-6 4L12 3.5 7.5 11l-6-4z"/></svg>';
  const SUN =
    '<svg class="sign" viewBox="0 0 24 24"><path d="M12 0l3 5 5.5-1.5L19 9l5 3-5 3 1.5 5.5L15 19l-3 5-3-5-5.5 1.5L5 15l-5-3 5-3-1.5-5.5L9 5z" fill="#c8960c"/></svg>';
  const MOON =
    '<svg class="sign" viewBox="0 0 24 24"><path d="M15 1.5a11 11 0 1 0 7.5 15.5A9.5 9.5 0 0 1 15 1.5z" fill="#15296b"/></svg>';

  const PUZZLES = {
    pinpoint: {
      name: 'Pinpoint',
      rule: 'Five clues share one thing. Name it in as few guesses as you can.',
      how: 'You have five guesses. Each wrong one shows the next clue.',
      pic: '<circle cx="18" cy="18" r="15" fill="#d4766f"/><circle cx="18" cy="18" r="9" fill="#fff"/><circle cx="18" cy="18" r="4"/>',
      noUndo: true,
      start: () => ({ misses: [] }),
      isLost: (state) => state.misses.length === 5,
      draw(el, state, won) {
        const over = won || this.isLost(state);
        const clues = PINPOINT.clues.map((clue, i) =>
          i <= state.misses.length || over ? `<li>${clue}</li>` : `<li class="no">Clue ${i + 1}</li>`,
        );
        const form =
          '<form class="guess"><label for="ppp-guess">They all have</label><input id="ppp-guess" autocomplete="off" autocapitalize="off" maxlength="40"><button class="btn">Guess</button></form>';
        const misses = state.misses.map((miss) => `<s>${escapeHtml(miss)}</s>`).join(', ');
        const note = this.isLost(state) ? 'That was the last guess.' : misses;
        el.innerHTML = `<ol class="clues">${clues.join('')}</ol>${over ? '<p><b>Things with keys</b></p>' : form}<p class="note" aria-live="polite">${note}</p>`;
      },
      guess(state, text) {
        if (PINPOINT.answer.test(text)) {
          return true;
        }
        if (text) {
          state.misses.push(text);
        }
      },
    },

    crossclimb: {
      name: 'Crossclimb',
      rule: 'Answer the five clues, then order the words so that each differs from the next by one letter. That opens the top and bottom words, which follow the same rule.',
      how: 'Every word has five letters. Select a row to see its clue. Drag a row by the = at either end to move it.',
      noUndo: true,
      selected: -1,
      pic: '<path d="M8 2v32M28 2v32M8 9h20M8 18h20M8 27h20" fill="none" stroke="#9b1c22" stroke-width="5"/>',
      start: () => ({ order: [...CROSSCLIMB.start], typed: ['', '', '', '', ''], ends: ['', ''] }),
      isLadder(state) {
        const order = state.order.join('');
        return (
          CROSSCLIMB.words.every((word, i) => state.typed[i] === word) &&
          (order === '01234' || order === '43210')
        );
      },
      message(state) {
        if (this.isLadder(state)) {
          return '';
        }
        if (state.typed.some((word) => word.length < 5)) {
          return '';
        }
        const right = CROSSCLIMB.words.filter((word, i) => state.typed[i] === word).length;
        return right < 5
          ? `${right} of the 5 words are right.`
          : 'All five words are right. Now put them in order.';
      },
      clue(state) {
        return this.isLadder(state) ? CROSSCLIMB.endsClue : CROSSCLIMB.clues[this.selected];
      },
      draw(el, state, won) {
        const open = this.isLadder(state);
        if (this.selected < 0) {
          this.selected = state.order[0];
        }
        const input = (id, data, value, label, locked) =>
          `<span class="word">${this.letters(value)}<input id="${id}" ${data} value="${escapeHtml(value)}" aria-label="${label}" maxlength="5" autocomplete="off" spellcheck="false" ${locked ? 'readonly' : ''}></span>`;
        const end = (k) =>
          `<li style="order:${k * 9}">${open ? input(`end-${k}`, `data-end="${k}"`, state.ends[k], k ? 'Bottom word' : 'Top word', won) : `<span class="shut">${k ? 'Bottom' : 'Top'} word</span>`}</li>`;
        const handle = (word, side) =>
          `<button class="handle" data-handle="${word}" ${side ? 'tabindex="-1" aria-hidden="true"' : `id="handle-${word}" aria-label="Move this row. Use the up and down arrow keys."`}>=</button>`;
        const rung = (word) => {
          const locked = open ? '' : handle(word, 0);
          return `<li data-rung="${word}">${locked}${input(`word-${word}`, `data-word="${word}"`, state.typed[word], CROSSCLIMB.clues[word], open)}${open ? '' : handle(word, 1)}</li>`;
        };
        el.innerHTML = `<ol class="ladder${open ? ' open' : ''}">${end(0)}${state.order.map(rung).join('')}${end(1)}</ol><p class="clue">${this.clue(state)}</p><p class="note" aria-live="polite">${this.message(state)}</p>`;
        this.arrange(el, state);
        return open && this.endsInOrder(state).every((word, k) => state.ends[k] === word);
      },
      // Five boxes behind the text box. The next one to fill is marked.
      letters: (value) =>
        `<span class="letters" aria-hidden="true">${[0, 1, 2, 3, 4]
          .map((k) => `<i${k === value.length ? ' class="at"' : ''}>${value[k] || ''}</i>`)
          .join('')}</span>`,
      endsInOrder: (state) => (state.order[0] ? [...CROSSCLIMB.ends].reverse() : CROSSCLIMB.ends),
      // Moves rows on screen without rebuilding them, so a drag is never interrupted.
      arrange(el, state) {
        el.querySelectorAll('[data-rung]').forEach((row) => {
          row.style.order = state.order.indexOf(+row.dataset.rung) + 1;
          const word = +row.dataset.rung;
          row.classList.toggle('sel', word === this.selected && !this.isLadder(state));
        });
      },
      select(el, state, word) {
        this.selected = word;
        el.querySelector('.clue').textContent = this.clue(state);
        this.arrange(el, state);
      },
      type(state, input) {
        const before = this.isLadder(state);
        const word = input.value.toUpperCase().replace(/[^A-Z]/g, '');
        input.value = word;
        input.previousElementSibling.outerHTML = this.letters(word);
        if (input.dataset.word) {
          state.typed[input.dataset.word] = word;
        } else {
          state.ends[input.dataset.end] = word;
        }
        box.querySelector('.note').textContent = this.message(state);
        // Redraw only when something has to appear, so typing keeps its place.
        if (before !== this.isLadder(state) || state.ends.every((end) => end.length === 5)) {
          drawPuzzle();
        }
      },
      // Puts a word at a place in the order, 0 to 4.
      move(state, word, to) {
        state.order = state.order.filter((other) => other !== word);
        state.order.splice(Math.max(0, to), 0, word);
      },
    },

    queens: {
      name: 'Queens',
      size: 11,
      rule: 'Place one queen in every row, every column, and every color. Queens can’t touch, not even at a corner.',
      how: 'Select a square once for an ×, twice for a queen, again to clear it. Drag to mark several with an ×.',
      pic: '<path d="M5 29h26l2-18-8 6-7-12-7 12-8-6z"/>',
      start: () => Array(121).fill(0),
      clash(i, j) {
        const n = this.size;
        const rows = Math.abs(rowOf(i, n) - rowOf(j, n));
        const columns = Math.abs((i % n) - (j % n));
        return i !== j && (!rows || !columns || (rows < 2 && columns < 2) || QUEENS[i] === QUEENS[j]);
      },
      draw(el, state) {
        const n = this.size;
        const queens = state.flatMap((mark, i) => (mark === 2 ? [i] : []));
        const { over } = drawGrid(el, n, 'drag queens', (button, i) => {
          const mark = state[i];
          setSquare(
            button,
            `k${QUEENS[i]}`,
            `${placeLabel(i, n)}, color ${parseInt(QUEENS[i], 16) + 1}, ${['empty', 'crossed out', 'queen'][mark]}`,
            ['', '×', CROWN][mark],
          );
        });
        // One line around every color, so that the corners always meet.
        const borders = [...QUEENS].map((color, i) => {
          const x = i % n;
          const y = rowOf(i, n);
          const right = x < n - 1 && QUEENS[i + 1] !== color ? `M${x + 1} ${y}v1` : '';
          const below = y < n - 1 && QUEENS[i + n] !== color ? `M${x} ${y + 1}h1` : '';
          return right + below;
        });
        over.innerHTML = `<svg viewBox="0 0 ${n} ${n}" aria-hidden="true"><path d="${borders.join('')}"/></svg>`;
        return queens.length === n && !queens.some((i) => queens.some((j) => this.clash(i, j)));
      },
      tap(state, i) {
        state[i] = (state[i] + 1) % 3;
      },
      down(state, i) {
        this.pressed = i;
        this.dragged = false;
      },
      over(state, i) {
        this.dragged = true;
        for (const square of [this.pressed, i]) {
          state[square] ||= 1;
        }
      },
      up(state) {
        if (!this.dragged) {
          this.tap(state, this.pressed);
        }
      },
    },

    tango: {
      name: 'Tango',
      size: 8,
      rule: 'Fill every square with a sun or a moon. Each row and column has four of each, and never three of the same in a line.',
      how: 'Select a square once for a sun, twice for a moon, again to clear it. = means the two squares match. × means they differ.',
      pic: '<circle cx="12" cy="12" r="9" fill="#c8960c"/><path d="M26 15a10 10 0 1 0 8 14 9 9 0 0 1-8-14z"/>',
      options: [{ id: 'check', label: 'Auto-check', on: true }],
      pause: 1000, // Milliseconds before a mistake is marked.
      madeAt: new Map(), // When each mistake now on the board was made.
      signs: TANGO.signs.split(', ').map((sign) => {
        const [squares, kind] = sign.split(' ');
        return { squares: squares.split('-').map(Number), kind };
      }),
      start: () => [...TANGO.squares].map((mark) => (mark === '.' ? -1 : +mark)),
      findMistakes(state) {
        const n = this.size;
        const bad = new Set();
        const numbers = [...Array(n).keys()];
        const lines = numbers.flatMap((k) => [numbers.map((x) => k * n + x), numbers.map((x) => x * n + k)]);
        lines.forEach((line) => {
          for (const mark of [0, 1]) {
            const same = line.filter((i) => state[i] === mark);
            if (same.length > n / 2) {
              same.forEach((i) => bad.add(i));
            }
          }
          line.slice(2).forEach((_, k) => {
            const three = line.slice(k, k + 3);
            if (state[three[0]] >= 0 && three.every((i) => state[i] === state[three[0]])) {
              three.forEach((i) => bad.add(i));
            }
          });
        });
        this.signs.forEach(({ squares: [a, b], kind }) => {
          if (state[a] >= 0 && state[b] >= 0 && (state[a] === state[b]) !== (kind === '=')) {
            bad.add(a).add(b);
          }
        });
        return bad;
      },
      draw(el, state) {
        const n = this.size;
        const mistakes = this.findMistakes(state);
        const bad = this.oldEnough(mistakes);
        const { over } = drawGrid(el, n, '', (button, i) => {
          const given = TANGO.squares[i] !== '.';
          const mark = ['empty', 'moon', 'sun'][state[i] + 1];
          setSquare(
            button,
            `${given ? 'fix' : ''}${bad.has(i) && isOn('check') ? ' bad' : ''}`,
            `${placeLabel(i, n)}, ${mark}${given ? ', given' : ''}`,
            ['', MOON, SUN][state[i] + 1],
          );
        });
        over.innerHTML = this.signs
          .map(({ squares: [a, b], kind }) => {
            const x = ((a % n) + (b % n) + 1) / 2;
            const y = (rowOf(a, n) + rowOf(b, n) + 1) / 2;
            return `<b style="left:${(x / n) * 100}%;top:${(y / n) * 100}%">${kind === 'x' ? '×' : '='}</b>`;
          })
          .join('');
        return !state.includes(-1) && !mistakes.size;
      },
      // The mistakes to mark now. Newer ones are drawn once their pause is over.
      oldEnough(mistakes) {
        const now = Date.now();
        for (const i of this.madeAt.keys()) {
          if (!mistakes.has(i)) {
            this.madeAt.delete(i);
          }
        }
        mistakes.forEach((i) => {
          if (!this.madeAt.has(i)) {
            this.madeAt.set(i, now);
          }
        });
        const left = [...this.madeAt.values()].map((time) => time + this.pause - now).filter((ms) => ms > 0);
        clearTimeout(this.timer);
        if (left.length) {
          this.timer = setTimeout(
            () => {
              if (screen === 'games' && current === 'tango') {
                drawPuzzle();
              }
            },
            Math.min(...left),
          );
        }
        return new Set([...mistakes].filter((i) => now - this.madeAt.get(i) >= this.pause));
      },
      tap(state, i) {
        if (TANGO.squares[i] === '.') {
          this.madeAt.delete(i);
          state[i] = state[i] === -1 ? 1 : state[i] - 1;
        }
      },
    },

    zip: {
      name: 'Zip',
      size: 8,
      rule: 'Draw one line that starts at 1, passes the numbers in order, visits every square, and ends at the last number. Thick bars are walls.',
      how: 'Drag from 1, or use the arrow keys. Drag back or select a square on the line to erase to that point.',
      pic: '<path d="M7 29V7h11v22h11V7" fill="none" stroke="#9b1c22" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>',
      numbers: Object.fromEntries(readPairs(ZIP.numbers)),
      walls: new Set(ZIP.walls.split(' ')),
      start: () => [readPairs(ZIP.numbers).find(([, number]) => number === 1)[0]],
      draw(el, state) {
        const n = this.size;
        const { over } = drawGrid(el, n, 'drag', (button, i) => {
          const right = this.walls.has(`${i}-${i + 1}`);
          const below = this.walls.has(`${i}-${i + n}`);
          const number = this.numbers[i];
          setSquare(
            button,
            `${right ? 'er' : ''}${below ? ' eb' : ''}`,
            `${placeLabel(i, n)}${number ? `, number ${number}` : ''}${state.includes(i) ? ', on the line' : ''}${state.at(-1) === i ? ', end of the line' : ''}${right ? ', wall on the right' : ''}${below ? ', wall below' : ''}`,
            number ? `<em>${number}</em>` : '',
          );
        });
        const points = state.map((i) => `${(i % n) + 0.5} ${rowOf(i, n) + 0.5}`);
        over.innerHTML = `<svg viewBox="0 0 ${n} ${n}" aria-hidden="true"><path d="M${points.join('L')}"/></svg>`;
        return (
          state.length === n * n && this.numbers[state.at(-1)] === Math.max(...Object.values(this.numbers))
        );
      },
      tap(state, i) {
        const at = state.indexOf(i);
        if (at >= 0) {
          state.length = at + 1;
          return;
        }
        const end = state.at(-1);
        const number = this.numbers[i];
        const last = Math.max(...state.map((square) => this.numbers[square] || 0));
        const wall = this.walls.has(`${Math.min(i, end)}-${Math.max(i, end)}`);
        if (touching(i, end, this.size) && !wall && (!number || number === last + 1)) {
          state.push(i);
        }
      },
      down(state, i) {
        this.tap(state, i);
      },
      // A quick drag can skip squares, so this walks to the new one in a straight line.
      over(state, i) {
        if (state.includes(i)) {
          this.tap(state, i);
          return;
        }
        const n = this.size;
        let end = state.at(-1);
        const sameRow = rowOf(end, n) === rowOf(i, n);
        if (!sameRow && end % n !== i % n) {
          return;
        }
        const step = Math.sign(i - end) * (sameRow ? 1 : n);
        while (end !== i && !state.includes(end + step)) {
          this.tap(state, end + step);
          if (state.at(-1) === end) {
            return;
          }
          end = state.at(-1);
        }
      },
    },

    sudoku: {
      name: 'Mini Sudoku',
      size: 6,
      rule: 'Fill the grid so every row, column, and outlined box has the numbers 1 to 6 once.',
      how: 'Select a square, then a number. You can also type it. Notes keeps small numbers in a square, and they come back if you erase the number over them.',
      pic: '<path d="M3 3h30v30H3zM18 3v30M3 13h30M3 23h30" fill="none" stroke="#15296b" stroke-width="3"/>',
      selected: -1,
      notesOn: false,
      start: () => ({ numbers: [...SUDOKU].map(Number), notes: {} }),
      draw(el, { numbers, notes }) {
        const n = this.size;
        const boxOf = (i) => Math.floor(i / 12) * 2 + Math.floor((i % n) / 3);
        const clash = (i, j) =>
          i !== j &&
          numbers[i] === numbers[j] &&
          (i % n === j % n || rowOf(i, n) === rowOf(j, n) || boxOf(i) === boxOf(j));
        const { under } = drawGrid(el, n, '', (button, i) => {
          const given = SUDOKU[i] !== '0';
          const row = rowOf(i, n);
          const small = notes[i] || [];
          const at = this.selected;
          const near = at >= 0 && (i % n === at % n || row === rowOf(at, n) || boxOf(i) === boxOf(at));
          setSquare(
            button,
            `num${given ? ' fix' : ''}${at === i ? ' sel' : near ? ' near' : ''}${i % n === 2 ? ' er' : ''}${row === 1 || row === 3 ? ' eb' : ''}`,
            `${placeLabel(i, n)}, ${numbers[i] || (small.length ? `notes ${small.join(' ')}` : 'empty')}${given ? ', given' : ''}`,
            numbers[i] ? String(numbers[i]) : small.length ? `<small>${small.join(' ')}</small>` : '',
          );
        });
        under.innerHTML = `<div class="pad">${[1, 2, 3, 4, 5, 6].map((v) => `<button id="number-${v}" data-n="${v}">${v}</button>`).join('')}<button id="number-0" data-n="0">Erase</button><button id="notes" data-notes aria-pressed="${this.notesOn}">Notes</button></div>`;
        return !numbers.includes(0) && !numbers.some((_, i) => numbers.some((_, j) => clash(i, j)));
      },
      tap(state, i) {
        this.selected = i;
      },
      hint(state) {
        const { numbers } = state;
        const wrong = numbers.flatMap((v, i) => (v && v !== +SUDOKU_ANSWER[i] ? [i] : []));
        if (wrong.length) {
          return {
            squares: wrong,
            message: wrong.length > 1 ? 'These numbers are wrong.' : 'This number is wrong.',
          };
        }
        // The empty square with the fewest numbers that could go in it.
        const n = this.size;
        const boxOf = (i) => Math.floor(i / 12) * 2 + Math.floor((i % n) / 3);
        const choices = (i) => {
          const seen = numbers.filter(
            (_, j) => i % n === j % n || rowOf(i, n) === rowOf(j, n) || boxOf(i) === boxOf(j),
          );
          return 7 - new Set([0, ...seen]).size;
        };
        const [next] = numbers.flatMap((v, i) => (v ? [] : [i])).sort((a, b) => choices(a) - choices(b));
        this.selected = next;
        return { squares: [next], message: `A ${SUDOKU_ANSWER[next]} goes here.` };
      },
      put(state, number) {
        const i = this.selected;
        if (i < 0 || SUDOKU[i] !== '0') {
          return;
        }
        if (this.notesOn && number) {
          const small = state.notes[i] || [];
          state.notes[i] = small.includes(number)
            ? small.filter((v) => v !== number)
            : [...small, number].sort();
          state.numbers[i] = 0;
        } else if (!number && !state.numbers[i]) {
          delete state.notes[i];
        } else {
          state.numbers[i] = number;
        }
      },
    },

    patches: {
      name: 'Patches',
      size: 9,
      rule: 'Divide the whole grid into squares and rectangles. Each one holds exactly one clue.',
      how: 'A number is how many squares the patch covers. The shape behind it says whether the patch is square, wide, or tall; a cross can be any of them. Drag from corner to corner to draw a patch. Select a patch to remove it.',
      pic: '<path d="M3 3h18v12H3z" fill="#d9ad3d"/><path d="M21 3h12v30H21z" fill="#8496d2"/><path d="M3 15h18v18H3z" fill="#d4766f"/>',
      clues: PATCHES.split(' ').map((clue) => {
        const [square, size, shape, color] = clue.split(':');
        return { square: +square, size: +size, shape, color };
      }),
      corner: -1,
      end: -1,
      start: () => [],
      between(a, b) {
        const n = this.size;
        const top = Math.min(rowOf(a, n), rowOf(b, n));
        const left = Math.min(a % n, b % n);
        const height = Math.abs(rowOf(a, n) - rowOf(b, n)) + 1;
        const width = Math.abs((a % n) - (b % n)) + 1;
        return { top, left, height, width };
      },
      covers(patch, i) {
        const row = rowOf(i, this.size) - patch.top;
        const column = (i % this.size) - patch.left;
        return row >= 0 && row < patch.height && column >= 0 && column < patch.width;
      },
      // The number of the clue if the patch fits it, or -1.
      fits(patch) {
        const inside = this.clues.filter((clue) => this.covers(patch, clue.square));
        const [clue] = inside;
        const shape = patch.width === patch.height ? 'S' : patch.width > patch.height ? 'W' : 'T';
        const fine =
          inside.length === 1 &&
          (!clue.size || clue.size === patch.width * patch.height) &&
          (clue.shape === 'A' || clue.shape === shape);
        return fine ? this.clues.indexOf(clue) : -1;
      },
      draw(el, state) {
        const n = this.size;
        const shapes = { S: 'square', W: 'wide', T: 'tall', A: 'any shape' };
        const { over } = drawGrid(el, n, 'drag quilt', (button, i) => {
          const clue = this.clues.find((clue) => clue.square === i);
          const patch = state.find((patch) => this.covers(patch, i));
          setSquare(
            button,
            clue ? `clued c${clue.color}` : '',
            `${placeLabel(i, n)}${clue ? `, clue: ${clue.size || 'no number'}, ${shapes[clue.shape]}` : ''}${patch ? `, in a patch ${patch.width} wide and ${patch.height} tall${this.fits(patch) < 0 ? ' that does not fit' : ''}` : ''}${this.corner === i ? ', first corner' : ''}`,
            clue ? `<em class="${clue.shape}">${clue.size || ''}</em>` : '',
          );
        });
        const place = ({ top, left, height, width }) =>
          `top:${(top / n) * 100}%;left:${(left / n) * 100}%;height:${(height / n) * 100}%;width:${(width / n) * 100}%`;
        // A patch takes the color of the clue inside it, while it is being drawn too.
        const colorOf = (patch) => {
          const inside = this.clues.filter((clue) => this.covers(patch, clue.square));
          return inside.length === 1 ? `c${inside[0].color}` : 'plain';
        };
        const drawn = state.map(
          (patch) =>
            `<div class="patch ${colorOf(patch)}${this.fits(patch) < 0 ? ' wrong' : ''}" style="${place(patch)}"></div>`,
        );
        if (this.corner >= 0) {
          const patch = this.between(this.corner, this.end);
          drawn.push(
            `<div class="patch new ${colorOf(patch)}" style="${place(patch)}"><span class="count">${patch.width * patch.height}</span></div>`,
          );
        }
        over.innerHTML = drawn.join('');
        const covered = state.reduce((sum, patch) => sum + patch.width * patch.height, 0);
        return covered === n * n && state.every((patch) => this.fits(patch) >= 0);
      },
      add(state) {
        const patch = this.between(this.corner, this.end);
        const overlaps = (other) =>
          patch.top < other.top + other.height &&
          other.top < patch.top + patch.height &&
          patch.left < other.left + other.width &&
          other.left < patch.left + patch.width;
        state.splice(0, state.length, ...state.filter((other) => !overlaps(other)), patch);
        this.corner = -1;
      },
      // From the keyboard, Enter marks one corner and then the other.
      tap(state, i) {
        const old = state.findIndex((patch) => this.covers(patch, i));
        if (this.corner >= 0) {
          this.end = i;
          this.add(state);
        } else if (old >= 0) {
          state.splice(old, 1);
        } else {
          this.corner = this.end = i;
        }
      },
      down(state, i) {
        this.pressed = i;
      },
      over(state, i) {
        if (i !== this.pressed && this.corner !== this.pressed) {
          this.corner = this.pressed;
          this.dragged = true;
        }
        if (this.dragged) {
          this.end = i;
        }
      },
      up(state) {
        if (this.dragged) {
          this.add(state);
        } else {
          const old = state.findIndex((patch) => this.covers(patch, this.pressed));
          if (old >= 0) {
            state.splice(old, 1);
          }
          this.corner = -1;
        }
        this.dragged = false;
      },
    },

    wend: {
      name: 'Wend',
      size: 5,
      rule: 'Find the hidden words. Each is a path of letters that touch side to side, never at a corner. Every letter is used exactly once.',
      how: 'Drag along a word, or select its letters in order. Select a found word to remove it.',
      pic: '<path d="M5 8h14v10h12v11H12" fill="none" stroke="#15296b" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>',
      path: [],
      start: () => [],
      draw(el, state) {
        const n = this.size;
        const { over, under } = drawGrid(el, n, 'drag wend', (button, i) => {
          const letter = WEND.letters[i];
          const found = state.findIndex((path) => path.includes(i));
          const color =
            letter === '#' ? 'wall' : found >= 0 ? `f${found}` : this.path.includes(i) ? 'sel' : '';
          const label =
            letter === '#'
              ? 'blocked'
              : `${letter}${found >= 0 ? ', in a found word' : ''}${this.path.includes(i) ? ', selected' : ''}`;
          setSquare(button, `num ${color}`, `${placeLabel(i, n)}, ${label}`, letter === '#' ? '' : letter);
        });
        const line = (path) =>
          `<path d="M${path.map((i) => `${(i % n) + 0.5} ${rowOf(i, n) + 0.5}`).join('L')}"/>`;
        over.innerHTML = `<svg viewBox="0 0 ${n} ${n}" aria-hidden="true">${[...state, this.path]
          .filter((path) => path.length > 1)
          .map(line)
          .join('')}</svg>`;
        const words = state.map((path) => this.read(path));
        const slots = WEND.words.map((word) => {
          const letters = [...word].map((letter) => `<i>${words.includes(word) ? letter : ''}</i>`);
          return `<li aria-label="${words.includes(word) ? word : `${word.length} letters`}">${letters.join('')}${words.includes(word) ? '<b>✓</b>' : ''}</li>`;
        });
        under.innerHTML = `<ul class="slots">${slots.join('')}</ul>`;
        return state.length === WEND.words.length;
      },
      read: (path) => path.map((i) => WEND.letters[i]).join(''),
      add(state, i) {
        const at = this.path.indexOf(i);
        const free = WEND.letters[i] !== '#' && !state.some((path) => path.includes(i));
        if (at >= 0) {
          this.path.length = at + 1;
        } else if (free && this.path.length && touching(i, this.path.at(-1), this.size)) {
          this.path.push(i);
        }
      },
      check(state) {
        const word = this.read(this.path);
        if (WEND.words.includes(word) && !state.some((path) => this.read(path) === word)) {
          state.push(this.path);
          this.path = [];
        }
      },
      tap(state, i) {
        this.down(state, i);
        this.up(state);
      },
      down(state, i) {
        const found = state.findIndex((path) => path.includes(i));
        this.clearing = this.path.at(-1) === i;
        if (found >= 0) {
          state.splice(found, 1);
          this.path = [];
        } else if (this.path.includes(i) || (this.path.length && touching(i, this.path.at(-1), this.size))) {
          this.add(state, i);
        } else {
          this.path = WEND.letters[i] === '#' ? [] : [i];
        }
      },
      over(state, i) {
        this.clearing = false;
        this.add(state, i);
      },
      up(state) {
        if (this.clearing) {
          this.path = [];
        }
        this.check(state);
      },
    },

    sumbreak: {
      name: 'Sumbreak',
      size: 5,
      rule: 'Merge equal numbers until one is left. They must touch side to side. Nothing slides into an empty square.',
      how: 'Drag a number onto its match, or select one and then the other. The sum stays on the second square.',
      pic: '<path d="M18 3v30M3 18h30" stroke="#c8960c" stroke-width="8"/>',
      selected: -1,
      message: '',
      start: () => [...SUMBREAK],
      draw(el, numbers) {
        const n = this.size;
        const left = numbers.filter(Boolean).length;
        const stuck = this.isStuck(numbers);
        const { under } = drawGrid(el, n, 'drag sum', (button, i) =>
          setSquare(
            button,
            `${numbers[i] ? `v${Math.log2(numbers[i])}` : 'gone'}${this.selected === i ? ' sel' : ''}`,
            `${placeLabel(i, n)}, ${numbers[i] || 'empty'}${this.selected === i ? ', selected' : ''}`,
            numbers[i] ? `<span>${numbers[i]}</span>` : `<u>${stuck ? '×' : ''}</u>`,
          ),
        );
        under.innerHTML = `<p class="note" aria-live="polite">${stuck ? 'No more merges are possible.' : this.message}</p>`;
        return left === 1;
      },
      isStuck(numbers) {
        return numbers.filter(Boolean).length > 1 && !this.merges(numbers).length;
      },
      // Every pair of squares that could merge now, as [from, to].
      merges(numbers) {
        return numbers.flatMap((v, i) =>
          numbers.flatMap((u, j) => (v && u === v && touching(i, j, this.size) ? [[i, j]] : [])),
        );
      },
      after(numbers, from, to) {
        return numbers.map((v, i) => (i === from ? 0 : i === to ? v * 2 : v));
      },
      // There is one solution, so a board can be solved if every merge so far is part of it.
      canBeSolved(numbers) {
        let board = [...SUMBREAK];
        for (const [from, to] of readPairs(SUMBREAK_ANSWER)) {
          if (!numbers[from]) {
            board = this.after(board, from, to);
          }
        }
        return board.join() === numbers.join();
      },
      merge(numbers, from, to) {
        this.message = '';
        if (from === to || !numbers[from] || !numbers[to] || !touching(from, to, this.size)) {
          return false;
        }
        if (numbers[from] !== numbers[to]) {
          this.message = 'The numbers must match.';
          return false;
        }
        numbers.splice(0, numbers.length, ...this.after(numbers, from, to));
        this.selected = -1;
        return true;
      },
      tap(state, i) {
        this.down(state, i);
        this.pressed = -1;
      },
      down(state, i) {
        this.pressed = this.last = -1;
        if (this.selected >= 0 && this.merge(state, this.selected, i)) {
          return;
        }
        const again = this.selected === i;
        this.selected = state[i] && !again ? i : -1;
        this.pressed = again ? -1 : this.selected;
      },
      over(state, i) {
        this.last = i;
      },
      up(state) {
        if (this.pressed >= 0 && this.last >= 0) {
          this.merge(state, this.pressed, this.last);
        }
      },
    },
  };
  const PUZZLE_IDS = Object.keys(PUZZLES);
  const allSolved = () => PUZZLE_IDS.every((id) => progress.done[id]);

  // ---------- The ending ----------
  const ARTICLE = 'https://en.wikipedia.org/wiki/Theories_of_humor';
  // “Never Gonna Give You Up” on Rick Astley’s YouTube channel
  const VIDEO = 'dQw4w9WgXcQ';

  // ---------- Views ----------
  const focusHeading = () =>
    box.querySelector('h1')?.focus({
      preventScroll: true,
    });

  const showGate = () => {
    screen = 'gate';
    box.className = 'gate';
    box.innerHTML = `<div class="w"><svg viewBox="0 0 300 300"><defs><pattern id="pg" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><circle cx="4.5" cy="4.5" r="3.1" fill="var(--yellow)"/></pattern></defs><path d="M40 270c6-44 40-62 110-62s104 18 110 62Z" fill="url(#pg)"/><ellipse cx="150" cy="130" rx="68" ry="86" fill="var(--yellow)"/><g class="hand" role="button" tabindex="0" aria-label="Hand" transform="translate(150 140) scale(0.8925) translate(-150 -140)"><g fill="var(--red)" stroke="var(--blue)" stroke-width="6"><rect x="94" y="62" width="27" height="100" rx="13.5"/><rect x="122" y="46" width="27" height="112" rx="13.5"/><rect x="150" y="50" width="27" height="110" rx="13.5"/><rect x="178" y="70" width="25" height="92" rx="12.5"/><rect x="196" y="128" width="27" height="76" rx="13.5" transform="rotate(38 209 166)"/><path d="M94 140h109v52q0 40-32 46v48h-46v-48q-31-8-31-46Z"/></g><path d="M97 134h103v26H97z" fill="var(--red)"/><path d="M186 196l37-47.4" stroke="var(--red)" stroke-width="21" stroke-linecap="round"/></g><path d="M14 60V14h46M240 14h46v46M286 240v46h-46M60 286H14v-46" fill="none" stroke="#fff" stroke-width="9"/></svg><div><h1 tabindex="-1">Face verification required</h1><p>Text me a selfie with your hand over your face.</p></div></div>`;
    const hand = box.querySelector('.hand');
    hand.onclick = openPuzzles;
    // No value is given back, because false would also stop Tab from leaving the hand
    hand.onkeydown = (event) => {
      if (event.key === 'Enter') openPuzzles();
    };
  };

  // Selecting the hand opens the puzzles, or the ending once all are solved.
  const openPuzzles = () => {
    if (allSolved()) {
      showArticle();
    } else {
      showPuzzles();
      scrollTo(0, 0);
      focusHeading();
    }
  };

  const showPuzzles = () => {
    screen = 'games';
    box.className = 'games';
    if (!current || progress.done[current]) {
      current = PUZZLE_IDS.find((id) => !progress.done[id]) || PUZZLE_IDS[0];
    }
    const tiles = PUZZLE_IDS.map(
      (id) =>
        `<button data-open="${id}"><svg viewBox="0 0 36 36" aria-hidden="true">${PUZZLES[id].pic}</svg><span>${PUZZLES[id].name}</span><small></small></button>`,
    );
    box.innerHTML = `<div class="w page"><h1 tabindex="-1">PPP (Password Protected Puzzles)</h1><div class="tiles">${tiles.join('')}</div><div class="play"><div><div id="board"></div><p class="tip" aria-live="polite"></p><div class="go" id="buttons"></div></div><div class="rules"><h2></h2><p class="rule"></p><p class="how"></p><div class="settings"></div></div></div></div>`;
    openPuzzle();
  };

  const openPuzzle = () => {
    const puzzle = PUZZLES[current];
    hint = null;
    box.querySelector('#board').innerHTML = '';
    box.querySelector('.rules h2').textContent = puzzle.name;
    box.querySelector('.rule').textContent = puzzle.rule;
    box.querySelector('.how').textContent = puzzle.how;
    box.querySelector('.settings').innerHTML = (puzzle.options || [])
      .map(
        ({ id, label }) =>
          `<label><input type="checkbox" id="setting-${id}" data-setting="${id}" ${isOn(id) ? 'checked' : ''}> ${label}</label>`,
      )
      .join('');
    drawPuzzle();
  };

  let hint = null; // What Hint last said, until the next move.

  const drawPuzzle = () => {
    const board = box.querySelector('#board');
    const focused = box.contains(document.activeElement) && document.activeElement.id;
    const state = (progress.boards[current] ||= PUZZLES[current].start());
    if (PUZZLES[current].draw(board, state, progress.done[current]) && !progress.done[current]) {
      solved();
      PUZZLES[current].draw(board, state, true);
    }
    drawStatus();
    if (focused && document.activeElement.id !== focused) {
      document.getElementById(focused)?.focus({ preventScroll: true });
    }
    save();
  };

  const drawStatus = () => {
    const done = progress.done[current];
    box.querySelector('#board').classList.toggle('won', !!done);
    box.querySelectorAll('[data-open]').forEach((tile) => {
      const id = tile.dataset.open;
      tile.classList.toggle('ok', !!progress.done[id]);
      tile.setAttribute('aria-pressed', id === current);
      tile.querySelector('small').textContent = progress.done[id] ? 'Solved' : '';
    });
    const tip = box.querySelector('.tip');
    tip.textContent = done ? 'Solved.' : hint?.message || '';
    tip.classList.toggle('done', !!done);
    box.querySelectorAll('.gr > button').forEach((square, i) => {
      square.classList.toggle('hinted', !done && !!hint?.squares?.includes(i));
    });
    const puzzle = PUZZLES[current];
    const buttons = [];
    if (done && !allSolved()) {
      buttons.push('<button id="next" class="btn" data-next>Next puzzle</button>');
    }
    const state = progress.boards[current];
    if (!done && puzzle.isStuck?.(state)) {
      buttons.push('<button id="last-good" class="btn" data-last-good>Last good move</button>');
    } else if (!done && !puzzle.isLost) {
      if (puzzle.hint) {
        buttons.push('<button id="hint" class="btn" data-hint>Hint</button>');
      }
      if (!puzzle.noUndo) {
        const nothing = !progress.past[current]?.length && !puzzle.path?.length;
        buttons.push(`<button id="undo" class="btn" data-undo ${nothing ? 'disabled' : ''}>Undo</button>`);
      }
    }
    if (!done && !puzzle.isLost) {
      buttons.push('<button id="clear" class="btn" data-clear>Clear</button>');
    } else if (!done && puzzle.isLost(state)) {
      buttons.push('<button id="clear" class="btn" data-clear>Try again</button>');
    }
    box.querySelector('#buttons').innerHTML = buttons.join('');
  };

  const solved = () => {
    progress.done[current] = 1;
    save();
    if (allSolved()) {
      setTimeout(() => {
        if (isOnPage('ppp') && screen === 'games') {
          showArticle();
        }
      }, 700);
    }
  };

  const showArticle = () => {
    screen = 'end';
    box.className = 'end wikipedia';
    const video = `https://www.youtube-nocookie.com/embed/${VIDEO}?autoplay=1&playsinline=1&loop=1&playlist=${VIDEO}`;
    box.innerHTML = `<iframe class="article" src="${ARTICLE}" title="Theories of humor, on Wikipedia"></iframe><div class="song"><iframe src="${video}" title="Never Gonna Give You Up" allow="autoplay; encrypted-media; fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe><button class="btn" data-again>Play again</button></div>`;
    box.querySelector('.article').focus();
  };

  // Calls one of the open puzzle's own functions (tap, put, move and so on), then redraws it.
  const play = (action, ...details) => {
    const puzzle = PUZZLES[current];
    if (progress.done[current] || !puzzle[action]) {
      return;
    }
    hint = null;
    const before = JSON.stringify(progress.boards[current]);
    puzzle[action](progress.boards[current], ...details);
    if (dragSquare < 0) {
      remember(before);
    }
    drawPuzzle();
  };

  // Keeps the state from before a change. A whole drag counts as one change.
  const remember = (before) => {
    if (!PUZZLES[current].noUndo && before !== JSON.stringify(progress.boards[current])) {
      (progress.past[current] ||= []).push(before);
    }
  };

  const askForHint = () => {
    hint = PUZZLES[current].hint(progress.boards[current]);
    drawPuzzle();
  };

  const undo = () => {
    hint = null;
    const past = progress.past[current] || [];
    if (current === 'wend' && PUZZLES.wend.path.length) {
      PUZZLES.wend.path.pop();
    } else if (past.length) {
      progress.boards[current] = JSON.parse(past.pop());
      PUZZLES.sumbreak.selected = PUZZLES.patches.corner = -1;
      PUZZLES.sumbreak.message = '';
    }
    drawPuzzle();
  };

  const forgetSelections = () => {
    Object.assign(PUZZLES.sudoku, { selected: -1, notesOn: false });
    Object.assign(PUZZLES.patches, { corner: -1, dragged: false });
    PUZZLES.wend.path = [];
    PUZZLES.crossclimb.selected = -1;
    Object.assign(PUZZLES.sumbreak, { selected: -1, message: '' });
  };

  // ---------- Input ----------
  let dragSquare = -1; // The square under a drag, or -1.
  let dragStart = ''; // The board before the drag.
  let heldWord = -1; // The Crossclimb row being dragged, or -1.
  box.addEventListener('pointerdown', (event) => {
    if (screen !== 'games') {
      return;
    }
    const handle = event.target.closest('.handle');
    if (handle && !event.button) {
      event.preventDefault();
      heldWord = +handle.dataset.handle;
      PUZZLES.crossclimb.select(box, progress.boards.crossclimb, heldWord);
      handle.closest('li').classList.add('held');
    }
    const square = event.target.closest('.drag > button');
    if (square && !event.button && !progress.done[current]) {
      event.preventDefault();
      square.focus({ preventScroll: true });
      dragSquare = +square.dataset.i;
      dragStart = JSON.stringify(progress.boards[current]);
      play('down', dragSquare);
    }
  });
  addEventListener('pointermove', (event) => {
    if (heldWord >= 0 && screen === 'games') {
      const state = progress.boards.crossclimb;
      const under = [...box.querySelectorAll('[data-rung]')].find((row) => {
        const { top, bottom } = row.getBoundingClientRect();
        return event.clientY >= top && event.clientY <= bottom;
      });
      if (under && +under.dataset.rung !== heldWord) {
        PUZZLES.crossclimb.move(state, heldWord, state.order.indexOf(+under.dataset.rung));
        PUZZLES.crossclimb.arrange(box, state);
      }
      return;
    }
    if (dragSquare < 0 || screen !== 'games') {
      return;
    }
    const square = document.elementFromPoint(event.clientX, event.clientY)?.closest?.('.drag > button');
    if (square && +square.dataset.i !== dragSquare) {
      dragSquare = +square.dataset.i;
      play('over', dragSquare);
    }
  });
  for (const type of ['pointerup', 'pointercancel']) {
    addEventListener(type, () => {
      if (heldWord >= 0 && screen === 'games') {
        heldWord = -1;
        drawPuzzle();
      }
      if (dragSquare >= 0 && screen === 'games') {
        play('up');
        remember(dragStart);
        drawPuzzle();
      }
      heldWord = dragSquare = -1;
    });
  }

  box.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) {
      return;
    }
    const data = button.dataset;
    if ('open' in data) {
      current = data.open;
      forgetSelections();
      openPuzzle();
    } else if ('next' in data) {
      current = PUZZLE_IDS.find((id) => !progress.done[id]) || current;
      openPuzzle();
    } else if ('clear' in data) {
      delete progress.boards[current];
      delete progress.past[current];
      forgetSelections();
      openPuzzle();
    } else if ('hint' in data) {
      askForHint();
    } else if ('undo' in data) {
      undo();
    } else if ('lastGood' in data) {
      while (!PUZZLES.sumbreak.canBeSolved(progress.boards.sumbreak)) {
        progress.boards.sumbreak = JSON.parse(progress.past.sumbreak.pop());
      }
      forgetSelections();
      hint = null;
      drawPuzzle();
    } else if ('notes' in data) {
      PUZZLES.sudoku.notesOn = !PUZZLES.sudoku.notesOn;
      drawPuzzle();
    } else if ('again' in data) {
      // After the shortcut, unsolved puzzles stay where they were.
      if (allSolved()) {
        progress = newGame();
        current = '';
      }
      forgetSelections();
      save();
      showPuzzles();
      scrollTo(0, 0);
      focusHeading();
    } else if ('n' in data) {
      play('put', +data.n);
    } else if ('i' in data && !(event.detail && button.closest('.drag'))) {
      // Pointers on a draggable board are handled above. This is a click, or Enter or Space on a square.
      play('tap', +data.i);
    }
  });

  box.addEventListener('input', (event) => {
    if (current === 'crossclimb' && screen === 'games' && !event.target.dataset.setting) {
      PUZZLES.crossclimb.type(progress.boards.crossclimb, event.target);
      save();
    }
  });
  box.addEventListener('change', (event) => {
    const { setting } = event.target.dataset;
    if (setting) {
      progress.settings[`${current}-${setting}`] = event.target.checked;
      drawPuzzle();
    }
  });
  box.addEventListener('focusin', (event) => {
    const word = event.target.dataset.word || event.target.dataset.handle;
    if (word && current === 'crossclimb') {
      PUZZLES.crossclimb.select(box, progress.boards.crossclimb, +word);
    }
  });
  box.addEventListener('submit', (event) => {
    event.preventDefault();
    const guess = event.target.querySelector('input').value.trim();
    if (PUZZLES.pinpoint.guess(progress.boards.pinpoint, guess)) {
      solved();
    }
    drawPuzzle();
    box.querySelector('#ppp-guess')?.focus();
  });

  // The classic shortcut: the last ten keys pressed on this page.
  const SHORTCUT = 'ArrowUp ArrowUp ArrowDown ArrowDown ArrowLeft ArrowRight ArrowLeft ArrowRight b a';
  let lastKeys = [];
  const isShortcut = (key) => {
    lastKeys = [...lastKeys, key.length === 1 ? key.toLowerCase() : key].slice(-10);
    return lastKeys.join(' ') === SHORTCUT;
  };

  addEventListener('keydown', (event) => {
    if (!isOnPage('ppp')) {
      return;
    }
    const { key } = event;
    if (isShortcut(key) && screen !== 'end') {
      event.preventDefault();
      showArticle();
      return;
    }
    if (screen !== 'games') {
      return;
    }
    if (current === 'crossclimb' && (key === 'ArrowUp' || key === 'ArrowDown')) {
      const { order } = progress.boards.crossclimb;
      const by = key === 'ArrowUp' ? -1 : 1;
      const { handle, word, end } = event.target.dataset;
      if (handle && !progress.done.crossclimb) {
        event.preventDefault();
        play('move', +handle, order.indexOf(+handle) + by);
      } else if (word || end) {
        // In a word, the arrows go to the row above or below.
        event.preventDefault();
        const rows = ['end-0', ...order.map((w) => `word-${w}`), 'end-1'];
        document.getElementById(rows[rows.indexOf(event.target.id) + by])?.focus();
      }
      return;
    }
    const n = PUZZLES[current].size;
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -n, ArrowDown: n }[key];
    // In Zip the arrows draw the line, from wherever it ends.
    const from = current === 'zip' ? progress.boards.zip.at(-1) : event.target.dataset?.i;
    if (step && from !== undefined) {
      event.preventDefault();
      const to = +from + step;
      if (to >= 0 && to < n * n && (Math.abs(step) > 1 || rowOf(to, n) === rowOf(+from, n))) {
        if (current === 'sudoku' || current === 'zip') {
          play('tap', to);
        }
        const at = current === 'zip' ? progress.boards.zip.at(-1) : to;
        document.getElementById(`sq-${at}`)?.focus();
      }
    } else if (current === 'sudoku' && (/^[1-6]$/.test(key) || key === 'Backspace' || key === 'Delete')) {
      play('put', +key || 0);
    }
  });

  const onOpen = () => {
    if (isOnPage('ppp')) {
      lastKeys = [];
      forgetSelections();
      showGate();
      focusHeading();
    } else if (screen) {
      screen = '';
      box.innerHTML = '';
    }
  };
  addEventListener('pagechange', onOpen);
  onOpen();
}
