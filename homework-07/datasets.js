// Bivariate datasets (X, F) as lists of raw observations: the contingency table is built from them.

// Draws an index with the given probabilities.
function drawIndex(random, probabilities) {
  let u = random();
  for (let i = 0; i < probabilities.length - 1; i++) {
    u -= probabilities[i];
    if (u < 0) {
      return i;
    }
  }
  return probabilities.length - 1;
}

// n simulated records: X from its marginal law, then F from the law of F given X.
function simulateRecords(n, xLabels, xProbabilities, fLabels, fGivenX, seed) {
  const random = createRandom(seed);
  const records = [];
  for (let k = 0; k < n; k++) {
    const x = drawIndex(random, xProbabilities);
    const f = drawIndex(random, fGivenX[x]);
    records.push([xLabels[x], fLabels[f]]);
  }
  return records;
}

// Expands a published table of counts into one record per observation.
function recordsFromCounts(xLabels, fLabels, counts) {
  const records = [];
  counts.forEach((row, i) => {
    row.forEach((count, j) => {
      for (let k = 0; k < count; k++) {
        records.push([xLabels[i], fLabels[j]]);
      }
    });
  });
  return records;
}

const ATTACK_VECTORS = ["Phishing", "Brute force", "Exploit", "Malware"];
const OUTCOMES = ["Blocked", "Detected late", "Breach"];

// UC Berkeley graduate admissions, fall 1973 (Bickel, Hammel and O'Connell, Science, 1975):
// admitted and rejected applicants by gender, for all six departments and for department A.
const BERKELEY_ALL = [
  [1198, 1493],
  [557, 1278],
];
const BERKELEY_DEPARTMENT_A = [
  [512, 313],
  [89, 19],
];

const DATASETS = {
  attacks: {
    label: "Attack vector × outcome (simulated, dependent)",
    records: () =>
      simulateRecords(
        600,
        ATTACK_VECTORS,
        [0.35, 0.25, 0.2, 0.2],
        OUTCOMES,
        [
          [0.55, 0.25, 0.2],
          [0.8, 0.15, 0.05],
          [0.45, 0.3, 0.25],
          [0.6, 0.25, 0.15],
        ],
        2026,
      ),
  },
  weekdays: {
    label: "Weekday × outcome (simulated, independent)",
    records: () =>
      simulateRecords(
        600,
        ["Mon–Tue", "Wed–Thu", "Friday", "Weekend"],
        [0.3, 0.3, 0.2, 0.2],
        OUTCOMES,
        [
          [0.6, 0.25, 0.15],
          [0.6, 0.25, 0.15],
          [0.6, 0.25, 0.15],
          [0.6, 0.25, 0.15],
        ],
        2026,
      ),
  },
  berkeley: {
    label: "UC Berkeley admissions 1973, all departments (real)",
    records: () => recordsFromCounts(["Men", "Women"], ["Admitted", "Rejected"], BERKELEY_ALL),
  },
  berkeleyA: {
    label: "UC Berkeley admissions 1973, department A (real)",
    records: () =>
      recordsFromCounts(["Men", "Women"], ["Admitted", "Rejected"], BERKELEY_DEPARTMENT_A),
  },
};

// Custom data: one observation per line, "x, f" (comma, semicolon or tab separated).
function parseRecords(text) {
  return text
    .split("\n")
    .map((line) => line.split(/[,;\t]/).map((part) => part.trim()))
    .filter((parts) => parts.length >= 2 && parts[0] !== "" && parts[1] !== "")
    .map((parts) => [parts[0], parts[1]]);
}
