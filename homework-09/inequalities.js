// 1.B: Cauchy–Schwarz and Hölder inequalities, checked on the deviation vectors of a dataset.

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

// Deviations from the mean: with them, x·y = n σ_xy and ‖x‖ = √n σ_x.
function deviations(values) {
  const average = values.reduce((sum, value) => sum + value, 0) / values.length;
  return values.map((value) => value - average);
}

// Both inequalities for the centered data: Cauchy–Schwarz (p = q = 2) and Hölder with 1/p + 1/q = 1.
function checkInequalities(xs, ys, p) {
  const u = deviations(xs);
  const v = deviations(ys);
  const q = p / (p - 1);
  const product = Math.abs(dot(u, v));
  const cauchySchwarzBound = pNorm(u, 2) * pNorm(v, 2);
  return {
    product,
    cauchySchwarzBound,
    cosine: dot(u, v) / cauchySchwarzBound,
    p,
    q,
    holderBound: pNorm(u, p) * pNorm(v, q),
  };
}
