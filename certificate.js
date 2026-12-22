// 게임 기록만 사용해 독립적인 JPG를 만든다. 다른 사람의 순위표는 넣지 않는다.
(function () {
  'use strict';
  const ink = '#151f36', cream = '#fffdf5', blue = '#194fd7';
  const yellow = '#ffd53d', mint = '#79f0c8';
  async function vector(svg) {
    const img = new Image(384, 384);
    const source = svg.replace('<svg ', '<svg width="384" height="384" ');
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(source);
    await img.decode();
    return img;
  }
  async function draw(run) {
    const data = window.HeroGame.stats(run);
    const canvas = document.createElement('canvas');
    canvas.width = 1600;
    canvas.height = 1120;
    const g = canvas.getContext('2d');
    const d = new Date(run.end);
    const shoe = document.querySelector('.prize img');
    const useShoe = shoe && (shoe.src.startsWith('data:') || /^https?:$/.test(location.protocol));
    const pictures = await Promise.all(run.chats.map(c => vector(window.HeroArt[c.id])));
    const hero = useShoe ? shoe : await vector(window.HeroArt.shield);
    if (useShoe) await hero.decode();
    await document.fonts.ready;
    function box(x, y, w, h, color, radius = 0, line = 0) {
      g.beginPath();
      if (radius && g.roundRect) g.roundRect(x, y, w, h, radius);
      else g.rect(x, y, w, h);
      g.fillStyle = color;
      g.fill();
      if (line) {
        g.strokeStyle = ink;
        g.lineWidth = line;
        g.stroke();
      }
    }
    function text(value, x, y, size, weight = 770, color = ink, align = 'left', width = 980) {
      g.font = `${weight} ${size}px "Hero Steps","Malgun Gothic",sans-serif`;
      g.textAlign = align;
      g.textBaseline = 'middle';
      g.fillStyle = color;
      g.fillText(String(value), x, y, width);
    }
    box(0, 0, 1600, 1120, cream);
    box(0, 0, 600, 1120, blue);
    box(596, 0, 5, 1120, ink);
    for (let x = 0; x < 596; x += 19) {
      for (let y = 0; y < 1120; y += 19) {
        const r = Math.max(0, Math.max(x - y - 343, y - x - 870) / 36);
        if (!r) continue;
        g.fillStyle = '#103fae';
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
      }
    }
    text('디지털 발자국 히어로즈', 300, 98, 39, 890, cream, 'center');
    text(run.name + ' 히어로', 300, 224, 51, 840, cream, 'center', 490);
    g.save();
    g.translate(300, 335);
    g.rotate(-.068);
    box(-213, -58, 445, 132, ink, 0);
    box(-224, -68, 445, 132, yellow, 0, 6);
    text('미션 완료!', 0, 2, 90, 930, ink, 'center');
    g.restore();
    if (useShoe) g.drawImage(hero, 33, 424, 527, 341);
    else g.drawImage(hero, 145, 436, 310, 310);
    text(data.score + '점', 300, 855, 114, 920, cream, 'center');
    text('걸린 시간  ' + data.time, 300, 958, 38, 750, cream, 'center');
    text(`${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`, 300, 1033, 29, 610, '#ebf3ff', 'center');

    text('나의 대화 기록', 675, 103, 58, 900);
    text('처음에 맞힌 비율  ' + data.percent + '%', 1520, 106, 33, 780, blue, 'right');
    box(675, 170, 410, 94, mint, 22, 4);
    box(1107, 170, 413, 94, yellow, 22, 4);
    text('처음에 맞힘   ' + data.first + '개', 880, 219, 39, 870, ink, 'center');
    text('다시 맞힘   ' + data.retried + '개', 1314, 219, 39, 870, ink, 'center');
    run.chats.forEach((c, i) => {
      const y = 335 + 105 * i;
      const first = c.picks.length === 1;
      g.drawImage(pictures[i], 682, y - 39, 78, 78);
      text(c.topic, 790, y + 2, 38, 750, ink, 'left', 482);
      box(1298, y - 29, 215, 59, first ? mint : yellow, 32);
      text(first ? '처음에 맞힘' : '다시 맞힘', 1406, y + 2, 29, 790, ink, 'center');
      box(675, y + 52, 845, 2, '#c7cdd8');
    });
    text('대화에서 틀린 횟수  ' + data.wrong + '번', 675, 861, 31, 700);
    text('전체 미션에서 틀린 횟수  ' + data.mistakes + '번', 1520, 861, 31, 700, ink, 'right');
    box(675, 923, 845, 133, '#e5edff', 20);
    data.parts.forEach((part, i) => {
      const x = 781 + 211 * i;
      text(part.name, x, 963, 30, 670, ink, 'center');
      text(part.score + ' / ' + part.max + '점', x, 1013, 34, 840, ink, 'center');
      if (i) box(x - 106, 951, 2, 78, '#bbc7e5');
    });
    return new Promise((resolve, reject) => canvas.toBlob(blob =>
      blob ? resolve(blob) : reject(new Error('JPG')), 'image/jpeg', .95));
  }
  window.saveHeroCertificate = async function (run) {
    if (run.stage !== 'result') return;
    const image = await draw(run);
    const link = document.createElement('a');
    const d = new Date(run.end);
    const date = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('');
    link.download = '디지털-발자국-히어로즈-' + date + '.jpg';
    link.href = URL.createObjectURL(image);
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  };
})();
