// Paired datasets (x, y) for the page. Simulated ones use a fixed seed.

// n pairs from a bivariate normal with correlation rho, then rescaled to the given means and spreads.
function bivariateNormal(n, rho, seed, scale) {
  const random = createRandom(seed);
  const xs = [];
  const ys = [];
  for (let i = 0; i < n; i++) {
    const z1 = normalSample(random);
    const z2 = normalSample(random);
    xs.push(scale.meanX + scale.sdX * z1);
    ys.push(scale.meanY + scale.sdY * (rho * z1 + Math.sqrt(1 - rho * rho) * z2));
  }
  return { xs, ys };
}

// Anscombe's quartet (Anscombe, The American Statistician, 1973): four datasets with
// the same means, variances, correlation and regression line, but very different shapes.
const ANSCOMBE_X = [10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5];
const ANSCOMBE = {
  1: { xs: ANSCOMBE_X, ys: [8.04, 6.95, 7.58, 8.81, 8.33, 9.96, 7.24, 4.26, 10.84, 4.82, 5.68] },
  2: { xs: ANSCOMBE_X, ys: [9.14, 8.14, 8.74, 8.77, 9.26, 8.1, 6.13, 3.1, 9.13, 7.26, 4.74] },
  3: { xs: ANSCOMBE_X, ys: [7.46, 6.77, 12.74, 7.11, 7.81, 8.84, 6.08, 5.39, 8.15, 6.42, 5.73] },
  4: {
    xs: [8, 8, 8, 8, 8, 8, 8, 19, 8, 8, 8],
    ys: [6.58, 5.76, 7.71, 8.84, 8.47, 7.04, 5.25, 12.5, 5.56, 7.91, 6.89],
  },
};

const DATASETS = {
  servers: {
    label: "Open ports × detected vulnerabilities (simulated, r ≈ 0.7)",
    xName: "open ports",
    yName: "vulnerabilities",
    data: () => bivariateNormal(200, 0.7, 2026, { meanX: 20, sdX: 6, meanY: 12, sdY: 4 }),
  },
  anscombe1: {
    label: "Anscombe I (real, linear)",
    xName: "x",
    yName: "y",
    data: () => ANSCOMBE[1],
  },
  anscombe2: {
    label: "Anscombe II (real, curved)",
    xName: "x",
    yName: "y",
    data: () => ANSCOMBE[2],
  },
  anscombe3: {
    label: "Anscombe III (real, one outlier)",
    xName: "x",
    yName: "y",
    data: () => ANSCOMBE[3],
  },
  anscombe4: {
    label: "Anscombe IV (real, one leverage point)",
    xName: "x",
    yName: "y",
    data: () => ANSCOMBE[4],
  },
};

// Custom data: one pair per line, "x, y".
function parsePairs(text) {
  const xs = [];
  const ys = [];
  for (const line of text.split("\n")) {
    const parts = line
      .split(/[,;\t ]+/)
      .filter((part) => part !== "")
      .map(Number);
    if (parts.length >= 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
      xs.push(parts[0]);
      ys.push(parts[1]);
    }
  }
  return { xs, ys };
}
