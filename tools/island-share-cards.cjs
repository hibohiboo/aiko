// 島ゲームの、結末ごとの共有ページ（gamebook/share/<結末>.html）と、そのカード画像（<結末>.png）を作る。
// 結果画面の「𝕏 結果をポストする」は、このページの URL をポストに付ける。X はページの og:image をカードとして出し、
// 開いた人はゲームへ移る。結末の名前は island.html の SHARE_CARDS、絵は drawCard（その回の結果画像と同じ）が正。
// 使い方: node tools/island-share-cards.cjs   （日本語の明朝体のフォントがある環境で動かす）
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const GAME = path.join(__dirname, '..', 'gamebook', 'island.html');
const OUT = path.join(__dirname, '..', 'gamebook', 'share');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

const page = (k, kind, title, base) => `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>ゆるふわソロキャンアイランド</title>
<meta name="robots" content="noindex">
<meta name="description" content="目を覚ましたら、知らない浜辺。リュックの中には、魔法瓶がひとつ。">
<meta property="og:type" content="website">
<meta property="og:title" content="ゆるふわソロキャンアイランド ― ${esc(title)}">
<meta property="og:description" content="目を覚ましたら、知らない浜辺。リュックの中には、魔法瓶がひとつ。">
<meta property="og:url" content="${base}share/${k}.html">
<meta property="og:image" content="${base}share/${k}.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${base}island.html">
<script>location.replace('../island.html')</script>
</head>
<body>
<p><a href="../island.html">ゆるふわソロキャンアイランドへ</a></p>
</body>
</html>
`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const p = await browser.newPage();
  await p.goto('file://' + GAME + '?debug');
  const cards = await p.evaluate(async () => {
    const out = {};
    for (const [k, [kind, title]] of Object.entries(SHARE_CARDS)) {
      const cv = await drawCard(document.createElement('canvas'), { k, kind, title, generic: true });
      out[k] = { kind, title, png: cv.toDataURL('image/png').split(',')[1] };
    }
    return { cards: out, base: SHARE_BASE };
  });
  for (const [k, c] of Object.entries(cards.cards)) {
    fs.writeFileSync(path.join(OUT, k + '.png'), Buffer.from(c.png, 'base64'));
    fs.writeFileSync(path.join(OUT, k + '.html'), page(k, c.kind, c.title, cards.base));
    console.log('share/' + k + '.html, share/' + k + '.png:', c.title);
  }
  await browser.close();
})();
