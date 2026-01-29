const { Worker } = require('worker_threads');
const fs = require('fs');
const path = require('path');
const axios = require('axios');

/**
 * GENETIC OPTIMIZER ("The Coach")
 * 
 * Evolves trading parameters using natural selection.
 * Target: Maximize Profit * WinRate over last 30 days.
 */

const CONFIG = {
    POPULATION_SIZE: 50,
    GENERATIONS: 10,
    WORKERS: 8,
    DNA_FILE: path.join(__dirname, 'dna_v2.json')
};

// --- GENETICS ---

function generateRandomGene() {
    return {
        rsiPeriod: Math.floor(Math.random() * 20) + 5, // 5-25
        overbought: Math.floor(Math.random() * 30) + 60, // 60-90
        oversold: Math.floor(Math.random() * 30) + 10, // 10-40
        takeProfit: Math.floor(Math.random() * 15) + 1, // 1-16%
        stopLoss: Math.floor(Math.random() * 8) + 1 // 1-9%
    };
}

function mutate(gene) {
    const newGene = { ...gene };
    if (Math.random() > 0.5) newGene.rsiPeriod += (Math.random() > 0.5 ? 1 : -1);
    if (Math.random() > 0.5) newGene.overbought += (Math.random() > 0.5 ? 2 : -2);
    if (Math.random() > 0.5) newGene.oversold += (Math.random() > 0.5 ? 2 : -2);
    if (Math.random() > 0.5) newGene.takeProfit += (Math.random() - 0.5) * 2;
    if (Math.random() > 0.5) newGene.stopLoss += (Math.random() - 0.5);
    return newGene;
}

// --- ENGINE ---

async function fetchTrainingData() {
    console.log('📥 [Gym] Fetching Bitcoin training data (Coinbase 12d hourly)...');
    try {
        // Coinbase API: granularity 3600 (1h), max 300 candles (~12 days)
        const url = 'https://api.exchange.coinbase.com/products/BTC-USD/candles?granularity=3600';
        // User-Agent is sometimes required by Coinbase
        const resp = await axios.get(url, {
            headers: { 'User-Agent': 'node-axios' },
            timeout: 10000
        });

        // Coinbase returns: [ [ time, low, high, open, close, volume ], ... ]
        // Note: Coinbase time is seconds, not ms.
        // We reverse it because Coinbase returns newest first.
        const candles = resp.data.map(c => ({
            timestamp: c[0] * 1000,
            close: c[4]
        })).reverse();

        console.log(`✅ [Gym] Loaded ${candles.length} training candles.`);
        return candles;
    } catch (e) {
        console.error('❌ [Gym] Data fetch failed:', e.message);
        if (e.response) console.error('   Status:', e.response.status, e.response.statusText);
        process.exit(1);
    }
}

async function runGeneration(population, candles) {
    return new Promise((resolve) => {
        let results = [];
        let completed = 0;

        // Simple worker pool
        const chunkSize = Math.ceil(population.length / CONFIG.WORKERS);

        for (let i = 0; i < CONFIG.WORKERS; i++) {
            const worker = new Worker(path.join(__dirname, 'SimulationWorker.cjs'));
            const chunk = population.slice(i * chunkSize, (i + 1) * chunkSize);

            if (chunk.length === 0) {
                worker.terminate();
                continue;
            }

            // Send tasks one by one (simplified) or batch
            // For simplicity, we just send one by one to the worker in a real pool, 
            // but here let's just create a worker PER task for extreme simplicity in V1 logic
            // WAIT - recreating workers is slow. 
            // Better: Worker keeps open, we send messages.

            // ACTUALLY: Let's simpler: Map/Reduce.
            // But Node workers are heavy.
            // Let's iterate tasks and distribute.

            worker.on('message', (msg) => {
                results.push(msg);
                completed++;
                if (completed === population.length) {
                    resolve(results);
                    // Cleanup
                    // (We aren't tracking worker refs here properly for cleanup, 
                    // but for V1 we'll just let them hang or terminate explicitly if we tracked them)
                }
            });

            // Loop through chunk and send
            chunk.forEach(gene => {
                worker.postMessage({ candles, genes: gene });
            });
        }
    });
}
// REWRITE: The above worker logic is buggy (race conditions on 'completed').
// Let's do a clean serialized pool or per-gene worker (slow).
// CORRECT APPROACH: Promise.all with pool.

async function evaluatePopulation(population, candles) {
    // We will just process SEQUENTIALLY for reliability in V1 on this node
    // or simulate parallelism via Promises if 'StrategyKernel' was async.
    // Since StrategyKernel is sync, we DO need workers to unblock event loop if it was a server.
    // But this is a script.

    // FAST HACK: Run single-threaded for now to prove logic, then scale.
    // 8 Cores is great, but Node worker boilerplate is complex to get right in one shot.
    // Let's try Single Threaded first. 720 candles * 50 pop is instant anyway.

    const StrategyKernel = require('./StrategyKernel.cjs');

    const results = population.map(genes => {
        // Transform genes 0-100 to usable params
        const params = {
            rsiPeriod: Math.max(2, Math.floor(genes.rsiPeriod)),
            overbought: genes.overbought,
            oversold: genes.oversold,
            takeProfit: genes.takeProfit / 100,
            stopLoss: genes.stopLoss / 100
        };

        const result = StrategyKernel.runBacktest(candles, params);
        let fitness = result.profit;
        if (result.trades < 5) fitness = -1000;

        return { fitness, metrics: result, genes };
    });

    return results;
}

// --- MAIN LOOP ---

(async () => {
    const candles = await fetchTrainingData();
    let population = Array(CONFIG.POPULATION_SIZE).fill(0).map(generateRandomGene);

    console.log(`🧬 [Gym] Starting evolution (${CONFIG.GENERATIONS} gens, ${CONFIG.POPULATION_SIZE} pop)...`);

    for (let gen = 1; gen <= CONFIG.GENERATIONS; gen++) {
        const results = await evaluatePopulation(population, candles);

        // Sort by fitness
        results.sort((a, b) => b.fitness - a.fitness);

        const best = results[0];
        console.log(`Generation ${gen}: Best Profit $${best.metrics.profit.toFixed(2)} (Trades: ${best.metrics.trades})`);

        // Selection: Keep top 20%
        const survivors = results.slice(0, CONFIG.POPULATION_SIZE * 0.2).map(r => r.genes);

        // Repopulate
        while (survivors.length < CONFIG.POPULATION_SIZE) {
            const parent = survivors[Math.floor(Math.random() * (CONFIG.POPULATION_SIZE * 0.2))];
            survivors.push(mutate(parent));
        }
        population = survivors;

        // Save Best
        fs.writeFileSync(CONFIG.DNA_FILE, JSON.stringify(best.genes, null, 2));
    }

    console.log('✅ [Gym] Optimization Complete. DNA Saved.');
})();
