(() => {
  const terminal = document.querySelector('[data-career-console]');
  if (!terminal) return;
  const stream = terminal.querySelector('[data-console-stream]');
  const handle = terminal.querySelector('[data-console-drag]');
  const toggle = terminal.querySelector('[data-console-toggle]');
  const backdrop = document.querySelector('[data-career-ambient]');
  const wall = terminal.closest('[data-wall]');
  const card = terminal.closest('[data-wall-card]');
  const article = card.querySelector('.wall-open');
  const articlePath = article.getAttribute('href');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const jumps = [...terminal.querySelectorAll('[data-console-jump]')];
  const groups = [...terminal.querySelectorAll('[data-console-group]')];
  let dragging = null;
  let visible = !('IntersectionObserver' in window);
  let paused = false;
  let idleUntil = 0;
  let frame = 0;
  let last = 0;
  let position = 0;
  let ambientDrag;

  function motionEnabled() {
    return !paused && !reduced.matches && !document.hidden;
  }

  const terminals = [...(backdrop?.querySelectorAll('[data-ambient-terminal]') ?? [])]
    .map(window => window.dataset.ambientTerminal === 'journal' ? createJournal(window) : createTerminal(window))
    .filter(Boolean);

  function createJournal(window) {
    const queue = [...window.querySelectorAll('[data-journal-paragraph]')].map(node => ({
      node,
      letters: Array.from(node.textContent),
    }));
    if (!queue.length) return null;
    for (let index = queue.length - 1; index > 0; index--) {
      const swap = Math.floor(Math.random() * (index + 1));
      [queue[index], queue[swap]] = [queue[swap], queue[index]];
    }

    const glyphs = '#%&@+*?~^=:;0123456789';
    const output = document.createElement('span');
    const revealed = document.createTextNode('');
    const noise = document.createElement('span');
    const cells = Array.from({ length: 3 }, () => {
      const cell = document.createElement('span');
      noise.append(cell);
      return cell;
    });
    output.className = 'career-journal-output';
    noise.className = 'career-journal-noise';
    output.append(revealed, noise);

    const chinese = document.documentElement.lang.startsWith('zh');
    const seen = new Set();
    let index = -1;
    let length = 0;
    let frame = 0;
    let timer = 0;
    let scrubbing = false;

    function finishTyping() {
      output.remove();
      queue[index]?.node.removeAttribute('data-journal-typing');
    }

    function select(next, animate) {
      finishTyping();
      index = next;
      seen.add(index);
      const { node, letters } = queue[index];
      for (const item of queue) item.node.hidden = item !== queue[index];
      if (!animate) return;
      length = 0;
      frame = 0;
      revealed.data = '';
      node.setAttribute('data-journal-typing', '');
      node.append(output);
      scramble(letters);
    }

    function scramble(letters) {
      cells.forEach((cell, offset) => {
        const letter = letters[length + offset];
        cell.toggleAttribute('data-wide', Boolean(letter && letter.codePointAt(0) >= 0x2e80));
        cell.textContent = letter && !/\s/.test(letter)
          ? glyphs[Math.floor(Math.random() * glyphs.length)]
          : letter ?? '';
      });
    }

    function type() {
      if (!motionEnabled() || scrubbing) return;
      const { letters } = queue[index];
      frame++;
      if (frame % 2 === 0) {
        const count = chinese ? 1 : 3;
        revealed.data += letters.slice(length, length + count).join('');
        length += count;
      }
      if (length >= letters.length) {
        finishTyping();
      } else {
        scramble(letters);
      }
      scheduleTyping();
    }

    function scheduleTyping() {
      clearTimeout(timer);
      if (reduced.matches) finishTyping();
      if (scrubbing || !motionEnabled()) return;
      if (output.isConnected) {
        timer = setTimeout(type, chinese ? 19 : 22);
      } else if (seen.size < queue.length) {
        const hold = Math.max(5400, queue[index].letters.length * (chinese ? 90 : 35));
        timer = setTimeout(() => {
          if (!motionEnabled() || scrubbing) return;
          select(queue.findIndex((_, number) => !seen.has(number)), true);
          scheduleTyping();
        }, hold);
      }
    }

    select(0, !reduced.matches);
    return {
      window,
      scheduleTyping,
      startScrub() {
        scrubbing = true;
        clearTimeout(timer);
        finishTyping();
        return index;
      },
      scrub(next) {
        const target = Math.max(0, Math.min(queue.length - 1, next));
        if (target !== index) select(target, false);
      },
      finishScrub() {
        scrubbing = false;
        scheduleTyping();
      },
    };
  }

  function createTerminal(window) {
    const viewport = window.querySelector('.career-terminal-viewport');
    const list = window.querySelector('.career-terminal-lines');
    const records = [...(list?.children ?? [])].map(row => {
      const template = row.cloneNode(true);
      const text = template.querySelector('.career-terminal-text')?.textContent;
      return { template, characters: Array.from(text ?? '') };
    }).filter(record => record.characters.length);
    if (!viewport || !records.length) return null;

    const windowSize = Math.min(7, records.length);
    let lineIndex = windowSize - 1;
    let activeRow;
    let output;
    let characters;
    let length = 0;
    let timer = 0;
    let scrubbing = false;

    function recordAt(index) {
      return records[((index % records.length) + records.length) % records.length];
    }

    function scrollToOutput(behavior) {
      viewport.scrollTo({ top: viewport.scrollHeight - viewport.clientHeight, behavior });
    }

    function showLines(index) {
      lineIndex = index;
      const rows = Array.from({ length: windowSize }, (_, step) =>
        recordAt(index - windowSize + 1 + step).template.cloneNode(true));
      list.replaceChildren(...rows);
      activeRow = rows.at(-1);
      output = null;
      scrollToOutput('instant');
    }

    function scheduleTyping(delay = 800) {
      clearTimeout(timer);
      if (motionEnabled() && !scrubbing) timer = setTimeout(type, delay);
      else if (reduced.matches && output) showLines(lineIndex);
    }

    function type() {
      if (!motionEnabled() || scrubbing) return;
      if (!output) {
        activeRow?.removeAttribute('data-terminal-output');
        const record = recordAt(++lineIndex);
        activeRow = record.template.cloneNode(true);
        output = activeRow.querySelector('.career-terminal-text');
        characters = record.characters;
        length = 0;
        activeRow.setAttribute('data-terminal-output', '');
        if (list.children.length >= windowSize * 2) {
          const before = viewport.scrollTop;
          const removed = list.firstElementChild.getBoundingClientRect().height;
          list.firstElementChild.remove();
          viewport.scrollTop = Math.max(0, before - removed);
        }
        list.append(activeRow);
        // Reserve the wrapped row's full height before clearing it for typing.
        activeRow.style.minBlockSize = `${activeRow.offsetHeight}px`;
        output.textContent = '';
        scrollToOutput('smooth');
      }
      output.textContent += characters[length++];
      if (length === characters.length) {
        activeRow.style.removeProperty('min-block-size');
        output = null;
        scheduleTyping();
      } else {
        scheduleTyping(34);
      }
    }

    showLines(lineIndex);
    return {
      window,
      scheduleTyping,
      startScrub() {
        scrubbing = true;
        clearTimeout(timer);
        return lineIndex;
      },
      scrub(index) {
        if (index !== lineIndex) showLines(index);
      },
      finishScrub() {
        scrubbing = false;
        scheduleTyping(1400);
      },
    };
  }

  function stopForInput() {
    idleUntil = performance.now() + 2600;
  }

  function schedule() {
    if (visible && !document.hidden && !frame && !paused && !reduced.matches) {
      frame = requestAnimationFrame(advance);
    }
  }

  function advance(now) {
    frame = 0;
    const delta = Math.min(now - last, 45);
    last = now;
    const max = stream.scrollHeight - stream.clientHeight;
    const reading = stream.matches(':focus-within') && document.activeElement !== handle;
    if (max > 0 && now > idleUntil && !dragging && !reading && !stream.matches(':hover')) {
      if (Math.abs(stream.scrollTop - position) > 1) position = stream.scrollTop;
      position = position >= max ? 0 : Math.min(max, position + delta * 0.014);
      stream.scrollTop = position;
    }
    schedule();
  }

  function syncButton() {
    toggle.hidden = reduced.matches;
    toggle.textContent = paused ? toggle.dataset.play : toggle.dataset.pause;
    backdrop?.toggleAttribute('data-paused', !motionEnabled());
    for (const player of terminals) player.scheduleTyping();
    if (!motionEnabled()) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
    schedule();
  }

  function startDrag(event) {
    if (event.button !== 0 || (event.pointerType !== 'mouse' && !handle.contains(event.target))) return;
    if (event.target.closest('button:not([data-console-drag])')) return;
    const origin = event.currentTarget;
    event.preventDefault();
    origin.setPointerCapture(event.pointerId);
    dragging = { id: event.pointerId, y: event.clientY, top: stream.scrollTop };
    terminal.setAttribute('data-dragging', '');
    stopForInput();
  }

  function drag(event) {
    if (event.pointerId !== dragging?.id) return;
    stream.scrollTop = dragging.top + dragging.y - event.clientY;
  }

  function finish(event) {
    if (event.pointerId !== dragging?.id) return;
    dragging = null;
    terminal.removeAttribute('data-dragging');
    stopForInput();
  }

  for (const grip of [handle, stream]) {
    grip.addEventListener('pointerdown', startDrag);
    grip.addEventListener('pointermove', drag);
    grip.addEventListener('pointerup', finish);
    grip.addEventListener('pointercancel', finish);
    grip.addEventListener('lostpointercapture', finish);
  }
  terminal.addEventListener('keydown', event => {
    if (event.target !== stream && event.target !== handle) return;
    const forward = ['j', 'ArrowDown', 'PageDown'].includes(event.key);
    const back = ['k', 'ArrowUp', 'PageUp'].includes(event.key);
    if (!forward && !back) return;
    event.preventDefault();
    stream.scrollTop += (forward ? 1 : -1) * (event.key.startsWith('Page') ? stream.clientHeight : 36);
    stopForInput();
  });
  stream.addEventListener('wheel', stopForInput, { passive: true });
  for (const jump of jumps) {
    jump.hidden = false;
    jump.addEventListener('click', () => {
      const group = groups.find(section => section.dataset.consoleGroup === jump.dataset.consoleJump);
      if (!group) return;
      stopForInput();
      stream.scrollTo({ top: group.offsetTop, behavior: reduced.matches ? 'instant' : 'smooth' });
    });
  }
  wall.addEventListener('pointerdown', event => {
    if (event.button !== 0 || event.pointerType !== 'mouse' || event.target.closest('.wall-card')) return;
    const player = terminals.find(({ window }) => {
      const { left, top, right, bottom } = window.getBoundingClientRect();
      return event.clientX >= left && event.clientX <= right && event.clientY >= top && event.clientY <= bottom;
    });
    if (!player) return;
    event.preventDefault();
    wall.setPointerCapture(event.pointerId);
    ambientDrag = { id: event.pointerId, y: event.clientY, line: player.startScrub(), player };
    wall.setAttribute('data-career-backdrop-dragging', '');
  });
  wall.addEventListener('pointermove', event => {
    if (event.pointerId !== ambientDrag?.id) return;
    const steps = Math.trunc((ambientDrag.y - event.clientY) / 27);
    ambientDrag.player.scrub(ambientDrag.line + steps);
  });
  function endBackdropDrag(event) {
    if (event.pointerId !== ambientDrag?.id) return;
    ambientDrag.player.finishScrub();
    ambientDrag = null;
    wall.removeAttribute('data-career-backdrop-dragging');
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    wall.addEventListener(type, endBackdropDrag);
  }
  toggle.addEventListener('click', () => {
    paused = !paused;
    syncButton();
  });
  document.addEventListener('visibilitychange', syncButton);
  function focusLogEntry() {
    const key = /^#career-([a-z0-9-]+)$/.exec(location.hash)?.[1];
    const row = key && document.getElementById('console-' + key);
    const isTimelineEntry = row && card.contains(document.getElementById('career-' + key));
    stream.querySelector('[data-console-selected]')?.removeAttribute('data-console-selected');
    article.setAttribute('href', isTimelineEntry ? articlePath + location.hash : articlePath);
    if (isTimelineEntry) {
      row.setAttribute('data-console-selected', '');
      const group = row.closest('[data-console-group]');
      stream.scrollTop = group.offsetTop + row.offsetTop - group.querySelector('h3').offsetHeight;
      stopForInput();
    }
  }
  addEventListener('hashchange', focusLogEntry);
  reduced.addEventListener('change', syncButton);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    }).observe(terminal);
  }
  handle.hidden = false;
  syncButton();
  focusLogEntry();
})();
