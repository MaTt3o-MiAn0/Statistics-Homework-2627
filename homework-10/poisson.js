// Ex. 1: simulation of a Poisson process and its theoretical distributions.

// Exponential draw with rate λ by inversion: if U is uniform on (0, 1], −ln(U)/λ ~ Exp(λ).
function exponentialSample(random, rate) {
  return -Math.log(1 - random()) / rate;
}

// Arrival times S_1 < S_2 < ... in [0, horizon]: partial sums of independent Exp(λ) interarrival times.
function simulateArrivals(rate, horizon, random) {
  const arrivals = [];
  let time = exponentialSample(random, rate);
  while (time <= horizon) {
    arrivals.push(time);
    time += exponentialSample(random, rate);
  }
  return arrivals;
}

// Many independent replications. Each one runs until it has at least k arrivals and has passed the horizon:
// - the first k interarrival times are recorded (all of them, so no gap is cut by the end of the window);
// - the k-th arrival time S_k;
// - the count N(horizon).
function replicate(rate, horizon, k, replications, seed) {
  const random = createRandom(seed);
  const interarrivals = [];
  const kthArrivals = [];
  const counts = [];
  for (let r = 0; r < replications; r++) {
    const arrivals = [];
    let time = 0;
    while (arrivals.length < k || time <= horizon) {
      time += exponentialSample(random, rate);
      arrivals.push(time);
    }
    for (let i = 0; i < k; i++) {
      interarrivals.push(i === 0 ? arrivals[0] : arrivals[i] - arrivals[i - 1]);
    }
    kthArrivals.push(arrivals[k - 1]);
    counts.push(arrivals.filter((arrival) => arrival <= horizon).length);
  }
  return { interarrivals, kthArrivals, counts };
}

// The pitfall avoided above: collecting only the gaps that end inside [0, horizon] drops the last,
// longer-than-average gaps, so their average is below 1/λ. Used on the page to show the bias.
function windowedGaps(rate, horizon, replications, seed) {
  const random = createRandom(seed);
  const gaps = [];
  for (let r = 0; r < replications; r++) {
    const arrivals = simulateArrivals(rate, horizon, random);
    arrivals.forEach((time, i) => gaps.push(i === 0 ? time : time - arrivals[i - 1]));
  }
  return gaps;
}

function factorial(n) {
  let product = 1;
  for (let i = 2; i <= n; i++) {
    product *= i;
  }
  return product;
}

// Exponential law of the interarrival times.
const exponentialDensity = (x, rate) => (x < 0 ? 0 : rate * Math.exp(-rate * x));
const exponentialCdf = (x, rate) => (x < 0 ? 0 : 1 - Math.exp(-rate * x));

// Gamma(k, λ) (Erlang) law of the k-th arrival time.
function erlangDensity(x, k, rate) {
  if (x < 0) {
    return 0;
  }
  return (rate * Math.exp(-rate * x) * (rate * x) ** (k - 1)) / factorial(k - 1);
}

// P(S_k ≤ x) = P(N(x) ≥ k) = 1 − Σ_{j<k} e^{−λx} (λx)^j / j!
function erlangCdf(x, k, rate) {
  if (x <= 0) {
    return 0;
  }
  let below = 0;
  for (let j = 0; j < k; j++) {
    below += poissonProbability(j, rate * x);
  }
  return 1 - below;
}

// P(N = j) for N ~ Poisson(mean).
function poissonProbability(j, meanCount) {
  return (Math.exp(-meanCount) * meanCount ** j) / factorial(j);
}

// Kolmogorov–Smirnov distance between the empirical distribution of the values and a cdf.
function kolmogorovDistanceTo(values, cdf) {
  const sorted = Float64Array.from(values).sort();
  const count = sorted.length;
  let distance = 0;
  for (let i = 0; i < count; i++) {
    const theoretical = cdf(sorted[i]);
    distance = Math.max(
      distance,
      Math.abs((i + 1) / count - theoretical),
      Math.abs(i / count - theoretical),
    );
  }
  return distance;
}
