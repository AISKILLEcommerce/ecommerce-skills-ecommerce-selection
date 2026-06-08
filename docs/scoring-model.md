# Scoring Model

`ecommerce-skills-ecommerce-selection` uses a narrow first-pass rubric for founder-operators who need to reject weak products early.

## Dimensions

- `economics` 20: margin quality after product cost and shipping
- `problemSeverity` 12: whether the product solves a clear pain point
- `demoPotential` 10: how easy it is to show value in a short video or static creative
- `differentiation` 12: whether the offer can be positioned beyond commodity pricing
- `marketplaceFit` 10: fit for the target channel and listing format
- `repeatPurchase` 8: reorder or bundle upside
- `competitionHeadroom` 8: lower saturation scores better
- `complianceHeadroom` 12: lower restriction risk scores better
- `logisticsHeadroom` 4: lower fragility and shipping risk score better
- `seasonalityHeadroom` 2: evergreen demand scores better
- `sourcingEase` 2: lower sourcing complexity scores better

## Decision Thresholds

- `launch-now`: score `>= 80` and no blockers
- `validate-with-small-batch`: score `>= 65`
- `watchlist`: score `>= 50`
- `reject`: blockers present or score below `50`

## Hard Blockers

- negative unit economics
- margin below `20%`
- restriction risk at `5/5`

This is intentionally a practical shortlist tool, not a full market-research engine.
