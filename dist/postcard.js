// Render the selected wish locally. A second tap downloads the finished image on mobile.
(() => {
  const get = (id) => document.getElementById(id);
  const t = (uz, en) => (document.documentElement.lang === 'en' ? en : uz);
  const modal = get('keepsake'),
    download = get('download'),
    status = get('card-status'),
    preview = get('preview');
  let currentUrl = null,
    generation = 0;
  function drawPostcard(message, theme) {
    const card = document.createElement('canvas');
    card.width = 1080;
    card.height = 1600;
    const c = card.getContext('2d');
    const bg = c.createLinearGradient(140, 0, 870, 1600);
    bg.addColorStop(0, theme === 'pink' ? '#ffd9e5' : '#cde6ff');
    bg.addColorStop(0.43, '#fffaf2');
    bg.addColorStop(1, theme === 'pink' ? '#d8e6ff' : '#ffdbe7');
    c.fillStyle = bg;
    c.fillRect(0, 0, 1080, 1600);
    c.textAlign = 'center';
    c.fillStyle = '#243f77';
    c.font = '500 32px DM, sans-serif';
    c.fillText(t('2 4   D E K A B R', 'D E C E M B E R   2 4'), 540, 105);
    c.font = '600 76px Cormorant, Georgia, serif';
    c.fillText(t('Tug‘ilgan kuning muborak,', 'Happy Birthday,'), 540, 226, 950);
    c.fillStyle = '#c44775';
    c.font = '176px Vibes, cursive';
    c.fillText('Charos!', 513, 409, 730);
    c.font = '500 54px Cormorant, Georgia, serif';
    c.fillStyle = '#203863';
    const lines = [];
    let line = '';
    for (const word of message.trim().split(/\s+/)) {
      const next = line ? line + ' ' + word : word;
      if (line && c.measureText(next).width > 872) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    lines.push(line);
    lines.forEach((row, i) => c.fillText(row, 540, 617 + (i - (lines.length - 1) / 2) * 66, 890));
    c.font = '38px Georgia,serif';
    for (let i = 0; i < 45; i++) {
      const y = (i * 137.42 + 91) % 1600;
      const x = i % 2 ? 33 + ((i * 31) % 48) : 994 + ((i * 27) % 53);
      c.fillStyle = ['#edac56', '#f09bb7', '#7fa9e8'][i % 3];
      if (i % 5 === 0) c.fillText('✦', x, y);
      else {
        c.beginPath();
        c.arc(x, y, 4 + (i % 4), 0, 2 * Math.PI);
        c.fill();
      }
    }
    c.fillStyle = '#af85a421';
    c.beginPath();
    c.ellipse(540, 1506, 190, 24, 0, 0, Math.PI * 2);
    c.fill();
    c.drawImage(document.querySelector('.stand'), 253, 936, 574, 574);
    c.drawImage(document.querySelector('.p0'), -105, 790, 330, 330);
    c.drawImage(document.querySelector('.p1'), 850, 925, 315, 315);
    c.drawImage(document.querySelector('.p2'), 835, 1100, 142, 142);
    c.drawImage(document.querySelector('.p5'), 94, 1260, 163, 163);
    for (let i = 0; i < 5; i++) {
      const x = 438 + i * 51,
        base = 982 + (i % 2) * 15,
        y = base - 105 - (i === 2 ? 22 : 0);
      c.fillStyle = i % 2 ? '#6388bd' : '#eb7198';
      c.fillRect(x - 6, y, 12, base - y);
      c.strokeStyle = '#fffcdf';
      c.lineWidth = 4;
      for (let u = y + 11; u < base; u += 21) {
        c.beginPath();
        c.moveTo(x - 6, u);
        c.lineTo(x + 6, u - 6);
        c.stroke();
      }
      c.fillStyle = '#644837';
      c.fillRect(x - 1, y - 11, 2, 11);
      c.save();
      c.shadowBlur = 22;
      c.shadowColor = '#ff9b01';
      c.fillStyle = '#ffad3b';
      c.beginPath();
      c.ellipse(x, y - 27, 11, 21, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#fff9cb';
      c.beginPath();
      c.ellipse(x, y - 21, 6, 14, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
    return card;
  }
  async function create() {
    const request = ++generation;
    download.hidden = preview.hidden = true;
    status.textContent = t('Tabriknoma tayyorlanyapti…', 'Preparing your card…');
    modal.showModal();
    try {
      await Promise.all([
        document.fonts.ready,
        ...Array.from(document.querySelectorAll('.p0,.p1,.p2,.p5,.stand'), (i) => i.decode()),
      ]);
      const card = drawPostcard(get('wish-message').textContent, get('tilaklar').dataset.flower);
      const blob = await new Promise((resolve) => card.toBlob(resolve, 'image/png'));
      if (!blob) throw Error('PNG');
      if (request !== generation || !modal.open) return;
      currentUrl = URL.createObjectURL(blob);
      preview.src = download.href = currentUrl;
      download.download =
        t('Charos-24-dekabr-', 'Charos-December-24-') +
        get('counter').firstChild.data.trim() +
        '.png';
      preview.hidden = download.hidden = false;
      status.textContent = '';
    } catch {
      if (request === generation)
        status.textContent = t(
          'Rasm tayyorlanmadi. Qayta urinib ko‘ring.',
          'Couldn’t create your card. Please try again.',
        );
    }
  }
  if (!modal.showModal || location.protocol === 'file:') {
    get('postcard').hidden = true;
    return;
  }
  get('postcard').onclick = create;
  get('dismiss').onclick = () => modal.close();
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.close();
  });
  modal.onclose = () => {
    generation++;
    if (currentUrl) URL.revokeObjectURL(currentUrl);
    currentUrl = null;
    preview.removeAttribute('src');
    download.removeAttribute('href');
  };
})();
