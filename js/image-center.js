(() => {
  const input = document.getElementById('fileInput');
  const drop = document.getElementById('dropZone');
  const canvas = document.getElementById('canvas');
  const ctx = canvas.getContext('2d');
  const meta = document.getElementById('meta');
  const status = document.getElementById('status');

  let currentBlob = null;
  let objectUrl = null;
  let canvasClickTimer = null;

  function clearCanvas() {
    ctx.clearRect(0, 0, 500, 500);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 500, 500);
  }
  clearCanvas();

  function showMessage(message, isError = false) {
    status.textContent = message;
    status.classList.toggle('is-error', isError);
  }

  function loadFile(file) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showMessage('請選擇有效的圖片檔案。', true);
      return;
    }

    const url = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      objectUrl = url;

      // 等比例縮放，長邊最多 400px；原圖較小時不放大。
      const scale = Math.min(400 / img.width, 400 / img.height, 1);
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      const x = (500 - width) / 2;
      const y = (500 - height) / 2;

      clearCanvas();
      ctx.drawImage(img, x, y, width, height);

      canvas.toBlob(blob => {
        if (!blob) {
          showMessage('圖片輸出失敗，請換一張圖片再試。', true);
          return;
        }
        currentBlob = blob;
        meta.textContent = `原圖 ${img.width} × ${img.height} ｜ 成品 ${width} × ${height} ｜ 畫布 500 × 500`;
        showMessage('圖片處理完成。單擊預覽圖片可複製，雙擊可下載 PNG。');
      }, 'image/png');
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      showMessage('無法讀取這張圖片，請確認檔案格式。', true);
    };
    img.src = url;
  }

  async function copyImage() {
    if (!currentBlob) return;
    try {
      if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
        throw new Error('此瀏覽器或目前頁面環境不支援圖片剪貼簿。');
      }
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': currentBlob })
      ]);
      showMessage('已複製圖片！現在可以到其他程式貼上。');
    } catch (err) {
      showMessage(`複製失敗：${err.message || '瀏覽器未授權剪貼簿。請改用下載 PNG。'}`, true);
    }
  }

  function downloadImage() {
    if (!currentBlob) return;
    const url = URL.createObjectURL(currentBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '500x500-centered.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function handleCanvasClick() {
    if (canvasClickTimer) {
      clearTimeout(canvasClickTimer);
      canvasClickTimer = null;
      return;
    }

    canvasClickTimer = setTimeout(() => {
      canvasClickTimer = null;
      copyImage();
    }, 400);
  }

  function handleCanvasDoubleClick() {
    if (canvasClickTimer) {
      clearTimeout(canvasClickTimer);
      canvasClickTimer = null;
    }
    downloadImage();
  }

  document.addEventListener('paste', event => {
    const clipboardData = event.clipboardData;
    if (!clipboardData) return;

    const imageItem = Array.from(clipboardData.items).find(item => item.type.startsWith('image/'));
    if (!imageItem) return;

    event.preventDefault();
    const file = imageItem.getAsFile();
    if (!file) {
      showMessage('無法讀取剪貼簿中的圖片，請再試一次。', true);
      return;
    }

    loadFile(file);
  });

  input.addEventListener('change', e => loadFile(e.target.files[0]));
  canvas.addEventListener('click', handleCanvasClick);
  canvas.addEventListener('dblclick', handleCanvasDoubleClick);
  canvas.addEventListener('keydown', event => {
    if (event.key === 'Enter' && event.shiftKey) {
      event.preventDefault();
      downloadImage();
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      copyImage();
    }
  });

  ['dragenter', 'dragover'].forEach(type => drop.addEventListener(type, e => {
    e.preventDefault();
    drop.classList.add('drag');
  }));
  ['dragleave', 'drop'].forEach(type => drop.addEventListener(type, e => {
    e.preventDefault();
    drop.classList.remove('drag');
  }));
  drop.addEventListener('drop', e => {
    const file = e.dataTransfer.files[0];
    loadFile(file);
  });
})();
