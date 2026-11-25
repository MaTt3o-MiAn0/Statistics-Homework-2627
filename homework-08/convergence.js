// Part 1: examples that separate the modes of convergence, and the √n experiments.

// "Typewriter" sequence on Ω = [0, 1): n = 2^k + j with 0 ≤ j < 2^k, and X_n(ω) = 1 on [j/2^k, (j+1)/2^k).
// P(X_n = 1) = 2^-k → 0, so X_n → 0 in probability and in L², but every ω is hit once per block: no a.s. limit.
function typewriter(n, omega) {
  const k = Math.floor(Math.log2(n));
  const j = n - 2 ** k;
  return omega >= j / 2 ** k && omega < (j + 1) / 2 ** k ? 1 : 0;
}

// Growing spikes: X_n(ω) = n if ω < 1/n, else 0. For a fixed ω > 0, X_n(ω) = 0 once n > 1/ω (a.s. limit 0),
// P(X_n ≠ 0) = 1/n → 0, but E[X_n²] = n → ∞: no convergence in L².
function spike(n, omega) {
  return omega < 1 / n ? n : 0;
}

// Running means of Rademacher steps (μ = 0). For each n of `sizes`, two shares of the paths:
// - weak: |mean_n| > ε (the probability in the weak law);
// - strong: |mean_m| > ε for some m in [n, last size] (a truncated version of the event behind a.s. convergence).
function lawOfLargeNumbersModes(paths, sizes, epsilon, seed) {
  const random = createRandom(seed);
  const last = sizes[sizes.length - 1];
  const weak = new Array(sizes.length).fill(0);
  const strong = new Array(sizes.length).fill(0);
  const means = new Float64Array(last);
  for (let p = 0; p < paths; p++) {
    let total = 0;
    for (let n = 1; n <= last; n++) {
      total += random() < 0.5 ? 1 : -1;
      means[n - 1] = total / n;
    }
    // from the end backwards: is there a deviation at some m ≥ n?
    let deviatesLater = false;
    let s = sizes.length - 1;
    for (let n = last; n >= 1 && s >= 0; n--) {
      deviatesLater = deviatesLater || Math.abs(means[n - 1]) > epsilon;
      if (n === sizes[s]) {
        weak[s] += Math.abs(means[n - 1]) > epsilon ? 1 : 0;
        strong[s] += deviatesLater ? 1 : 0;
        s--;
      }
    }
  }
  return sizes.map((n, i) => ({ n, weak: weak[i] / paths, strong: strong[i] / paths }));
}

// Standard deviation of the sample mean of n equicorrelated variables:
// X_i = √ρ·W + √(1 − ρ)·Z_i, so Var(X_i) = 1 and Cov(X_i, X_j) = ρ.
// Var(mean) = (1 + (n − 1)ρ) / n: it falls like 1/n only when ρ = 0.
function spreadOfMean(n, rho, repetitions, seed) {
  const random = createRandom(seed);
  const means = new Float64Array(repetitions);
  for (let r = 0; r < repetitions; r++) {
    const common = normalSample(random);
    let total = 0;
    for (let i = 0; i < n; i++) {
      total += Math.sqrt(rho) * common + Math.sqrt(1 - rho) * normalSample(random);
    }
    means[r] = total / n;
  }
  return {
    simulated: standardDeviation(means),
    theory: Math.sqrt((1 + (n - 1) * rho) / n),
  };
}
