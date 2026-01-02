# Bobbin'Hood 📈

A beautiful stock trading simulator with real-time data from Finnhub API.

![Purple Theme](https://img.shields.io/badge/theme-purple-9163A8)
![React](https://img.shields.io/badge/react-18.2.0-61DAFB)
![Tailwind](https://img.shields.io/badge/tailwind-css-38B2AC)

## Features

- 📊 Real-time stock quotes from Finnhub API
- 💼 Portfolio management with buy/sell functionality
- ⭐ Watchlist to track favorite stocks
- 📰 Market news feed
- 🎮 Simulation mode with adjustable volatility & trends
- 📱 Mobile-first responsive design

## Deploy to Vercel (Recommended)

### Option A: One-Click Deploy
1. Push this folder to a GitHub repository
2. Go to [vercel.com](https://vercel.com)
3. Click "New Project"
4. Import your GitHub repo
5. Click "Deploy"

### Option B: Vercel CLI
```bash
# Install Vercel CLI
npm install -g vercel

# Navigate to project folder
cd bobbinhood-app

# Deploy
vercel

# Follow the prompts, then your app will be live!
```

## Run Locally

```bash
# Install dependencies
npm install

# Start development server
npm start

# Open http://localhost:3000
```

## API Configuration

The app comes pre-configured with a Finnhub API key. To use your own:

1. Get a free API key at [finnhub.io](https://finnhub.io)
2. Open the app
3. Go to "Simulate" tab
4. Enter your API key
5. Toggle "Use Live API Data" on

## Color Palette

| Color | Hex | Usage |
|-------|-----|-------|
| Deep Purple | `#1E1036` | Headers, nav |
| Dark Purple | `#2D1B4E` | Background |
| Medium Purple | `#6B4D8A` | Cards |
| Purple | `#9163A8` | Borders |
| Light Purple | `#B487C3` | Accents, positive |
| Soft Pink | `#F4E4FA` | Highlights |
| Pink | `#FF6B9D` | Negative values |

## Tech Stack

- React 18
- Tailwind CSS
- Finnhub API

## License

MIT
