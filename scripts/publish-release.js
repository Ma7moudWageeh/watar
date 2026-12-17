import fs from 'fs';
import path from 'path';
import https from 'https';
import dns from 'dns';

// Ensure 100% stable DNS resolution
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch (e) {}

const TOKEN = process.env.GH_TOKEN;
if (!process.env.GH_TOKEN) { console.error('GH_TOKEN environment variable is required'); process.exit(1); }
const OWNER = 'Ma7moudWageeh';
const REPO = 'watar';
const TAG = 'v1.0.0';
const VERSION = '1.0.0';

function apiRequest(options, data = null) {
  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          const json = body ? JSON.parse(body) : {};
          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve(json);
          } else {
            reject(new Error(`API Error ${res.statusCode}: ${body}`));
          }
        } catch (e) {
          resolve(body);
        }
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

function uploadAsset(uploadUrlTemplate, filePath, contentType) {
  return new Promise((resolve, reject) => {
    const fileName = path.basename(filePath);
    const stat = fs.statSync(filePath);
    const uploadUrl = uploadUrlTemplate.replace(/\{(\?name,label|.*)\}/, '') + `?name=${encodeURIComponent(fileName)}`;
    const parsed = new URL(uploadUrl);

    console.log(`Uploading ${fileName} (${(stat.size / 1024 / 1024).toFixed(2)} MB)...`);

    const req = https.request({
      hostname: parsed.hostname,
      path: parsed.pathname + parsed.search,
      method: 'POST',
      headers: {
        'Authorization': `token ${TOKEN}`,
        'User-Agent': 'WatarReleasePublisher',
        'Content-Type': contentType,
        'Content-Length': stat.size,
      },
    }, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          console.log(`✓ Successfully uploaded ${fileName}`);
          resolve(body);
        } else {
          reject(new Error(`Upload failed for ${fileName} (${res.statusCode}): ${body}`));
        }
      });
    });

    req.on('error', reject);

    let uploaded = 0;
    let lastPercent = 0;
    const stream = fs.createReadStream(filePath, { highWaterMark: 1024 * 1024 }); // 1MB chunks
    stream.on('data', (chunk) => {
      uploaded += chunk.length;
      const percent = Math.floor((uploaded / stat.size) * 100);
      if (percent >= lastPercent + 10 || percent === 100) {
        lastPercent = percent;
        console.log(`Progress [${fileName}]: ${percent}% (${(uploaded / 1024 / 1024).toFixed(1)} MB / ${(stat.size / 1024 / 1024).toFixed(1)} MB)`);
      }
    });

    stream.pipe(req);
  });
}

async function main() {
  console.log(`Looking for release ${TAG}...`);
  const releases = await apiRequest({
    hostname: 'api.github.com',
    path: `/repos/${OWNER}/${REPO}/releases`,
    method: 'GET',
    headers: {
      'Authorization': `token ${TOKEN}`,
      'User-Agent': 'AlphaGymReleasePublisher',
    }
  });

  let release = releases.find(r => r.tag_name === TAG);
  if (!release) {
    console.log(`Creating release ${TAG}...`);
    release = await apiRequest({
      hostname: 'api.github.com',
      path: `/repos/${OWNER}/${REPO}/releases`,
      method: 'POST',
      headers: {
        'Authorization': `token ${TOKEN}`,
        'User-Agent': 'WatarReleasePublisher',
        'Content-Type': 'application/json',
      }
    }, JSON.stringify({
      tag_name: TAG,
      name: `WATAR v${VERSION}`,
      body: `### WATAR v${VERSION} - Official Release
- Unified WATAR desktop gym management system with flat charcoal and Volt Lime interface.
- Hybrid offline-first licensing with Ed25519 verification and automatic sync.
- Multi-paper receipt printing (80mm, 58mm, A5, A4) with custom gym branding.
- Automated local and Telegram ZIP backups with OTP protection.`,
      draft: true,
      prerelease: false,
    }));
  }

  console.log(`Release ID: ${release.id}`);

  const files = [
    { file: path.resolve(`dist/installers/WATAR-Setup-${VERSION}.exe.blockmap`), type: 'application/octet-stream' },
    { file: path.resolve('dist/installers/latest.yml'), type: 'text/yaml' },
    { file: path.resolve(`dist/installers/WATAR-Setup-${VERSION}.exe`), type: 'application/vnd.microsoft.portable-executable' },
  ];

  for (const { file, type } of files) {
    const fileName = path.basename(file);
    const existing = release.assets?.find(a => a.name === fileName);
    if (existing) {
      console.log(`Deleting existing asset ${fileName} (id: ${existing.id})...`);
      await apiRequest({
        hostname: 'api.github.com',
        path: `/repos/${OWNER}/${REPO}/releases/assets/${existing.id}`,
        method: 'DELETE',
        headers: {
          'Authorization': `token ${TOKEN}`,
          'User-Agent': 'WatarReleasePublisher',
        }
      });
    }
    await uploadAsset(release.upload_url, file, type);
  }

  console.log('Publishing release (draft = false)...');
  await apiRequest({
    hostname: 'api.github.com',
    path: `/repos/${OWNER}/${REPO}/releases/${release.id}`,
    method: 'PATCH',
    headers: {
      'Authorization': `token ${TOKEN}`,
      'User-Agent': 'AlphaGymReleasePublisher',
      'Content-Type': 'application/json',
    }
  }, JSON.stringify({
    draft: false,
  }));

  console.log(`\n🎉 Release ${TAG} published successfully on GitHub!`);
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
