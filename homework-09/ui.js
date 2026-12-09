// Homework 9 page: correlation, the two regression lines and independence vs uncorrelation.
(function () {
  const element = (id) => document.getElementById(id);
  const format = (value) => formatNumber(value, 4);
  const signed = (value) => (value < 0 ? `− ${format(-value)}` : `+ ${format(value)}`);
  const state = {};

  function currentData() {
    const choice = element("dataset").value;
    element("custom-box").hidden = choice !== "custom";
    if (choice === "custom") {
      return { label: "Custom data", ...parsePairs(element("custom").value) };
    }
    return { label: DATASETS[choice].label, ...DATASETS[choice].data() };
  }

  // Axis range of a list of values, with 8% of margin on each side.
  function paddedRange(values) {
    const low = Math.min(...values);
    const high = Math.max(...values);
    const margin = (high - low || 1) * 0.08;
    return [low - margin, high + margin];
  }

  // Scatter plot with the regression of Y on X (green) and of X on Y (amber), both through (x̄, ȳ).
  function drawScatter(canvas, xs, ys, result) {
    const [x0, x1] = paddedRange(xs);
    const [y0, y1] = paddedRange(ys);
    const { yOnX, xOnY, moments } = result;
    drawLinePlot(canvas, {
      x0,
      x1,
      y0,
      y1,
      xlabel: "x",
      legend: "br",
      series: [
        { color: cssColor("--muted"), pts: xs.map((x, i) => [x, ys[i]]), dots: true },
        {
          name: "Y on X: y = a + b x",
          color: cssColor("--accent"),
          pts: [
            [x0, yOnX.intercept + yOnX.slope * x0],
            [x1, yOnX.intercept + yOnX.slope * x1],
          ],
          line: true,
        },
        {
          name: "X on Y: x = a′ + b′ y",
          color: AMBER,
          pts: [
            [xOnY.intercept + xOnY.slope * y0, y0],
            [xOnY.intercept + xOnY.slope * y1, y1],
          ],
          line: true,
        },
        {
          name: "Means (x̄, ȳ)",
          color: cssColor("--ink"),
          pts: [[moments.meanX, moments.meanY]],
          dots: true,
        },
      ],
    });
  }

  function showResults(result) {
    const { moments, r, yOnX, xOnY, product, geometricMean, explained } = result;
    element("results").innerHTML =
      `<dt>Data</dt><dd>${moments.n} pairs, x̄ = ${format(moments.meanX)}, ȳ = ${format(moments.meanY)}</dd>` +
      `<dt>Variances</dt><dd>σ²ₓ = ${format(moments.varianceX)}, σ²ᵧ = ${format(moments.varianceY)}</dd>` +
      `<dt>Covariance</dt><dd>σₓᵧ = ${format(moments.covariance)}</dd>` +
      `<dt>Correlation</dt><dd><strong>r = ${format(r)}</strong></dd>` +
      `<dt>Y on X</dt><dd>y = ${format(yOnX.intercept)} ${signed(yOnX.slope)} x, b = σₓᵧ/σ²ₓ</dd>` +
      `<dt>X on Y</dt><dd>x = ${format(xOnY.intercept)} ${signed(xOnY.slope)} y, b′ = σₓᵧ/σ²ᵧ</dd>`;
    element("check").innerHTML =
      `<dt>b · b′</dt><dd>${format(yOnX.slope)} × ${format(xOnY.slope)} = ${format(product)}</dd>` +
      `<dt>r²</dt><dd>${format(r * r)}</dd>` +
      `<dt>±√(b · b′)</dt><dd>${format(geometricMean)} (sign of b and b′)</dd>` +
      `<dt>Difference from r</dt><dd>${formatNumber(Math.abs(geometricMean - r), 2)} (rounding only)</dd>` +
      `<dt>R² of Y on X</dt><dd>${format(explained)} = r²: share of Var(Y) explained by the line</dd>`;
  }

  function runDataset() {
    const data = currentData();
    if (data.xs.length < 3) {
      element("message").textContent = "Enter at least three pairs, one per line: x, y";
      return;
    }
    const result = analyze(data.xs, data.ys);
    if (!Number.isFinite(result.r)) {
      element("message").textContent = "x and y must both take at least two different values.";
      return;
    }
    element("message").textContent = "";
    drawScatter(element("c-scatter"), data.xs, data.ys, result);
    showResults(result);
    state.dataset = { label: data.label, result };
    state.data = data;
    showInequalities();
    showSummary();
  }

  // ---------- 1.B: Cauchy–Schwarz and Hölder on the current dataset ----------

  function showInequalities() {
    if (!state.data) {
      return;
    }
    const p = Math.max(1.1, Math.min(20, Number(element("holder-p").value) || 3));
    const check = checkInequalities(state.data.xs, state.data.ys, p);
    element("inequalities").innerHTML =
      `<dt>|u · v|</dt><dd>${format(check.product)}</dd>` +
      `<dt>‖u‖₂ ‖v‖₂</dt><dd>${format(check.cauchySchwarzBound)}, ratio ${format(check.product / check.cauchySchwarzBound)} = |r|</dd>` +
      `<dt>cos θ</dt><dd>${format(check.cosine)} (equal to r)</dd>` +
      `<dt>Hölder exponents</dt><dd>p = ${format(check.p)}, q = p/(p − 1) = ${format(check.q)}</dd>` +
      `<dt>‖u‖ₚ ‖v‖_q</dt><dd>${format(check.holderBound)}, ratio ${format(check.product / check.holderBound)} ≤ 1</dd>`;
  }

  // ---------- exploring ρ: the angle between the two lines ----------

  function runExplore() {
    const rho = Math.max(-0.99, Math.min(0.99, Number(element("rho").value) || 0));
    const data = bivariateNormal(200, rho, 2026, { meanX: 0, sdX: 1, meanY: 0, sdY: 1 });
    const result = analyze(data.xs, data.ys);
    drawScatter(element("c-explore"), data.xs, data.ys, result);
    const angle =
      (Math.atan(1 / result.xOnY.slope) - Math.atan(result.yOnX.slope)) * (180 / Math.PI);
    element("s-explore").textContent =
      `ρ = ${rho}: sample r = ${format(result.r)}, b = ${format(result.yOnX.slope)}, b′ = ${format(result.xOnY.slope)}, ` +
      `angle between the lines ${Math.abs(angle).toFixed(1)}°.`;
    state.explore = { rho, r: result.r };
    showSummary();
  }

  // ---------- uncorrelated but dependent ----------

  function runParabola() {
    const random = createRandom(2026);
    const xs = [];
    const ys = [];
    for (let i = 0; i < 500; i++) {
      const x = normalSample(random);
      xs.push(x);
      ys.push(x * x);
    }
    const result = analyze(xs, ys);
    drawScatter(element("c-parabola"), xs, ys, result);
    element("s-parabola").textContent =
      `500 draws of X ~ N(0, 1) and Y = X²: r = ${result.r.toFixed(4)}, yet Y is a function of X. ` +
      "The regression of Y on X is almost flat, because no straight line describes a parabola.";
    state.parabola = result.r;
    showSummary();
  }

  // ---------- summary of the current run ----------

  function showSummary() {
    if (!state.dataset || !state.explore || state.parabola === undefined) {
      return;
    }
    const { label, result } = state.dataset;
    const item = (title, text) => `<li><strong>${title}.</strong> ${text}</li>`;
    element("runSummary").innerHTML = [
      item(
        "Dataset",
        `${label}: r = ${format(result.r)}, y = ${format(result.yOnX.intercept)} ${signed(result.yOnX.slope)} x ` +
          `and x = ${format(result.xOnY.intercept)} ${signed(result.xOnY.slope)} y.`,
      ),
      item(
        "Check",
        `b · b′ = ${format(result.product)} = r² = ${format(result.r * result.r)}, so r = ±√(b · b′) = ${format(result.geometricMean)}.`,
      ),
      item(
        "Exploration",
        `with ρ = ${state.explore.rho} the simulated sample has r = ${format(state.explore.r)}.`,
      ),
      item(
        "Independence",
        `X and X² are dependent but have r = ${state.parabola.toFixed(4)}: uncorrelation does not imply independence.`,
      ),
    ].join("");
  }

  element("dataset").addEventListener("change", runDataset);
  element("analyze").addEventListener("click", runDataset);
  element("rho").addEventListener("change", runExplore);
  element("holder-p").addEventListener("change", showInequalities);
  if (window.matchMedia) {
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
      runDataset();
      runExplore();
      runParabola();
    });
  }

  runDataset();
  runExplore();
  runParabola();
})();
