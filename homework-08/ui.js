// Homework 8 page: modes of convergence, the √n scaling, Bayes' theorem and Bayesian estimation.
(function () {
  const element = (id) => document.getElementById(id);
  const percent = (value, digits = 2) => `${(value * 100).toFixed(digits)}%`;
  const LLN_SIZES = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000];
  const SPREAD_SIZES = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];
  const SEED = 2026;
  const TRUE_CLICK_RATE = 0.15;
  const CLICKS = simulateClicks(500, TRUE_CLICK_RATE, SEED);
  const state = {};

  function readNumber(id, fallback, min, max) {
    const value = Number(element(id).value);
    return Math.min(max, Math.max(min, Number.isFinite(value) ? value : fallback));
  }

  // ---------- counterexamples ----------

  function showTypewriter() {
    const omega = readNumber("omega", 0.3, 0, 0.999);
    const values = [];
    const probabilities = [];
    for (let n = 1; n <= 128; n++) {
      values.push([n, typewriter(n, omega)]);
      probabilities.push([n, 2 ** -Math.floor(Math.log2(n))]);
    }
    drawLinePlot(element("c-typewriter"), {
      x0: 0,
      x1: 130,
      y0: -0.1,
      y1: 1.2,
      xlabel: "n",
      legend: "br",
      series: [
        {
          name: "P(Xₙ = 1) = E[Xₙ²] → 0",
          color: AMBER,
          pts: probabilities,
          line: true,
          dash: [6, 4],
        },
        { name: `Xₙ(ω) for ω = ${omega}`, color: cssColor("--accent"), pts: values, dots: true },
      ],
    });
    const hits = values.filter((point) => point[1] === 1).map((point) => point[0]);
    element("s-typewriter").textContent =
      `For ω = ${omega} the sequence is 1 at n = ${hits.join(", ")}: once in every block, forever.`;
  }

  function showSpikes() {
    const omegas = [0.3, 0.07, 0.012];
    const colors = [cssColor("--accent"), BLUE, "#8b5cf6"];
    const series = omegas.map((omega, i) => {
      const points = [];
      for (let n = 1; n <= 100; n++) {
        points.push([n, spike(n, omega)]);
      }
      return { name: `Xₙ(ω), ω = ${omega}`, color: colors[i], pts: points, dots: true };
    });
    series.unshift({
      name: "E[Xₙ²] = n → ∞",
      color: AMBER,
      pts: [
        [0, 0],
        [100, 100],
      ],
      line: true,
      dash: [6, 4],
    });
    drawLinePlot(element("c-spike"), { x0: 0, x1: 102, y0: 0, y1: 105, xlabel: "n", series });
  }

  // ---------- weak and strong law ----------

  function showLawModes() {
    const epsilon = readNumber("eps", 0.1, 0.02, 0.5);
    const rows = lawOfLargeNumbersModes(1000, LLN_SIZES, epsilon, SEED);
    drawLinePlot(element("c-lln"), {
      logX: true,
      x0: 10,
      x1: 10000,
      y0: 0,
      y1: 1.05,
      xlabel: "n",
      legend: "br",
      series: [
        {
          name: "P(|X̄ₙ| > ε): weak law",
          color: cssColor("--accent"),
          pts: rows.map((row) => [row.n, row.weak]),
          line: true,
          dots: true,
        },
        {
          name: "P(|X̄ₘ| > ε for some m ≥ n): strong law",
          color: AMBER,
          pts: rows.map((row) => [row.n, row.strong]),
          line: true,
          dots: true,
        },
      ],
    });
    const at100 = rows[3];
    state.lln = { epsilon, at100 };
    element("s-lln").textContent =
      `ε = ${epsilon}, 1000 paths: at n = 100 the weak-law share is ${at100.weak.toFixed(3)}, ` +
      `the strong-law share ${at100.strong.toFixed(3)}. The "some m ≥ n" event is checked up to m = 5000.`;
  }

  // ---------- √n and dependence ----------

  function showSpread() {
    const rho = readNumber("rho", 0.1, 0.01, 0.9);
    const independent = SPREAD_SIZES.map((n) => [n, spreadOfMean(n, 0, 2000, SEED + n).simulated]);
    const correlated = SPREAD_SIZES.map((n) => [n, spreadOfMean(n, rho, 2000, SEED + n).simulated]);
    const theory = (r) => SPREAD_SIZES.map((n) => [n, Math.sqrt((1 + (n - 1) * r) / n)]);
    drawLinePlot(element("c-sqrt"), {
      logX: true,
      logY: true,
      x0: 1,
      x1: 1000,
      y0: 0.01,
      y1: 2,
      xlabel: "n",
      legend: "br",
      series: [
        {
          name: "Independent: 1/√n",
          color: cssColor("--ink"),
          pts: theory(0),
          line: true,
          dash: [6, 4],
        },
        {
          name: "Independent, simulated",
          color: cssColor("--accent"),
          pts: independent,
          dots: true,
        },
        {
          name: `ρ = ${rho}: √((1 + (n − 1)ρ)/n)`,
          color: AMBER,
          pts: theory(rho),
          line: true,
          dash: [6, 4],
        },
        { name: `ρ = ${rho}, simulated`, color: AMBER, pts: correlated, dots: true },
      ],
    });
    const last = SPREAD_SIZES.length - 1;
    state.spread = { rho, independent: independent[last][1], correlated: correlated[last][1] };
    element("s-sqrt").textContent =
      `At n = 1000 the standard deviation of the mean is ${formatNumber(independent[last][1], 3)} for independent ` +
      `variables and ${formatNumber(correlated[last][1], 3)} for ρ = ${rho} (limit √ρ = ${formatNumber(Math.sqrt(rho), 3)}).`;
  }

  // ---------- Bayes: detection alarm ----------

  function frequencyTree(prior, sensitivity, falsePositiveRate) {
    const events = 100000;
    const attacks = events * prior;
    const benign = events - attacks;
    const detected = attacks * sensitivity;
    const falseAlarms = benign * falsePositiveRate;
    const round = (value) => Math.round(value).toLocaleString("en-US");
    return (
      `<dt>Events</dt><dd>${round(events)}</dd>` +
      `<dt>Attacks</dt><dd>${round(attacks)}, of which ${round(detected)} raise the alarm</dd>` +
      `<dt>Benign</dt><dd>${round(benign)}, of which ${round(falseAlarms)} raise the alarm</dd>` +
      `<dt>Alarms</dt><dd>${round(detected + falseAlarms)}: ${round(detected)} real, ${round(falseAlarms)} false</dd>`
    );
  }

  function showAlarm() {
    const prior = readNumber("prior", 0.1, 0.001, 50) / 100;
    const sensitivity = readNumber("sens", 99, 1, 100) / 100;
    const falsePositiveRate = readNumber("fpr", 1, 0.001, 99) / 100;
    const result = alarmPosterior(prior, sensitivity, falsePositiveRate);

    const updates = [];
    let current = prior;
    for (let alarm = 1; alarm <= 3; alarm++) {
      current = alarmPosterior(current, sensitivity, falsePositiveRate).attackGivenAlarm;
      updates.push(`<li><b>${alarm} alarm${alarm > 1 ? "s" : ""}</b>${percent(current)}</li>`);
    }
    element("a-tree").innerHTML =
      frequencyTree(prior, sensitivity, falsePositiveRate) +
      `<dt>P(attack | alarm)</dt><dd><strong>${percent(result.attackGivenAlarm)}</strong></dd>` +
      `<dt>P(attack | no alarm)</dt><dd>${formatNumber(result.attackGivenSilence, 3)}</dd>`;
    element("a-updates").innerHTML = updates.join("");

    const curve = [];
    for (let exponent = -4; exponent <= -0.3; exponent += 0.05) {
      const p = 10 ** exponent;
      curve.push([p, alarmPosterior(p, sensitivity, falsePositiveRate).attackGivenAlarm]);
    }
    drawLinePlot(element("c-alarm"), {
      logX: true,
      x0: 1e-4,
      x1: 1,
      y0: 0,
      y1: 1.05,
      xlabel: "prior P(attack)",
      series: [
        { name: "P(attack | alarm)", color: cssColor("--accent"), pts: curve, line: true },
        {
          name: "Current prior",
          color: AMBER,
          pts: [[prior, result.attackGivenAlarm]],
          dots: true,
        },
      ],
    });
    state.alarm = {
      prior,
      sensitivity,
      falsePositiveRate,
      posterior: result.attackGivenAlarm,
      twoAlarms: alarmPosterior(result.attackGivenAlarm, sensitivity, falsePositiveRate)
        .attackGivenAlarm,
    };
    showSummary();
  }

  // ---------- Bayes: estimating a click probability ----------

  function showEstimate() {
    const prior = PRIORS[element("priorSel").value];
    const n = Math.round(readNumber("trials", 20, 1, 500));
    const clicks = CLICKS.slice(0, n).reduce((sum, click) => sum + click, 0);
    const priorDensity = betaPrior(prior.a, prior.b);
    const likelihood = binomialLikelihood(clicks, n);
    const posterior = gridPosterior(priorDensity, likelihood);
    const summary = summarize(posterior);
    const curve = (density) =>
      GRID.filter((p, i) => i % 4 === 0).map((p, i) => [p, density[i * 4]]);
    const top = Math.max(...priorDensity, ...likelihood, ...posterior) * 1.1;

    drawLinePlot(element("c-beta"), {
      x0: 0,
      x1: 1,
      y0: 0,
      y1: top,
      xlabel: "click probability p",
      legend: "br",
      series: [
        {
          name: `Prior: ${prior.label}`,
          color: AMBER,
          pts: curve(priorDensity),
          line: true,
          dash: [6, 4],
        },
        {
          name: `Likelihood: ${clicks} clicks in ${n}`,
          color: BLUE,
          pts: curve(likelihood),
          line: true,
          dash: [2, 3],
        },
        { name: "Posterior", color: cssColor("--accent"), pts: curve(posterior), line: true },
      ],
    });
    element("b-stats").innerHTML =
      `<dt>Data</dt><dd>${clicks} clicks in ${n} emails (true p = ${TRUE_CLICK_RATE})</dd>` +
      `<dt>Frequentist</dt><dd>maximum likelihood k/n = ${formatNumber(clicks / n, 3)}</dd>` +
      `<dt>Posterior mean</dt><dd>${formatNumber(summary.mean, 3)} = (a + k)/(a + b + n)</dd>` +
      `<dt>95% credible interval</dt><dd>[${summary.low.toFixed(3)}, ${summary.high.toFixed(3)}]</dd>`;

    const sizes = [];
    for (let size = 1; size <= 500; size = Math.ceil(size * 1.15)) {
      sizes.push(size);
    }
    sizes.push(500);
    const colors = { flat: cssColor("--ink"), informed: cssColor("--accent"), wrong: AMBER };
    const paths = Object.entries(PRIORS).map(([key, p]) => ({
      name: p.label,
      color: colors[key],
      line: true,
      pts: sizes.map((size) => {
        const k = CLICKS.slice(0, size).reduce((sum, click) => sum + click, 0);
        return [size, (p.a + k) / (p.a + p.b + size)];
      }),
    }));
    paths.push({
      name: "True p = 0.15",
      color: BLUE,
      pts: [
        [1, TRUE_CLICK_RATE],
        [500, TRUE_CLICK_RATE],
      ],
      line: true,
      dash: [6, 4],
    });
    drawLinePlot(element("c-shrink"), {
      logX: true,
      x0: 1,
      x1: 500,
      y0: 0,
      y1: 1,
      xlabel: "emails observed n",
      series: paths,
    });

    state.estimate = { prior, n, clicks, summary };
    showSummary();
  }

  // ---------- summary of the current run ----------

  function showSummary() {
    if (!state.lln || !state.spread || !state.alarm || !state.estimate) {
      return;
    }
    const { lln, spread, alarm, estimate } = state;
    const item = (title, text) => `<li><strong>${title}.</strong> ${text}</li>`;
    element("runSummary").innerHTML = [
      item(
        "Weak vs strong law",
        `with ε = ${lln.epsilon}, at n = 100 a deviation is seen in ${percent(lln.at100.weak, 1)} of the paths ` +
          `at that n, and in ${percent(lln.at100.strong, 1)} at some later m.`,
      ),
      item(
        "√n",
        `at n = 1000 the mean has standard deviation ${formatNumber(spread.independent, 3)} with independent variables ` +
          `and ${formatNumber(spread.correlated, 3)} with correlation ρ = ${spread.rho}.`,
      ),
      item(
        "Alarm",
        `prior ${percent(alarm.prior, 3)}, detection rate ${percent(alarm.sensitivity, 1)}, false-positive rate ` +
          `${percent(alarm.falsePositiveRate, 2)}: P(attack | alarm) = ${percent(alarm.posterior)}, after two alarms ${percent(alarm.twoAlarms)}.`,
      ),
      item(
        "Estimate",
        `${estimate.prior.label}, ${estimate.clicks} clicks in ${estimate.n}: posterior mean ` +
          `${formatNumber(estimate.summary.mean, 3)}, 95% interval [${estimate.summary.low.toFixed(3)}, ${estimate.summary.high.toFixed(3)}].`,
      ),
    ].join("");
  }

  // ---------- events and start ----------

  element("omega").addEventListener("change", showTypewriter);
  element("eps").addEventListener("change", () => {
    showLawModes();
    showSummary();
  });
  element("rho").addEventListener("change", () => {
    showSpread();
    showSummary();
  });
  for (const id of ["prior", "sens", "fpr"]) {
    element(id).addEventListener("change", showAlarm);
  }
  for (const id of ["priorSel", "trials"]) {
    element(id).addEventListener("change", showEstimate);
  }
  if (window.matchMedia) {
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
      showTypewriter();
      showSpikes();
      showLawModes();
      showSpread();
      showAlarm();
      showEstimate();
    });
  }

  showTypewriter();
  showSpikes();
  showLawModes();
  showSpread();
  showAlarm();
  showEstimate();
})();
