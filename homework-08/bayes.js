// Part 2: Bayes' theorem for a detection alarm, and Bayesian estimation of a probability on a grid.

// Posterior probability of an attack given the alarm, and given no alarm:
// P(A | alarm) = P(alarm | A) P(A) / P(alarm), with P(alarm) by the law of total probability.
function alarmPosterior(prior, sensitivity, falsePositiveRate) {
  const alarm = sensitivity * prior + falsePositiveRate * (1 - prior);
  const silence = 1 - alarm;
  return {
    alarm,
    attackGivenAlarm: (sensitivity * prior) / alarm,
    attackGivenSilence: ((1 - sensitivity) * prior) / silence,
  };
}

// Grid of values of p in (0, 1), used to represent densities numerically.
const GRID_SIZE = 1000;
const GRID = Array.from({ length: GRID_SIZE }, (value, i) => (i + 0.5) / GRID_SIZE);

// Scales grid values so that they integrate to 1.
function normalize(values) {
  const total = values.reduce((sum, value) => sum + value, 0) / GRID_SIZE;
  return values.map((value) => value / total);
}

// Beta(a, b) prior density on the grid (in logarithms, so that large exponents do not overflow).
function betaPrior(a, b) {
  const logs = GRID.map((p) => (a - 1) * Math.log(p) + (b - 1) * Math.log(1 - p));
  return normalize(fromLogs(logs));
}

// Binomial likelihood of k successes in n trials, as a function of p (scaled to integrate to 1 for the chart).
function binomialLikelihood(k, n) {
  const logs = GRID.map((p) => k * Math.log(p) + (n - k) * Math.log(1 - p));
  return normalize(fromLogs(logs));
}

function fromLogs(logs) {
  const highest = Math.max(...logs);
  return logs.map((value) => Math.exp(value - highest));
}

// Bayes' theorem on the grid: posterior ∝ prior × likelihood.
function gridPosterior(prior, likelihood) {
  return normalize(prior.map((value, i) => value * likelihood[i]));
}

// Mean and central 95% interval of a density on the grid.
function summarize(density) {
  let meanValue = 0;
  for (let i = 0; i < GRID_SIZE; i++) {
    meanValue += (GRID[i] * density[i]) / GRID_SIZE;
  }
  const quantile = (level) => {
    let cumulative = 0;
    for (let i = 0; i < GRID_SIZE; i++) {
      cumulative += density[i] / GRID_SIZE;
      if (cumulative >= level) {
        return GRID[i];
      }
    }
    return GRID[GRID_SIZE - 1];
  };
  return { mean: meanValue, low: quantile(0.025), high: quantile(0.975) };
}

// A fixed sequence of clicks (1) and no clicks (0) with true click probability `truth`.
function simulateClicks(count, truth, seed) {
  const random = createRandom(seed);
  return Array.from({ length: count }, () => (random() < truth ? 1 : 0));
}

const PRIORS = {
  flat: { label: "Flat Beta(1, 1)", a: 1, b: 1 },
  informed: { label: "Informed Beta(3, 17), mean 0.15", a: 3, b: 17 },
  wrong: { label: "Wrong Beta(16, 4), mean 0.80", a: 16, b: 4 },
};
