# ecommerce-skills-ecommerce-selection

Standalone ecommerce product-selection CLI inspired by [nexscope-ai/eCommerce-Skills](https://github.com/nexscope-ai/eCommerce-Skills).

This repository narrows the scope to one useful operator task: score product candidates, rank a shortlist, and reject weak launches before sourcing, listing, and ad work start.

## What It Does

- reads a local JSON file with ecommerce product candidates
- calculates unit economics from `sellPrice`, `productCost`, and `shippingCost`
- scores each candidate against a practical first-pass rubric
- returns a ranked shortlist with strengths, risks, and hard reject reasons

## Why This Repo Is Different

The upstream project is the inspiration, not the runtime base.

This repository is:
- a standalone CLI
- deterministic and local-first
- designed for founder-operators who want a quick shortlist instead of a full research stack

## Quick Start

```bash
npm install
node src/cli.js score --input ./examples/sample-candidates.json
```

Write a JSON report:

```bash
node src/cli.js score \
  --input ./examples/sample-candidates.json \
  --top 2 \
  --write-report ./examples/sample-report.json
```

Print JSON to stdout:

```bash
node src/cli.js score --input ./examples/sample-candidates.json --json
```

## Input Format

```json
{
  "market": "TikTok Shop UK",
  "currency": "GBP",
  "candidates": [
    {
      "name": "Silicone Bottle Brush Set",
      "sellPrice": 19.99,
      "productCost": 4.2,
      "shippingCost": 2.5,
      "problemSeverity": 4,
      "demoPotential": 5,
      "differentiation": 4,
      "marketplaceFit": 4,
      "repeatPurchase": 3,
      "competitionLevel": 2,
      "restrictionRisk": 1,
      "fragility": 1,
      "shippingRisk": 2,
      "seasonality": 1,
      "sourcingComplexity": 2
    }
  ]
}
```

Ratings use a `1-5` scale:
- for upside fields, `5` is best
- for risk fields such as `competitionLevel` or `restrictionRisk`, `1` is best

## Decision Output

- `launch-now`: strong shortlist candidate with no hard blockers
- `validate-with-small-batch`: worth testing with a smaller first order
- `watchlist`: keep it on file, but do not prioritize yet
- `reject`: unit economics or compliance profile are not good enough

## Validation

```bash
npm test
```

## Extra Docs

- `docs/scoring-model.md`: weights, thresholds, and blockers
- `UPSTREAM.md`: inspiration and attribution notes

## License

MIT
