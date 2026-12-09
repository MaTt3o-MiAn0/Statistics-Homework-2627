// Ex. 1.B: Cauchy–Schwarz and Hölder inequalities, checked on two vectors.

function dot(u, v) {
  let sum = 0;
  for (let i = 0; i < u.length; i++) {
    sum += u[i] * v[i];
  }
  return sum;
}

// ℓp norm: (Σ |u_i|^p)^(1/p).
function pNorm(u, p) {
  let sum = 0;
  for (const value of u) {
    sum += Math.abs(value) ** p;
  }
  return sum ** (1 / p);
}

// Deviations from the mean: with them, u·v = n σ_xy and ‖u‖ = √n σ_x.
function deviations(values) {
  const average = values.reduce((sum, value) => sum + value, 0) / values.length;
  return values.map((value) => value - average);
}

// Cauchy–Schwarz on the raw vectors and on the centered ones (where the ratio is r),
// and Hölder with exponents p and q = p / (p − 1).
function checkInequalities(x, y, p) {
  const u = deviations(x);
  const v = deviations(y);
  const q = p / (p - 1);
  return {
    raw: Math.abs(dot(x, y)) / (pNorm(x, 2) * pNorm(y, 2)),
    centered: dot(u, v) / (pNorm(u, 2) * pNorm(v, 2)),
    q,
    holderProduct: Math.abs(dot(x, y)),
    holderBound: pNorm(x, p) * pNorm(y, q),
  };
}

// Numbers separated by commas, semicolons or spaces.
function parseVector(text) {
  return text
    .split(/[,;\s]+/)
    .filter((part) => part !== "")
    .map(Number)
    .filter(Number.isFinite);
}
