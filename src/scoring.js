const fs = require('fs');

const DIMENSION_WEIGHTS = {
  economics: 20,
  problemSeverity: 12,
  demoPotential: 10,
  differentiation: 12,
  marketplaceFit: 10,
  repeatPurchase: 8,
  competitionHeadroom: 8,
  complianceHeadroom: 12,
  logisticsHeadroom: 4,
  seasonalityHeadroom: 2,
  sourcingEase: 2
};

function clamp(value, minimum, maximum) {
  return Math.min(Math.max(value, minimum), maximum);
}

function toNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function normalizeRating(value, fallback = 3) {
  return clamp(toNumber(value, fallback), 1, 5);
}

function invertRating(value) {
  return 6 - normalizeRating(value, 3);
}

function average(values) {
  if (values.length === 0) {
    return 0;
  }

  const total = values.reduce((sum, value) => sum + value, 0);
  return total / values.length;
}

function round(value, decimals = 1) {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function scoreMarginPct(marginPct) {
  if (marginPct >= 60) {
    return 5;
  }
  if (marginPct >= 50) {
    return 4;
  }
  if (marginPct >= 40) {
    return 3;
  }
  if (marginPct >= 30) {
    return 2;
  }
  return 1;
}

function calculateUnitEconomics(candidate) {
  const sellPrice = toNumber(candidate.sellPrice);
  const productCost = toNumber(candidate.productCost);
  const shippingCost = toNumber(candidate.shippingCost);
  const unitMargin = sellPrice - productCost - shippingCost;
  const marginPct = sellPrice > 0
    ? (unitMargin / sellPrice) * 100
    : 0;

  return {
    sellPrice: round(sellPrice, 2),
    productCost: round(productCost, 2),
    shippingCost: round(shippingCost, 2),
    unitMargin: round(unitMargin, 2),
    marginPct: round(marginPct, 1)
  };
}

function buildDimensionScores(candidate, economics) {
  const shippingRisk = candidate.shippingRisk === undefined
    ? candidate.fragility
    : candidate.shippingRisk;

  return {
    economics: candidate.marginScore === undefined
      ? scoreMarginPct(economics.marginPct)
      : normalizeRating(candidate.marginScore, 3),
    problemSeverity: normalizeRating(candidate.problemSeverity, 3),
    demoPotential: normalizeRating(candidate.demoPotential, 3),
    differentiation: normalizeRating(candidate.differentiation, 3),
    marketplaceFit: normalizeRating(candidate.marketplaceFit, 3),
    repeatPurchase: normalizeRating(candidate.repeatPurchase, 2),
    competitionHeadroom: invertRating(candidate.competitionLevel === undefined ? 3 : candidate.competitionLevel),
    complianceHeadroom: invertRating(candidate.restrictionRisk === undefined ? 2 : candidate.restrictionRisk),
    logisticsHeadroom: average([
      invertRating(candidate.fragility === undefined ? 2 : candidate.fragility),
      invertRating(shippingRisk === undefined ? 2 : shippingRisk)
    ]),
    seasonalityHeadroom: invertRating(candidate.seasonality === undefined ? 2 : candidate.seasonality),
    sourcingEase: invertRating(candidate.sourcingComplexity === undefined ? 2 : candidate.sourcingComplexity)
  };
}

function weightedScore(dimensionScores) {
  const total = Object.entries(DIMENSION_WEIGHTS).reduce((sum, [key, weight]) => {
    return sum + ((dimensionScores[key] / 5) * weight);
  }, 0);

  return round(total, 1);
}

function buildPositives(candidate, economics, dimensionScores) {
  const positives = [];

  if (economics.marginPct >= 50) {
    positives.push(`healthy margin at ${economics.marginPct}%`);
  }
  if (dimensionScores.problemSeverity >= 4) {
    positives.push('clear customer pain point');
  }
  if (dimensionScores.demoPotential >= 4) {
    positives.push('strong short-video demo potential');
  }
  if (dimensionScores.differentiation >= 4) {
    positives.push('room for meaningful positioning');
  }
  if (dimensionScores.marketplaceFit >= 4) {
    positives.push('good marketplace fit');
  }
  if (dimensionScores.repeatPurchase >= 4) {
    positives.push('repeat-purchase upside');
  }

  if (positives.length === 0 && candidate.notes) {
    positives.push(candidate.notes);
  }

  return positives;
}

function buildWatchouts(candidate, economics, dimensionScores) {
  const watchouts = [];

  if (economics.marginPct < 40) {
    watchouts.push(`margin is thin at ${economics.marginPct}%`);
  }
  if (dimensionScores.competitionHeadroom <= 2.5) {
    watchouts.push('crowded competitive lane');
  }
  if (dimensionScores.complianceHeadroom <= 2.5) {
    watchouts.push('higher compliance or restriction risk');
  }
  if (dimensionScores.logisticsHeadroom <= 2.5) {
    watchouts.push('shipping or fragility risk');
  }
  if (dimensionScores.seasonalityHeadroom <= 2.5) {
    watchouts.push('more seasonal than evergreen');
  }
  if (dimensionScores.sourcingEase <= 2.5) {
    watchouts.push('supplier or sourcing complexity');
  }

  return watchouts;
}

function buildBlockers(candidate, economics) {
  const blockers = [];

  if (economics.sellPrice <= 0) {
    blockers.push('sellPrice must be greater than zero');
  }
  if (economics.unitMargin <= 0) {
    blockers.push('unit economics are negative');
  }
  if (economics.marginPct < 20) {
    blockers.push('margin is too low for paid acquisition experiments');
  }
  if (normalizeRating(candidate.restrictionRisk, 2) >= 5) {
    blockers.push('restriction risk is too high for a first-pass launch');
  }

  return blockers;
}

function decide(score, blockers) {
  if (blockers.length > 0) {
    return 'reject';
  }
  if (score >= 80) {
    return 'launch-now';
  }
  if (score >= 65) {
    return 'validate-with-small-batch';
  }
  if (score >= 50) {
    return 'watchlist';
  }
  return 'reject';
}

function evaluateCandidate(candidate, context = {}) {
  if (!candidate || typeof candidate !== 'object') {
    throw new Error('Each candidate must be an object.');
  }

  const economics = calculateUnitEconomics(candidate);
  const dimensionScores = buildDimensionScores(candidate, economics);
  const score = weightedScore(dimensionScores);
  const blockers = buildBlockers(candidate, economics);
  const positives = buildPositives(candidate, economics, dimensionScores);
  const watchouts = buildWatchouts(candidate, economics, dimensionScores);
  const decision = decide(score, blockers);

  return {
    name: candidate.name || 'Unnamed candidate',
    market: context.market || 'Unspecified market',
    currency: context.currency || 'USD',
    category: candidate.category || 'general',
    score,
    decision,
    economics,
    ratings: {
      problemSeverity: normalizeRating(candidate.problemSeverity, 3),
      demoPotential: normalizeRating(candidate.demoPotential, 3),
      differentiation: normalizeRating(candidate.differentiation, 3),
      marketplaceFit: normalizeRating(candidate.marketplaceFit, 3),
      repeatPurchase: normalizeRating(candidate.repeatPurchase, 2),
      competitionLevel: normalizeRating(candidate.competitionLevel, 3),
      restrictionRisk: normalizeRating(candidate.restrictionRisk, 2),
      fragility: normalizeRating(candidate.fragility, 2),
      shippingRisk: normalizeRating(candidate.shippingRisk === undefined ? candidate.fragility : candidate.shippingRisk, 2),
      seasonality: normalizeRating(candidate.seasonality, 2),
      sourcingComplexity: normalizeRating(candidate.sourcingComplexity, 2)
    },
    dimensionScores: Object.fromEntries(
      Object.entries(dimensionScores).map(([key, value]) => [key, round(value, 1)])
    ),
    positives,
    watchouts,
    blockers,
    notes: candidate.notes || ''
  };
}

function normalizeScenario(input) {
  if (Array.isArray(input)) {
    return {
      market: 'Unspecified market',
      currency: 'USD',
      candidates: input
    };
  }

  if (!input || typeof input !== 'object') {
    throw new Error('Input must be an object or an array of candidates.');
  }

  if (!Array.isArray(input.candidates)) {
    throw new Error('Input must include a candidates array.');
  }

  return {
    market: input.market || 'Unspecified market',
    currency: input.currency || 'USD',
    candidates: input.candidates
  };
}

function summarize(results) {
  return results.reduce((summary, result) => {
    if (result.decision === 'launch-now') {
      summary.launchNow += 1;
    } else if (result.decision === 'validate-with-small-batch') {
      summary.validateWithSmallBatch += 1;
    } else if (result.decision === 'watchlist') {
      summary.watchlist += 1;
    } else {
      summary.reject += 1;
    }
    return summary;
  }, {
    launchNow: 0,
    validateWithSmallBatch: 0,
    watchlist: 0,
    reject: 0
  });
}

function rankScenario(input) {
  const scenario = normalizeScenario(input);

  const results = scenario.candidates.map((candidate) => {
    return evaluateCandidate(candidate, {
      market: scenario.market,
      currency: scenario.currency
    });
  }).sort((left, right) => {
    if (right.score !== left.score) {
      return right.score - left.score;
    }

    return left.name.localeCompare(right.name);
  });

  return {
    generatedAt: new Date().toISOString(),
    market: scenario.market,
    currency: scenario.currency,
    candidateCount: results.length,
    summary: summarize(results),
    results
  };
}

function formatCurrency(amount, currency) {
  return `${currency} ${round(amount, 2).toFixed(2)}`;
}

function formatHumanReport(report, options = {}) {
  const top = options.top === undefined ? report.results.length : Math.max(0, Number(options.top));
  const minScore = options.minScore === undefined ? 0 : Number(options.minScore);
  const visible = report.results
    .filter((result) => result.score >= minScore)
    .slice(0, top);

  const lines = [
    'Ecommerce Selection Report',
    `Market: ${report.market}`,
    `Candidates: ${report.candidateCount}`,
    `Summary: launch-now ${report.summary.launchNow}, validate ${report.summary.validateWithSmallBatch}, watchlist ${report.summary.watchlist}, reject ${report.summary.reject}`,
    ''
  ];

  if (visible.length === 0) {
    lines.push('No candidates matched the selected filters.');
    return `${lines.join('\n')}\n`;
  }

  visible.forEach((result, index) => {
    lines.push(`${index + 1}. ${result.name} | ${result.score.toFixed(1)} | ${result.decision}`);
    lines.push(`   Unit economics: sell ${formatCurrency(result.economics.sellPrice, report.currency)}, product ${formatCurrency(result.economics.productCost, report.currency)}, shipping ${formatCurrency(result.economics.shippingCost, report.currency)}, margin ${result.economics.marginPct}%`);
    lines.push(`   Strengths: ${result.positives.length > 0 ? result.positives.join('; ') : 'none'}`);
    lines.push(`   Risks: ${result.watchouts.length > 0 ? result.watchouts.join('; ') : 'none'}`);

    if (result.blockers.length > 0) {
      lines.push(`   Blockers: ${result.blockers.join('; ')}`);
    }

    if (result.notes) {
      lines.push(`   Notes: ${result.notes}`);
    }

    lines.push('');
  });

  return `${lines.join('\n')}\n`;
}

function loadJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function writeJson(filePath, value) {
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`);
}

module.exports = {
  DIMENSION_WEIGHTS,
  buildDimensionScores,
  calculateUnitEconomics,
  evaluateCandidate,
  formatHumanReport,
  loadJson,
  normalizeScenario,
  rankScenario,
  scoreMarginPct,
  weightedScore,
  writeJson
};
