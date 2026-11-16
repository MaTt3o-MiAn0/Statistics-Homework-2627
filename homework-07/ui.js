// Homework 7 page: contingency table, conditional and marginal frequencies, chi-squared test.
(function () {
  const element = (id) => document.getElementById(id);
  const PALETTE = ["#15803d", "#d97706", "#3b82f6", "#8b5cf6", "#64748b", "#e11d48"];
  const percent = (value) => `${(value * 100).toFixed(1)}%`;
  const escapeHtml = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;");

  function currentRecords() {
    const choice = element("dataset").value;
    element("custom-box").hidden = choice !== "custom";
    if (choice === "custom") {
      return { label: "Custom data", records: parseRecords(element("custom").value) };
    }
    return { label: DATASETS[choice].label, records: DATASETS[choice].records() };
  }

  // Cell background: green when there are more observations than expected, amber when fewer.
  function residualColor(residual) {
    const strength = Math.min(Math.abs(residual) / 4, 1) * 0.45;
    return residual > 0 ? `rgba(21, 128, 61, ${strength})` : `rgba(217, 119, 6, ${strength})`;
  }

  // Counts with the expected counts below them, totals and marginal frequencies.
  function showTable(table, test) {
    const marginals = marginalFrequencies(table);
    const header = table.columns.map((column) => `<th>${escapeHtml(column)}</th>`).join("");
    const body = table.rows
      .map((row, i) => {
        const cells = table.counts[i]
          .map((count, j) => {
            const expected = test.expected[i][j].toFixed(1);
            return `<td style="background:${residualColor(test.residuals[i][j])}">${count}<small>E ${expected}</small></td>`;
          })
          .join("");
        return `<tr><th>${escapeHtml(row)}</th>${cells}<td>${table.rowTotals[i]}<small>${percent(marginals.rows[i])}</small></td></tr>`;
      })
      .join("");
    const totals = table.columnTotals
      .map((count, j) => `<td>${count}<small>${percent(marginals.columns[j])}</small></td>`)
      .join("");
    element("table").innerHTML =
      `<thead><tr><th>X \\ F</th>${header}<th>Total</th></tr></thead>` +
      `<tbody>${body}<tr class="totals"><th>Total</th>${totals}<td>${table.total}<small>100%</small></td></tr></tbody>`;
  }

  // One 100% bar per group, plus the marginal distribution as the last bar.
  function stackedBarsHtml(groupLabels, distributions, partLabels, marginal) {
    const bar = (label, shares, extraClass) => {
      const parts = shares
        .map((share, k) => {
          const text = share >= 0.08 ? percent(share) : "";
          return `<span style="width:${share * 100}%;background:${PALETTE[k % PALETTE.length]}" title="${escapeHtml(partLabels[k])}: ${percent(share)}">${text}</span>`;
        })
        .join("");
      return `<div class="stackrow${extraClass}"><b>${escapeHtml(label)}</b><div class="stack">${parts}</div></div>`;
    };
    const legend = partLabels
      .map(
        (label, k) =>
          `<li><i class="swatch" style="background:${PALETTE[k % PALETTE.length]}"></i>${escapeHtml(label)}</li>`,
      )
      .join("");
    return (
      groupLabels.map((label, i) => bar(label, distributions[i], "")).join("") +
      bar("All (marginal)", marginal, " marginal") +
      `<ul class="legendlist">${legend}</ul>`
    );
  }

  function showConditionals(table) {
    const marginals = marginalFrequencies(table);
    element("cond-rows").innerHTML = stackedBarsHtml(
      table.rows,
      conditionalOnRows(table),
      table.columns,
      marginals.columns,
    );
    const byColumn = conditionalOnColumns(table);
    const columnDistributions = table.columns.map((column, j) =>
      table.rows.map((row, i) => byColumn[i][j]),
    );
    element("cond-cols").innerHTML = stackedBarsHtml(
      table.columns,
      columnDistributions,
      table.rows,
      marginals.rows,
    );
  }

  function showTest(test, table) {
    const dependent = test.critical !== null && test.statistic > test.critical;
    let decision;
    if (test.critical === null) {
      decision = "More than 30 degrees of freedom: no critical value in the table.";
    } else if (dependent) {
      decision = `χ² = ${test.statistic.toFixed(2)} > ${test.critical}: independence is rejected at the 5% level, the variables are associated.`;
    } else {
      decision = `χ² = ${test.statistic.toFixed(2)} ≤ ${test.critical}: no evidence against independence at the 5% level.`;
    }
    const reliable =
      test.smallestExpected >= 5
        ? `yes, the smallest is ${test.smallestExpected.toFixed(1)} ≥ 5`
        : `no, the smallest is ${test.smallestExpected.toFixed(1)} < 5: the χ² approximation is doubtful`;
    element("test").innerHTML =
      `<dt>Observations</dt><dd>${table.total} (${table.rows.length} × ${table.columns.length} table)</dd>` +
      `<dt>χ² statistic</dt><dd>${test.statistic.toFixed(2)}</dd>` +
      `<dt>Degrees of freedom</dt><dd>(r − 1)(c − 1) = ${test.degreesOfFreedom}</dd>` +
      `<dt>5% critical value</dt><dd>${test.critical ?? "–"}</dd>` +
      `<dt>Decision</dt><dd>${decision}</dd>` +
      `<dt>Cramér's V</dt><dd>${test.cramersV.toFixed(3)} (0 = no association, 1 = complete)</dd>` +
      `<dt>Expected counts ≥ 5?</dt><dd>${reliable}</dd>`;
    return dependent;
  }

  function showSummary(label, table, test, dependent) {
    const item = (title, text) => `<li><strong>${title}.</strong> ${text}</li>`;
    element("runSummary").innerHTML = [
      item(
        "Dataset",
        `${escapeHtml(label)}: ${table.total} observations, ${table.rows.length} values of X and ${table.columns.length} of F.`,
      ),
      item(
        "Test",
        `χ² = ${test.statistic.toFixed(2)} with ${test.degreesOfFreedom} degree${test.degreesOfFreedom === 1 ? "" : "s"} of freedom; 5% critical value ${test.critical ?? "–"}.`,
      ),
      item(
        "Conclusion",
        dependent
          ? `the variables are statistically dependent (Cramér's V = ${test.cramersV.toFixed(3)}).`
          : "the data are compatible with independence.",
      ),
    ].join("");
  }

  function analyze() {
    const { label, records } = currentRecords();
    if (records.length < 2) {
      element("message").textContent = "Enter at least two observations, one per line: x, f";
      return;
    }
    const table = buildTable(records);
    if (table.rows.length < 2 || table.columns.length < 2) {
      element("message").textContent = "X and F need at least two different values each.";
      return;
    }
    element("message").textContent = "";
    const test = chiSquaredTest(table);
    showTable(table, test);
    showConditionals(table);
    const dependent = showTest(test, table);
    showSummary(label, table, test, dependent);
  }

  element("dataset").addEventListener("change", analyze);
  element("analyze").addEventListener("click", analyze);
  analyze();
})();
