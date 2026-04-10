// ============================================================
// TikTok LIVE 泡泡大作戰 - 伺服器
// 連接 TikTok 直播間，將觀眾互動轉發給遊戲前端
// ============================================================

const express = require('express');
const http = require('http');
const { WebSocketServer } = require('ws');
const path = require('path');

// --- TikTok LIVE 連接 ---
let TikTokConnection;
try {
  const { WebcastPushConnection } = require('tiktok-live-connector');
  TikTokConnection = WebcastPushConnection;
} catch (e) {
  console.warn('⚠️  tiktok-live-connector 未安裝或版本不相容，嘗試 v2...');
  try {
    const { TikTokLiveConnection } = require('tiktok-live-connector');
    TikTokConnection = TikTokLiveConnection;
  } catch (e2) {
    console.error('❌ 無法載入 tiktok-live-connector，請執行 npm install');
    process.exit(1);
  }
}

// ============================================================
// 設定
// ============================================================
const PORT = process.env.PORT || 3000;
const TIKTOK_USERNAME = process.argv[2] || '';

if (!TIKTOK_USERNAME) {
  console.log('');
  console.log('╔══════════════════════════════════════════════╗');
  console.log('║    TikTok LIVE 泡泡大作戰                     ║');
  console.log('╠══════════════════════════════════════════════╣');
  console.log('║                                              ║');
  console.log('║  用法: node server.js <TikTok用戶名>          ║');
  console.log('║  範例: node server.js your_username           ║');
  console.log('║                                              ║');
  console.log('║  ⚠️  未提供用戶名，將啟動 Demo 模式            ║');
  console.log('║     （使用模擬機器人，不連接 TikTok）          ║');
  console.log('║                                              ║');
  console.log('╚══════════════════════════════════════════════╝');
  console.log('');
}

// ============================================================
// Express + WebSocket 伺服器
// ============================================================
const app = express();
app.use(express.static(path.join(__dirname, 'public')));

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

// 記錄所有連接的遊戲前端
const clients = new Set();

wss.on('connection', (ws) => {
  console.log('🎮 遊戲前端已連接');
  clients.add(ws);

  // 告訴前端目前的連接狀態
  ws.send(JSON.stringify({
    type: 'status',
    connected: !!TIKTOK_USERNAME,
    username: TIKTOK_USERNAME,
    mode: TIKTOK_USERNAME ? 'live' : 'demo'
  }));

  ws.on('close', () => {
    clients.delete(ws);
    console.log('🎮 遊戲前端已斷開');
  });
});

// 廣播給所有前端
function broadcast(data) {
  const msg = JSON.stringify(data);
  for (const ws of clients) {
    if (ws.readyState === 1) ws.send(msg);
  }
}

// ============================================================
// TikTok LIVE 連接
// ============================================================
if (TIKTOK_USERNAME) {
  console.log(`🔗 正在連接到 @${TIKTOK_USERNAME} 的直播間...`);

  const tiktok = new TikTokConnection(TIKTOK_USERNAME, {
    enableExtendedGiftInfo: true,
    processInitialData: true
  });

  tiktok.connect()
    .then((state) => {
      console.log(`✅ 已連接！房間ID: ${state.roomId}`);
      broadcast({ type: 'status', connected: true, username: TIKTOK_USERNAME, mode: 'live' });
    })
    .catch((err) => {
      console.error(`❌ 連接失敗: ${err.message}`);
      console.log('💡 確認用戶名正確且正在直播中');
      console.log('📌 將以 Demo 模式繼續運行...');
      broadcast({ type: 'status', connected: false, mode: 'demo', error: err.message });
    });

  // --- 觀眾加入 ---
  tiktok.on('member', (data) => {
    console.log(`👤 ${data.uniqueId} 加入了直播間`);
    broadcast({
      type: 'join',
      userId: data.userId,
      uniqueId: data.uniqueId,
      nickname: data.nickname || data.uniqueId,
      profilePic: data.profilePictureUrl || ''
    });
  });

  // --- 留言 (觸發攻擊) ---
  tiktok.on('chat', (data) => {
    console.log(`💬 ${data.uniqueId}: ${data.comment}`);
    broadcast({
      type: 'chat',
      userId: data.userId,
      uniqueId: data.uniqueId,
      nickname: data.nickname || data.uniqueId,
      profilePic: data.profilePictureUrl || '',
      comment: data.comment
    });
  });

  // --- 送禮 (泡泡變大) ---
  tiktok.on('gift', (data) => {
    // 處理連續禮物：giftType === 1 是連擊禮物，等 repeatEnd 才計算
    if (data.giftType === 1 && !data.repeatEnd) return;

    const diamonds = (data.diamondCount || 1) * (data.repeatCount || 1);
    console.log(`🎁 ${data.uniqueId} 送出 ${data.giftName || '禮物'} (${diamonds} 鑽石)`);

    broadcast({
      type: 'gift',
      userId: data.userId,
      uniqueId: data.uniqueId,
      nickname: data.nickname || data.uniqueId,
      profilePic: data.profilePictureUrl || '',
      giftName: data.giftName || '禮物',
      giftPic: data.giftPictureUrl || '',
      diamonds: diamonds,
      repeatCount: data.repeatCount || 1
    });
  });

  // --- 按讚 ---
  tiktok.on('like', (data) => {
    broadcast({
      type: 'like',
      userId: data.userId,
      uniqueId: data.uniqueId,
      nickname: data.nickname || data.uniqueId,
      profilePic: data.profilePictureUrl || '',
      likeCount: data.likeCount || 1
    });
  });

  // --- 觀眾數更新 ---
  tiktok.on('roomUser', (data) => {
    broadcast({
      type: 'viewers',
      count: data.viewerCount || 0
    });
  });

  // --- 追蹤 ---
  tiktok.on('social', (data) => {
    if (data.displayType && data.displayType.includes('follow')) {
      console.log(`⭐ ${data.uniqueId} 追蹤了！`);
      broadcast({
        type: 'follow',
        userId: data.userId,
        uniqueId: data.uniqueId,
        nickname: data.nickname || data.uniqueId,
        profilePic: data.profilePictureUrl || ''
      });
    }
  });

  // --- 分享 ---
  tiktok.on('social', (data) => {
    if (data.displayType && data.displayType.includes('share')) {
      broadcast({
        type: 'share',
        userId: data.userId,
        uniqueId: data.uniqueId,
        nickname: data.nickname || data.uniqueId
      });
    }
  });

  // --- 斷線處理 ---
  tiktok.on('disconnected', () => {
    console.log('⚠️  TikTok 連接已斷開');
    broadcast({ type: 'status', connected: false, mode: 'demo' });
  });

  tiktok.on('error', (err) => {
    console.error('❌ TikTok 錯誤:', err.message);
  });
}

// ============================================================
// 啟動伺服器
// ============================================================
server.listen(PORT, () => {
  console.log('');
  console.log(`🚀 伺服器已啟動！`);
  console.log(`🌐 遊戲網址: http://localhost:${PORT}`);
  console.log(`📺 OBS 瀏覽器來源: http://localhost:${PORT}`);
  console.log('');
  if (!TIKTOK_USERNAME) {
    console.log('💡 Demo 模式 — 遊戲會用模擬機器人運行');
    console.log('💡 要連接真實直播: node server.js <你的TikTok用戶名>');
  }
});
