// Correlation and the two least-squares regression lines.

// Means, variances and covariance of paired data (denominator n: the n cancels in every ratio below).
function pairedMoments(xs, ys) {
  const n = xs.length;
  const meanX = xs.reduce((sum, x) => sum + x, 0) / n;
  const meanY = ys.reduce((sum, y) => sum + y, 0) / n;
  let varianceX = 0;
  let varianceY = 0;
  let covariance = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    varianceX += dx * dx;
    varianceY += dy * dy;
    covariance += dx * dy;
  }
  return {
    n,
    meanX,
    meanY,
    varianceX: varianceX / n,
    varianceY: varianceY / n,
    covariance: covariance / n,
  };
}

// Pearson correlation r = Cov(X, Y) / (σ_X σ_Y).
function correlation(m) {
  return m.covariance / Math.sqrt(m.varianceX * m.varianceY);
}

// Least squares: the a, b that minimize Σ (y_i − a − b x_i)² are
// b = Cov(X, Y) / Var(X) and a = ȳ − b x̄ (regression of Y on X).
function regressionYonX(m) {
  const slope = m.covariance / m.varianceX;
  return { slope, intercept: m.meanY - slope * m.meanX };
}

// The same with the roles exchanged: x = a' + b' y, with b' = Cov(X, Y) / Var(Y) (regression of X on Y).
function regressionXonY(m) {
  const slope = m.covariance / m.varianceY;
  return { slope, intercept: m.meanX - slope * m.meanY };
}

// Everything the page shows, including the check r = ±√(b · b').
function analyze(xs, ys) {
  const moments = pairedMoments(xs, ys);
  const r = correlation(moments);
  const yOnX = regressionYonX(moments);
  const xOnY = regressionXonY(moments);
  const product = yOnX.slope * xOnY.slope;
  const geometricMean = Math.sign(yOnX.slope) * Math.sqrt(product);
  let residualSquares = 0;
  for (let i = 0; i < xs.length; i++) {
    residualSquares += (ys[i] - yOnX.intercept - yOnX.slope * xs[i]) ** 2;
  }
  return {
    moments,
    r,
    yOnX,
    xOnY,
    product,
    geometricMean,
    explained: 1 - residualSquares / (moments.n * moments.varianceY),
  };
}
