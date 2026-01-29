# 🤖 AI-Fi :: Maverick Pro (Intelligence Ingestor)

## 🌌 The Sensory Core
Maverick Pro acts as the cluster's sensory array, scraping high-frequency sentiment data and optimizing the genetic parameters that drive the AI's decision-making.

## 🧠 Logic Flow: Genetic Optimization
```mermaid
sequenceDiagram
    participant S as SentimentScraper
    participant D as dna_v2.json
    participant O as GeneticOptimizer
    participant B as OracleBridge
    
    S->>D: Inject Live Sentiment
    O->>D: Read Parameters
    O->>O: Mutate Strategy
    O->>D: Save Optimized DNA
    D->>B: Provide High-Conviction Signal
```

## 📂 Deep File Manifest
- **`GeneticOptimizer.cjs`**: Implements a crossover-mutation algorithm for parameter tuning.
- **`SentimentScraper.cjs`**: Multi-source social harvester (X, Reddit, News).
- **`OracleBridge.cjs`**: Translates raw sentiment into a `signalStrength` integer (0-100).

## 🛠️ Failure Modes & Mitigations
| Failure | Mitigation |
| :--- | :--- |
| **API Rate Limit** | Scraper falls back to rotating proxies or delay-throttling. |
| **DNA Corruption** | Revert to `dna_v2.json.bak` or re-initialize from seed. |
| **Node.js Memory Leak** | PM2 auto-restart on memory threshold reaching 1GB. |
