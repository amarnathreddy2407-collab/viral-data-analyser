# Viral Trend Intelligence Dashboard

AI-powered cross-platform trend discovery and verification dashboard.

## Stack
- Node.js + Express backend (`/api/search`)
- Static frontend dashboard (`public/`)
- Platform connectors: YouTube, News API, optional Twitter/X
- Additional free connectors: Reddit, Wikipedia, GDELT
- Optional OpenAI-powered query expansion + AI clustering\n- Optional Z.AI reranking for better hot/related sorting quality, with deterministic fallback

## Setup
1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment:
   ```bash
   copy .env.example .env
   ```
3. Fill API keys in `.env`:
   - `YOUTUBE_API_KEY`
   - `NEWS_API_KEY`
   - Optional: `TWITTER_BEARER_TOKEN`
   - Optional: `OPENAI_API_KEY`\n   - Optional: `ZAI_API_KEY`
4. Start app:
   ```bash
   npm run dev
   ```
5. Open `http://127.0.0.1:8000`

## Security
- API keys remain on backend in `.env`
- Frontend only calls local backend endpoints
- `.env` ignored by `.gitignore`

## Key behavior
- AI-assisted query expansion for intent/subtopics
- Multi-platform ingestion + normalization
- Topic clustering (AI first, fallback heuristic)
- Virality scoring from engagement, freshness, repeated mentions, platform spread, and momentum
- Verification scoring from credibility, freshness, repeated mentions, and cross-platform spread
- Trust analytics visual-ready payloads:
  - trust percentage
  - trust spider/radar metrics
  - past virality trend points
  - AI-momentum-based future virality forecast points
- Hot vs Related topic balancing
- Detail panel with chronological source intelligence



## Curated Channels
- NewsAPI is now prioritized for BBC, India Today, and The Guardian using NEWS_PRIORITY_DOMAINS and NEWS_PRIORITY_SOURCES.
- YouTube is now prioritized for channel names in YOUTUBE_PRIORITY_CHANNEL_HINTS and optional exact channel IDs in YOUTUBE_PRIORITY_CHANNEL_IDS.


## Curated Channels (BBC / India Today / Guardian)
Configure these in `.env`:
- `NEWS_PRIORITY_DOMAINS=bbc.com,indiatoday.in,theguardian.com`
- `NEWS_PRIORITY_SOURCES=bbc-news,the-guardian-uk`
- `YOUTUBE_PRIORITY_CHANNEL_HINTS=BBC News,India Today,The Guardian`
- `YOUTUBE_PRIORITY_CHANNEL_IDS=` (optional comma-separated exact channel IDs)

The backend boosts these sources during scoring but still keeps cross-platform coverage.
