# AI-FI Maverick Pro

Maverick Pro combines a numerical simulation core and separate ingestion, optimization, and model-bridge scripts. [StrategyKernel.cjs](./StrategyKernel.cjs) takes closing prices and simulation parameters. It returns a final balance, entry count and win rate. The values are hypothetical.

## Try the calculation

Run `node --test test/strategy-kernel.test.cjs` from the repository root with Node.js 20 or later. The [two synthetic tests](./test/strategy-kernel.test.cjs) exercise the first valid RSI observation, the next Wilder-smoothed value, and the starting balance when the input history is too short. The calculation works offline with no package installation.

## Where the pieces fit

- `GeneticOptimizer.cjs` generates and mutates parameter sets and evaluates them against the simulation.
- `SentimentScraper.cjs` contains the separate feed and embedding ingestion path.
- `OracleBridge.cjs` parses a model response into a decision object.

The numerical tests cover the kernel. They leave provider availability, deployment and real-world performance unmeasured.
