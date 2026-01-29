# 🤖 AI-Fi :: Maverick Pro (Inference & Intel)

The intelligence node responsible for sentiment analysis, scrapers, and genetic optimization.

## 🛠️ Role
- Running `SentimentScraper.cjs`.
- Processing `dna_v2.json` via `GeneticOptimizer.cjs`.
- Providing market intelligence 'Oracle' signals.

## 🚀 Restoration Instructions
1. **Provision**: Ubuntu 22.04 instance.
2. **Clone**: `git clone [url] /root`.
3. **Dependencies**: `npm install`.
4. **Environment**: Ensure Node.js 18+ is installed.
5. **Run**: Start services as defined in your PM2 or systemd config (e.g., `node GeneticOptimizer.cjs`).
