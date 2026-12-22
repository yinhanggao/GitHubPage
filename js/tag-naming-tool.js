(() => {
  const source = document.getElementById('source');
  const star = document.getElementById('star');
  const categoryButtons = [...document.querySelectorAll('#categories button[data-tag]')];
  const output = document.getElementById('output');
  const status = document.getElementById('status');
  let starred = false;
  let category = '🟦';

  function parseInput() {
    const text = source.value.trim();
    if (!text) return { handle: '', name: '' };
    const handleMatch = text.match(/@[A-Za-z0-9_]{1,30}/);
    const handle = handleMatch ? handleMatch[0] : '@~NaN';
    const name = text
      .replace(/@[A-Za-z0-9_]{1,30}/, '')
      .split(/\r?\n/)
      .map(line => line.trim())
      .filter(Boolean)
      .join(' ')
      .trim();
    return { handle, name };
  }

  function render() {
    const { handle, name } = parseInput();
    if (!handle && !name) {
      output.textContent = '';
      status.textContent = '';
      return;
    }
    const tags = `${starred ? '⭐' : ''}${category}`;
    const identity = name ? `${handle} / ${name}` : handle;
    output.textContent = `${tags}${identity}`;
    status.textContent = '';
  }

  async function pasteFromClipboard() {
    status.textContent = '';
    if (!navigator.clipboard || !navigator.clipboard.readText) {
      status.textContent = '瀏覽器不支援自動貼上，請使用 Ctrl／⌘ + V。';
      return;
    }
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        source.value = text;
        render();
        status.textContent = '已從剪貼簿貼上。';
      } else {
        status.textContent = '剪貼簿目前沒有文字。';
      }
    } catch {
      status.textContent = '無法讀取剪貼簿，請允許權限或使用 Ctrl／⌘ + V。';
    }
  }

  star.addEventListener('click', () => {
    starred = !starred;
    star.classList.toggle('active', starred);
    star.setAttribute('aria-pressed', String(starred));
    render();
  });

  categoryButtons.forEach(button => {
    button.addEventListener('click', () => {
      const selected = button.dataset.tag;
      category = category === selected ? '' : selected;
      categoryButtons.forEach(item => {
        const active = item.dataset.tag === category;
        item.classList.toggle('active', active);
        item.setAttribute('aria-pressed', String(active));
      });
      render();
    });
  });

  source.addEventListener('input', render);
  source.addEventListener('click', pasteFromClipboard);

  async function copyOutput() {
    const value = output.textContent.trim();
    if (!value) {
      status.textContent = '目前沒有可複製的內容。';
      return;
    }
    try {
      await navigator.clipboard.writeText(value);
      status.textContent = '已複製！輸入框已清空。';
      source.value = '';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(output);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = '請使用 Ctrl／⌘ + C 複製；複製後可自行清空輸入框。';
      return;
    }
    // 保留輸出結果，僅清空輸入內容，方便確認剛才複製的字串。
  }

  output.addEventListener('click', copyOutput);
  output.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      copyOutput();
    }
  });
  render();
})();
