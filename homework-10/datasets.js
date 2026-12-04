// Paired datasets (x, y) for Ex. 2. Simulated ones use a fixed seed.

// y = a + b x + c x² + noise, for n values of x evenly spread in [from, to].
function quadraticData(n, from, to, coefficients, noise, seed) {
  const random = createRandom(seed);
  const xs = [];
  const ys = [];
  for (let i = 0; i < n; i++) {
    const x = from + ((to - from) * i) / (n - 1);
    xs.push(x);
    ys.push(
      coefficients[0] +
        coefficients[1] * x +
        coefficients[2] * x * x +
        noise * normalSample(random),
    );
  }
  return { xs, ys };
}

const ANSCOMBE_X = [10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5];

const DATASETS = {
  latency: {
    label: "Server load × response time (simulated, curved)",
    data: () => quadraticData(60, 10, 95, [40, -0.5, 0.03], 12, 2026),
  },
  symmetric: {
    label: "Symmetric parabola y = x² + noise (simulated, r ≈ 0)",
    data: () => quadraticData(60, -3, 3, [0, 0, 1], 0.8, 2026),
  },
  linear: {
    label: "Straight line y = 2 + 0.8x + noise (simulated)",
    data: () => quadraticData(60, 0, 10, [2, 0.8, 0], 1.5, 2026),
  },
  anscombe1: {
    label: "Anscombe I (real, linear)",
    data: () => ({
      xs: ANSCOMBE_X,
      ys: [8.04, 6.95, 7.58, 8.81, 8.33, 9.96, 7.24, 4.26, 10.84, 4.82, 5.68],
    }),
  },
  anscombe2: {
    label: "Anscombe II (real, curved)",
    data: () => ({
      xs: ANSCOMBE_X,
      ys: [9.14, 8.14, 8.74, 8.77, 9.26, 8.1, 6.13, 3.1, 9.13, 7.26, 4.74],
    }),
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
