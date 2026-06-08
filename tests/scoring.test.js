const test = require('node:test');
const assert = require('node:assert/strict');

const {
  evaluateCandidate,
  formatHumanReport,
  rankScenario
} = require('../src/scoring');

test('evaluateCandidate rejects products with extreme restriction risk', () => {
  const result = evaluateCandidate({
    name: 'Hair Growth Laser Comb',
    sellPrice: 79.99,
    productCost: 18,
    shippingCost: 6,
    problemSeverity: 4,
    demoPotential: 4,
    differentiation: 3,
    marketplaceFit: 3,
    repeatPurchase: 2,
    competitionLevel: 3,
    restrictionRisk: 5,
    fragility: 2,
    shippingRisk: 2,
    seasonality: 1,
    sourcingComplexity: 3
  });

  assert.equal(result.decision, 'reject');
  assert.ok(result.blockers.some((item) => item.includes('restriction risk')));
});

test('rankScenario sorts the shortlist from highest to lowest score', () => {
  const report = rankScenario({
    market: 'TikTok Shop UK',
    currency: 'GBP',
    candidates: [
      {
        name: 'Silicone Bottle Brush Set',
        sellPrice: 19.99,
        productCost: 4.2,
        shippingCost: 2.5,
        problemSeverity: 4,
        demoPotential: 5,
        differentiation: 4,
        marketplaceFit: 4,
        repeatPurchase: 3,
        competitionLevel: 2,
        restrictionRisk: 1,
        fragility: 1,
        shippingRisk: 2,
        seasonality: 1,
        sourcingComplexity: 2
      },
      {
        name: 'Ceramic Accent Lamp',
        sellPrice: 39.99,
        productCost: 18,
        shippingCost: 6,
        problemSeverity: 2,
        demoPotential: 3,
        differentiation: 2,
        marketplaceFit: 3,
        repeatPurchase: 1,
        competitionLevel: 4,
        restrictionRisk: 2,
        fragility: 4,
        shippingRisk: 4,
        seasonality: 2,
        sourcingComplexity: 3
      }
    ]
  });

  assert.equal(report.results[0].name, 'Silicone Bottle Brush Set');
  assert.ok(report.results[0].score > report.results[1].score);
});

test('formatHumanReport prints shortlist details and summary counts', () => {
  const report = rankScenario({
    market: 'Mercado Livre BR',
    currency: 'BRL',
    candidates: [
      {
        name: 'Portable Pet Hair Remover',
        sellPrice: 49.9,
        productCost: 11.5,
        shippingCost: 5.2,
        problemSeverity: 4,
        demoPotential: 4,
        differentiation: 3,
        marketplaceFit: 4,
        repeatPurchase: 2,
        competitionLevel: 3,
        restrictionRisk: 1,
        fragility: 1,
        shippingRisk: 2,
        seasonality: 1,
        sourcingComplexity: 2
      }
    ]
  });

  const rendered = formatHumanReport(report, { top: 1 });

  assert.match(rendered, /Ecommerce Selection Report/);
  assert.match(rendered, /Portable Pet Hair Remover/);
  assert.match(rendered, /Summary: launch-now|Summary: launch-now 1|Summary: launch-now 0, validate 1/);
});
