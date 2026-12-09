// Homework 10 page: Poisson process (Ex. 1) and parabolic regression (Ex. 2).
(function () {
  const element = (id) => document.getElementById(id);
  const format = (value) => formatNumber(value, 4);
  const fixed = (value) => value.toFixed(4);
  const state = {};

  function readNumber(id, fallback, min, max) {
    const value = Number(element(id).value);
    return Math.min(max, Math.max(min, Number.isFinite(value) && value !== 0 ? value : fallback));
  }

  function readProcessParameters() {
    return {
      rate: readNumber("rate", 2, 0.1, 20),
      horizon: readNumber("horizon", 10, 1, 100),
      k: Math.round(readNumber("k", 5, 1, 20)),
      replications: Math.round(readNumber("reps", 2000, 100, 10000)),
      seed: Math.floor(Number(element("seed").value)) || 2026,
    };
  }

  // ---------- Ex. 1: one trajectory ----------

  function showTrajectory(params) {
    const arrivals = simulateArrivals(params.rate, params.horizon, createRandom(params.seed + 1));
    const steps = [[0, 0]];
    arrivals.forEach((time, i) => {
      steps.push([time, i]);
      steps.push([time, i + 1]);
    });
    steps.push([params.horizon, arrivals.length]);
    const expectedEnd = params.rate * params.horizon;
    drawLinePlot(element("c-path"), {
      x0: 0,
      x1: params.horizon,
      y0: 0,
      y1: Math.max(arrivals.length, expectedEnd) * 1.15 + 1,
      xlabel: "time t",
      series: [
        { name: "N(t), one trajectory", color: cssColor("--accent"), pts: steps, line: true },
        {
          name: "E[N(t)] = λt",
          color: AMBER,
          pts: [
            [0, 0],
            [params.horizon, expectedEnd],
          ],
          line: true,
          dash: [6, 4],
        },
      ],
    });
    element("s-path").textContent =
      `${arrivals.length} arrivals in [0, ${params.horizon}] (expected λT = ${format(expectedEnd)}).`;
  }

  // ---------- Ex. 1: empirical against theoretical distributions ----------

  function momentsLine(values, theoryMean, theoryVariance, distance, critical) {
    const verdict = distance < critical ? "below" : "above";
    return (
      `Sample mean ${format(mean(values))} (theory ${format(theoryMean)}), sample variance ${format(variance(values))} ` +
      `(theory ${format(theoryVariance)}). Kolmogorov–Smirnov distance ${fixed(distance)}, ${verdict} the 5% critical value ${format(critical)}.`
    );
  }

  function showDistributions(params) {
    const { rate, horizon, k, replications, seed } = params;
    const data = replicate(rate, horizon, k, replications, seed);
    const critical = (count) => 1.36 / Math.sqrt(count);

    const gapDistance = kolmogorovDistanceTo(data.interarrivals, (x) => exponentialCdf(x, rate));
    drawDensityHistogram(element("c-gaps"), data.interarrivals, {
      low: 0,
      high: 5 / rate,
      bins: 40,
      density: (x) => exponentialDensity(x, rate),
      label: `${data.interarrivals.length} interarrival times, curve: Exp(λ = ${rate})`,
    });
    element("s-gaps").textContent = momentsLine(
      data.interarrivals,
      1 / rate,
      1 / rate ** 2,
      gapDistance,
      critical(data.interarrivals.length),
    );

    const arrivalDistance = kolmogorovDistanceTo(data.kthArrivals, (x) => erlangCdf(x, k, rate));
    drawDensityHistogram(element("c-arrival"), data.kthArrivals, {
      low: 0,
      high: (k + 5 * Math.sqrt(k)) / rate,
      bins: 40,
      density: (x) => erlangDensity(x, k, rate),
      label: `${data.kthArrivals.length} values of S${k}, curve: Gamma(${k}, λ = ${rate})`,
    });
    element("s-arrival").textContent = momentsLine(
      data.kthArrivals,
      k / rate,
      k / rate ** 2,
      arrivalDistance,
      critical(data.kthArrivals.length),
    );

    showCounts(data.counts, rate * horizon, horizon);
    const windowed = windowedGaps(rate, horizon, replications, seed);
    element("s-bias").textContent =
      `Here: gaps ending inside [0, ${horizon}] have average ${format(mean(windowed))}, ` +
      `the first ${k} gaps of every replication ${format(mean(data.interarrivals))}, against 1/λ = ${format(1 / rate)}.`;

    state.process = {
      params,
      gapMean: mean(data.interarrivals),
      gapDistance,
      arrivalMean: mean(data.kthArrivals),
      arrivalDistance,
      countMean: mean(data.counts),
      countVariance: variance(data.counts),
    };
    showSummary();
  }

  // Frequencies of N(T) against the Poisson(λT) probabilities.
  function showCounts(counts, meanCount, horizon) {
    const low = Math.max(0, Math.floor(meanCount - 4 * Math.sqrt(meanCount)));
    const high = Math.ceil(meanCount + 4 * Math.sqrt(meanCount));
    const empirical = [];
    const theory = [];
    for (let j = low; j <= high; j++) {
      empirical.push([j, counts.filter((count) => count === j).length / counts.length]);
      theory.push([j, poissonProbability(j, meanCount)]);
    }
    const peak = Math.max(
      ...empirical.map((point) => point[1]),
      ...theory.map((point) => point[1]),
    );
    drawLinePlot(element("c-counts"), {
      x0: low - 0.5,
      x1: high + 0.5,
      y0: 0,
      y1: peak * 1.2,
      xlabel: `number of arrivals N(${horizon})`,
      series: [
        {
          name: `Poisson(λT = ${format(meanCount)})`,
          color: cssColor("--ink"),
          pts: theory,
          line: true,
          dash: [6, 4],
        },
        { name: "Simulated frequency", color: cssColor("--accent"), pts: empirical, dots: true },
      ],
    });
    element("s-counts").textContent =
      `Sample mean ${format(mean(counts))} and sample variance ${format(variance(counts))}: for a Poisson law both equal λT = ${format(meanCount)}.`;
  }

  function runProcess() {
    const params = readProcessParameters();
    showTrajectory(params);
    showDistributions(params);
  }

  // ---------- Ex. 2: parabola against straight line ----------

  function currentData() {
    const choice = element("dataset").value;
    element("custom-box").hidden = choice !== "custom";
    if (choice === "custom") {
      return { label: "Custom data", ...parsePairs(element("custom").value) };
    }
    return { label: DATASETS[choice].label, ...DATASETS[choice].data() };
  }

  function paddedRange(values) {
    const low = Math.min(...values);
    const high = Math.max(...values);
    const margin = (high - low || 1) * 0.08;
    return [low - margin, high + margin];
  }

  function polynomialText(coefficients) {
    const [a, b, c] = coefficients;
    const term = (value, suffix) =>
      value < 0 ? ` − ${format(-value)}${suffix}` : ` + ${format(value)}${suffix}`;
    return `${format(a)}${term(b, " x")}${c === undefined ? "" : term(c, " x²")}`;
  }

  function drawFits(xs, ys, comparison) {
    const [x0, x1] = paddedRange(xs);
    const [y0, y1] = paddedRange(ys);
    const curve = (fit) => {
      const points = [];
      for (let step = 0; step <= 100; step++) {
        const x = x0 + ((x1 - x0) * step) / 100;
        points.push([x, predict(fit, x)]);
      }
      return points;
    };
    drawLinePlot(element("c-fit"), {
      x0,
      x1,
      y0,
      y1,
      xlabel: "x",
      legend: "br",
      series: [
        { color: cssColor("--muted"), pts: xs.map((x, i) => [x, ys[i]]), dots: true },
        {
          name: "Least-squares line",
          color: AMBER,
          pts: curve(comparison.line),
          line: true,
          dash: [6, 4],
        },
        {
          name: "Least-squares parabola",
          color: cssColor("--accent"),
          pts: curve(comparison.parabola),
          line: true,
        },
      ],
    });
  }

  function runRegression() {
    const data = currentData();
    if (data.xs.length < 4 || new Set(data.xs).size < 3) {
      element("message").textContent =
        "A parabola needs at least four pairs with at least three different x values.";
      return;
    }
    element("message").textContent = "";
    const comparison = compareFits(data.xs, data.ys);
    drawFits(data.xs, data.ys, comparison);
    const { r, line, parabola, lineFit, parabolaFit } = comparison;
    element("fits").innerHTML =
      `<dt>Line</dt><dd>y = ${polynomialText(line.coefficients.slice(0, 2))}</dd>` +
      `<dt>Parabola</dt><dd>y = ${polynomialText(parabola.coefficients)}</dd>` +
      `<dt>Pearson r</dt><dd>${fixed(r)}, r² = ${fixed(r * r)}</dd>` +
      `<dt>R², line</dt><dd>${fixed(lineFit.rSquared)} (equal to r²)</dd>` +
      `<dt>R², parabola</dt><dd><strong>${fixed(parabolaFit.rSquared)}</strong>, adjusted ${fixed(parabolaFit.adjusted)}</dd>` +
      `<dt>corr(y, ŷ)²</dt><dd>${fixed(parabolaFit.fittedCorrelationSquared)} (equal to the R² of the parabola)</dd>`;
    state.regression = { label: data.label, r, lineFit, parabolaFit };
    showSummary();
  }

  // ---------- Ex. 1.B: Cauchy–Schwarz and Hölder ----------

  function showInequalities() {
    const x = parseVector(element("vec-x").value);
    const y = parseVector(element("vec-y").value);
    const p = Math.max(1.1, Math.min(20, Number(element("holder-p").value) || 3));
    if (x.length < 2 || x.length !== y.length) {
      element("vec-msg").textContent = "x and y need the same number of values, at least two.";
      element("inequalities").innerHTML = "";
      return;
    }
    element("vec-msg").textContent = "";
    const check = checkInequalities(x, y, p);
    element("inequalities").innerHTML =
      `<dt>Cauchy–Schwarz</dt><dd>|x · y| / (‖x‖ ‖y‖) = ${fixed(check.raw)} ≤ 1</dd>` +
      `<dt>Centered</dt><dd>(u · v) / (‖u‖ ‖v‖) = ${fixed(check.centered)} = r</dd>` +
      `<dt>Hölder exponents</dt><dd>p = ${format(p)}, q = p/(p − 1) = ${format(check.q)}</dd>` +
      `<dt>Hölder</dt><dd>|x · y| = ${format(check.holderProduct)} ≤ ‖x‖ₚ ‖y‖_q = ${format(check.holderBound)}, ` +
      `ratio ${fixed(check.holderProduct / check.holderBound)}</dd>`;
  }

  // ---------- summary of the current run ----------

  function showSummary() {
    if (!state.process || !state.regression) {
      return;
    }
    const p = state.process;
    const g = state.regression;
    const { rate, k, horizon } = p.params;
    const item = (title, text) => `<li><strong>${title}.</strong> ${text}</li>`;
    element("runSummary").innerHTML = [
      item(
        "Interarrival times",
        `mean ${format(p.gapMean)} against 1/λ = ${format(1 / rate)}, KS distance from Exp(${rate}) ${fixed(p.gapDistance)}.`,
      ),
      item(
        `Arrival time S${k}`,
        `mean ${format(p.arrivalMean)} against k/λ = ${format(k / rate)}, KS distance from Gamma(${k}, ${rate}) ${fixed(p.arrivalDistance)}.`,
      ),
      item(
        `Count N(${horizon})`,
        `mean ${format(p.countMean)} and variance ${format(p.countVariance)}, both close to λT = ${format(rate * horizon)}.`,
      ),
      item(
        "Regression",
        `${g.label}: r² = ${fixed(g.r * g.r)} = R² of the line, R² of the parabola ${fixed(g.parabolaFit.rSquared)} (adjusted ${fixed(g.parabolaFit.adjusted)}).`,
      ),
    ].join("");
  }

  element("runProcess").addEventListener("click", runProcess);
  for (const id of ["rate", "horizon", "k", "reps", "seed"]) {
    element(id).addEventListener("change", runProcess);
  }
  for (const id of ["vec-x", "vec-y", "holder-p"]) {
    element(id).addEventListener("change", showInequalities);
  }
  element("dataset").addEventListener("change", runRegression);
  element("analyze").addEventListener("click", runRegression);
  if (window.matchMedia) {
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
      runProcess();
      runRegression();
    });
  }

  runProcess();
  showInequalities();
  runRegression();
})();
