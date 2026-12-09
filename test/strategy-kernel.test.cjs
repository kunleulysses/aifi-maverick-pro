const test = require('node:test');
const assert = require('node:assert/strict');
const StrategyKernel = require('../StrategyKernel.cjs');

test('RSI emits its first observation only after a complete warm-up', () => {
  assert.deepEqual(StrategyKernel.calculateRSI([4, 5, 4], 3), []);
  const result = StrategyKernel.calculateRSI([4, 5, 4, 5, 4], 3);
  assert.equal(result.length, 2);
  assert.ok(Math.abs(result[0] - 200 / 3) < 1e-10);
  assert.ok(Math.abs(result[1] - 400 / 9) < 1e-10);
});

test('an incomplete price history leaves the simulated balance unchanged', () => {
  const prices = [{ close: 9 }, { close: 10 }];
  const parameters = { rsiPeriod: 3, oversold: 30, overbought: 70, takeProfit: 0.05, stopLoss: 0.03 };
  assert.deepEqual(StrategyKernel.runBacktest(prices, parameters), {
    finalBalance: 10000, trades: 0, winRate: 0, profit: 0
  });
});
