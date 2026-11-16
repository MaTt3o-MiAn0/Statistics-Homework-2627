// Contingency table, frequencies and the chi-squared test of independence.

// Distinct values in order of first appearance.
function distinctValues(values) {
  return [...new Set(values)];
}

// Counts n_ij of the pairs (x_i, f_j), with row totals, column totals and the total n.
function buildTable(records) {
  const rows = distinctValues(records.map((record) => record[0]));
  const columns = distinctValues(records.map((record) => record[1]));
  const counts = rows.map(() => new Array(columns.length).fill(0));
  for (const [x, f] of records) {
    counts[rows.indexOf(x)][columns.indexOf(f)]++;
  }
  const rowTotals = counts.map((row) => row.reduce((sum, count) => sum + count, 0));
  const columnTotals = columns.map((column, j) => counts.reduce((sum, row) => sum + row[j], 0));
  return { rows, columns, counts, rowTotals, columnTotals, total: records.length };
}

// Marginal relative frequencies of X (rows) and F (columns).
function marginalFrequencies(table) {
  return {
    rows: table.rowTotals.map((count) => count / table.total),
    columns: table.columnTotals.map((count) => count / table.total),
  };
}

// Conditional frequencies of F given each value of X: n_ij / n_i.
function conditionalOnRows(table) {
  return table.counts.map((row, i) => row.map((count) => count / table.rowTotals[i]));
}

// Conditional frequencies of X given each value of F: n_ij / n_.j.
function conditionalOnColumns(table) {
  return table.counts.map((row) => row.map((count, j) => count / table.columnTotals[j]));
}

// Expected counts if X and F were independent: E_ij = n_i. · n_.j / n.
function expectedCounts(table) {
  return table.rowTotals.map((rowTotal) =>
    table.columnTotals.map((columnTotal) => (rowTotal * columnTotal) / table.total),
  );
}

// 5% critical values of the chi-squared distribution for 1 to 30 degrees of freedom.
const CHI_SQUARED_CRITICAL_5 = [
  3.841, 5.991, 7.815, 9.488, 11.07, 12.592, 14.067, 15.507, 16.919, 18.307, 19.675, 21.026, 22.362,
  23.685, 24.996, 26.296, 27.587, 28.869, 30.144, 31.41, 32.671, 33.924, 35.172, 36.415, 37.652,
  38.885, 40.113, 41.337, 42.557, 43.773,
];

// Pearson's chi-squared test: statistic, degrees of freedom, standardized residuals,
// the 5% critical value, Cramér's V (strength of association, 0 to 1) and the smallest expected count.
function chiSquaredTest(table) {
  const expected = expectedCounts(table);
  let statistic = 0;
  const residuals = table.counts.map((row, i) =>
    row.map((observed, j) => {
      statistic += (observed - expected[i][j]) ** 2 / expected[i][j];
      return (observed - expected[i][j]) / Math.sqrt(expected[i][j]);
    }),
  );
  const degreesOfFreedom = (table.rows.length - 1) * (table.columns.length - 1);
  const smallerSide = Math.min(table.rows.length, table.columns.length) - 1;
  return {
    expected,
    residuals,
    statistic,
    degreesOfFreedom,
    critical: CHI_SQUARED_CRITICAL_5[degreesOfFreedom - 1] ?? null,
    cramersV: Math.sqrt(statistic / (table.total * smallerSide)),
    smallestExpected: Math.min(...expected.flat()),
  };
}
