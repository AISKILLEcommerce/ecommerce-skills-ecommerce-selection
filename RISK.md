# Risk

## Mode

`independent-tool`

## Main Risks

- upstream change risk: `medium`
- compliance risk: `low`
- maintenance burden: `high`
- security risk: `medium`

## Mitigations

- `Keep scope narrow and avoid carrying unnecessary upstream behavior.`
- `Add tests and track the original inspiration manually before each release.`

## Review Trigger

Trigger human review if:
- upstream license changes
- upstream project becomes archived
- dependency footprint grows unexpectedly

