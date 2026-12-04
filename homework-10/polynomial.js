// Ex. 2: least-squares parabola y = a + b x + c x² and the coefficient of determination.

// Solves the linear system M · v = rhs by Gaussian elimination with partial pivoting.
function solveLinearSystem(matrix, rhs) {
  const size = rhs.length;
  const rows = matrix.map((row, i) => [...row, rhs[i]]);
  for (let column = 0; column < size; column++) {
    let pivot = column;
    for (let row = column + 1; row < size; row++) {
      if (Math.abs(rows[row][column]) > Math.abs(rows[pivot][column])) {
        pivot = row;
      }
    }
    [rows[column], rows[pivot]] = [rows[pivot], rows[column]];
    for (let row = column + 1; row < size; row++) {
      const factor = rows[row][column] / rows[column][column];
      for (let k = column; k <= size; k++) {
        rows[row][k] -= factor * rows[column][k];
      }
    }
  }
  const solution = new Array(size).fill(0);
  for (let row = size - 1; row >= 0; row--) {
    let rest = rows[row][size];
    for (let k = row + 1; k < size; k++) {
      rest -= rows[row][k] * solution[k];
    }
    solution[row] = rest / rows[row][row];
  }
  return solution;
}

// Least-squares polynomial of the given degree. Setting the partial derivatives of
// Σ (y_i − Σ_j β_j x_i^j)² to zero gives the normal equations Σ_j β_j Σ_i x_i^(j+l) = Σ_i y_i x_i^l.
// x is centered first, so that the powers stay small and the system well conditioned.
function fitPolynomial(xs, ys, degree) {
  const center = xs.reduce((sum, x) => sum + x, 0) / xs.length;
  const size = degree + 1;
  const matrix = Array.from({ length: size }, () => new Array(size).fill(0));
  const rhs = new Array(size).fill(0);
  xs.forEach((x, i) => {
    const powers = [1];
    for (let j = 1; j <= 2 * degree; j++) {
      powers.push(powers[j - 1] * (x - center));
    }
    for (let l = 0; l < size; l++) {
      rhs[l] += ys[i] * powers[l];
      for (let j = 0; j < size; j++) {
        matrix[l][j] += powers[j + l];
      }
    }
  });
  const centered = solveLinearSystem(matrix, rhs);
  return { center, centered, coefficients: uncenter(centered, center) };
}

// Coefficients in powers of x from coefficients in powers of (x − center), for degree ≤ 2.
function uncenter(centered, center) {
  const [p0, p1 = 0, p2 = 0] = centered;
  return [p0 - p1 * center + p2 * center * center, p1 - 2 * p2 * center, p2];
}

function predict(fit, x) {
  return fit.centered.reduce((sum, beta, j) => sum + beta * (x - fit.center) ** j, 0);
}

function pearson(first, second) {
  const n = first.length;
  const meanFirst = first.reduce((sum, value) => sum + value, 0) / n;
  const meanSecond = second.reduce((sum, value) => sum + value, 0) / n;
  let product = 0;
  let squaresFirst = 0;
  let squaresSecond = 0;
  for (let i = 0; i < n; i++) {
    product += (first[i] - meanFirst) * (second[i] - meanSecond);
    squaresFirst += (first[i] - meanFirst) ** 2;
    squaresSecond += (second[i] - meanSecond) ** 2;
  }
  return product / Math.sqrt(squaresFirst * squaresSecond);
}

// R² = 1 − SS_res / SS_tot, the adjusted R² (penalizes the number of coefficients p)
// and the squared correlation between the data and the fitted values.
function goodnessOfFit(xs, ys, fit, parameters) {
  const meanY = ys.reduce((sum, y) => sum + y, 0) / ys.length;
  const fitted = xs.map((x) => predict(fit, x));
  let residual = 0;
  let total = 0;
  ys.forEach((y, i) => {
    residual += (y - fitted[i]) ** 2;
    total += (y - meanY) ** 2;
  });
  const n = ys.length;
  const rSquared = 1 - residual / total;
  return {
    rSquared,
    adjusted: 1 - ((1 - rSquared) * (n - 1)) / (n - parameters),
    fittedCorrelationSquared: pearson(ys, fitted) ** 2,
  };
}

// Both fits and the comparison with the Pearson correlation of x and y.
function compareFits(xs, ys) {
  const line = fitPolynomial(xs, ys, 1);
  const parabola = fitPolynomial(xs, ys, 2);
  const r = pearson(xs, ys);
  return {
    r,
    line,
    parabola,
    lineFit: goodnessOfFit(xs, ys, line, 2),
    parabolaFit: goodnessOfFit(xs, ys, parabola, 3),
  };
}
