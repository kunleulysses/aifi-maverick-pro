/**
 * StrategyKernel.cjs
 * 
 * The Pure Logic Core for Genetic Optimization.
 * Input: Candle Data + Parameters
 * Output: Trade Signals + P&L
 */

class StrategyKernel {
    constructor() {
        // Standard RSI formula
    }

    /**
     * Calculate RSI Array
     * @param {Array<number>} closes - Array of closing prices
     * @param {number} period - RSI Period (default 14)
     */
    static calculateRSI(closes, period = 14) {
        if (closes.length < period + 1) return [];

        let gains = 0;
        let losses = 0;

        // First average
        for (let i = 1; i <= period; i++) {
            const diff = closes[i] - closes[i - 1];
            if (diff >= 0) gains += diff;
            else losses += Math.abs(diff);
        }

        let avgGain = gains / period;
        let avgLoss = losses / period;
        const rsiArray = [];

        // First RSI
        let rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
        rsiArray.push(100 - (100 / (1 + rs)));

        // Subsequent RSIs (Wilder's Smoothing)
        for (let i = period + 1; i < closes.length; i++) {
            const diff = closes[i] - closes[i - 1];
            let gain = diff >= 0 ? diff : 0;
            let loss = diff < 0 ? Math.abs(diff) : 0;

            avgGain = ((avgGain * (period - 1)) + gain) / period;
            avgLoss = ((avgLoss * (period - 1)) + loss) / period;

            rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
            rsiArray.push(100 - (100 / (1 + rs)));
        }

        return rsiArray;
    }

    /**
     * Run Simulation on Candle Data
     * @param {Array<Object>} candles - [{close: 100, ...}]
     * @param {Object} params - { rsiPeriod: 14, overbought: 70, oversold: 30, stopLoss: 0.03, takeProfit: 0.05 }
     */
    static runBacktest(candles, params) {
        const closes = candles.map(c => c.close);
        const rsiValues = this.calculateRSI(closes, params.rsiPeriod);

        // Offset because RSI array is shorter than closes
        const offset = closes.length - rsiValues.length;

        let balance = 10000;
        let inPosition = false;
        let entryPrice = 0;
        let trades = 0;
        let wins = 0;

        // Iterate through candles (starting where RSI is valid)
        for (let i = offset; i < candles.length; i++) {
            const price = closes[i];
            const rsi = rsiValues[i - offset];

            // 1. BUY SIGNAL
            if (!inPosition && rsi < params.oversold) {
                inPosition = true;
                entryPrice = price;
                trades++;
            }

            // 2. SELL SCENARIOS (if holding)
            if (inPosition) {
                // A. Take Profit
                if (price >= entryPrice * (1 + params.takeProfit)) {
                    balance *= (1 + params.takeProfit);
                    inPosition = false;
                    wins++;
                }
                // B. Stop Loss
                else if (price <= entryPrice * (1 - params.stopLoss)) {
                    balance *= (1 - params.stopLoss);
                    inPosition = false;
                }
                // C. RSI Overbought Exit (Optional - could make parameter)
                else if (rsi > params.overbought) {
                    const pnl = (price - entryPrice) / entryPrice;
                    balance *= (1 + pnl);
                    inPosition = false;
                    if (pnl > 0) wins++;
                }
            }
        }

        return {
            finalBalance: balance,
            trades: trades,
            winRate: trades > 0 ? (wins / trades) : 0,
            profit: balance - 10000
        };
    }
}

module.exports = StrategyKernel;
