const express = require('express');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;

// 원본 URL을 저장하는 인메모리 저장소 (shortCode -> longUrl)
const urlStore = new Map();

const CODE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const CODE_LENGTH = 6;

function generateShortCode() {
  let code;
  do {
    code = Array.from({ length: CODE_LENGTH }, () =>
      CODE_CHARS[crypto.randomInt(CODE_CHARS.length)]
    ).join('');
  } while (urlStore.has(code)); // 중복 체크
  return code;
}

function isValidUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// 단축 URL 생성
app.post('/api/shorten', (req, res) => {
  const { url } = req.body || {};

  if (!url || typeof url !== 'string' || !isValidUrl(url)) {
    return res.status(400).json({ error: '유효한 URL을 입력해주세요. (http:// 또는 https://)' });
  }

  const shortCode = generateShortCode();
  urlStore.set(shortCode, url);

  const shortUrl = `${req.protocol}://${req.get('host')}/${shortCode}`;
  res.status(201).json({ shortCode, shortUrl, originalUrl: url });
});

// 단축 URL 접속 시 원래 URL로 리다이렉트
app.get('/:shortCode', (req, res, next) => {
  const { shortCode } = req.params;
  const originalUrl = urlStore.get(shortCode);

  if (!originalUrl) {
    return next(); // 매칭 안되면 404 처리로 넘김
  }

  res.redirect(302, originalUrl);
});

app.use((req, res) => {
  res.status(404).json({ error: 'Not Found' });
});

app.listen(PORT, () => {
  console.log(`URL Shortener server is running on port ${PORT}`);
});
