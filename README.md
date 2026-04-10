# Bubble Battle - TikTok LIVE 泡泡大作戰

An interactive real-time multiplayer bubble game for TikTok live streams. Viewers become bubbles in a competitive arena — comments trigger attacks, gifts grow bubbles, and likes boost scores.

## Features

- **Live TikTok Integration**: Viewers join automatically as bubbles when they enter the stream
- **Interaction Mapping**: Chat = attack, Gifts = score gain, Likes/Follows/Shares = bonus points
- **Physics-Based Combat**: Bubble collisions with size-based damage scaling and score stealing
- **Demo Mode**: 40 simulated bots for testing without a live TikTok broadcast
- **Visual Effects**: Animated attack mode ("saw blade"), floating damage numbers, gift notifications, particle effects
- **Real-Time Leaderboard**: Top players displayed with live score updates
- **3-Minute Matches**: Timed rounds with a winner podium at the end

## How It Works

| TikTok Action | Game Effect |
|---------------|-------------|
| Join stream | Spawn as a bubble |
| Send comment | Activate attack mode (3s) |
| Send gift | Gain score (mapped by diamond count) |
| Like | +1 score |
| Follow | +10 score |
| Share | +5 score |

## Tech Stack

- **Backend**: Node.js + Express + WebSocket (ws)
- **Frontend**: Vanilla JavaScript + Canvas 2D
- **TikTok**: tiktok-live-connector

## Quick Start

```bash
# Install dependencies
npm install

# Demo mode (simulated bots)
node server.js

# Live mode (requires active TikTok broadcast)
node server.js your_tiktok_username
```

Open `http://localhost:3000` in your browser or add as OBS browser source.

## Game Mechanics

- Bubble size scales with score (min 22px → max 80px radius)
- Larger bubbles deal less damage per collision (balancing)
- Attack mode increases damage by 1.8×
- Defeated players respawn after 3.5s with 40% score retention
- Winner steals 50% of loser's damage on collision

## Use Case

Designed for TikTok streamers who want a viewer battle royale overlay. Add `http://localhost:3000` as an OBS browser source to gamify audience engagement during live streams.
