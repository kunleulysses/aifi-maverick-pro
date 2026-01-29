# 🤖 AI-Fi :: Maverick Pro (The Intelligence Core)

## 🌌 Overview
**Maverick Pro** is the analytical compute node. It processes raw market data, social sentiment, and genetic optimization loops to provide 'Oracle' signals to the Strategy Engine.

## 🧠 Role & Responsibility
- **Evolutionary Optimization**: Runs the genetic loops that tune the system's trading DNA (`dna_v2.json`).
- **Sentinel Scraping**: Monitors social and market trends (`SentimentScraper.cjs`).
- **Oracle Bridge**: Acts as the interface between raw data and actionable strategy signals.

## 📂 File Manifest
- `GeneticOptimizer.cjs`: The core engine for evolutionary strategy refinement.
- `SentimentScraper.cjs`: Real-time social sentiment ingestor.
- `OracleBridge.cjs`: The API bridge to the Strategy Engine.
- `dna_v2.json`: The persistent state of the system's learned behaviors.
- `StrategyKernel.cjs`: Low-level logic for strategy execution on this node.

## 🚀 Restoration Deep Dive
1. **Runtime**: Node.js 18+ is required.
2. **Dependencies**: `npm install` to restore `node_modules`.
3. **Configuration**: Ensure the `dna_v2.json` is present; without it, the system reverts to base instincts.
4. **Daemonization**: Use PM2 to keep `GeneticOptimizer.cjs` and `SentimentScraper.cjs` online.
   - `pm2 start GeneticOptimizer.cjs --name "Optimizer"`
   - `pm2 start SentimentScraper.cjs --name "Scraper"`
