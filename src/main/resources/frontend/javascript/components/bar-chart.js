// Søjlediagram over modtagne og sendte forespørgsler per dag (bruges på Oversigt).
// Kræver .overview-chart-reglerne i css/dashboard.css.
//
// Brug:
//   html += barChartMarkup();
//   ... root.innerHTML = html;
//   renderBarChart(root, { days: 7, received: 5, replied: 3, perDay: [{ date: "2026-12-01", received: 1, replied: 0 }, ...] });

export function barChartMarkup() {
    return `
                <div class="overview-chart-area">
                    <div class="overview-chart__axis" aria-hidden="true" data-axis></div>
                    <div class="overview-chart" role="img" data-chart></div>
                    <div class="overview-chart__labels" aria-hidden="true" data-labels></div>
                </div>
                <div class="overview-chart__legend">
                    <span><span class="overview-chart__key overview-chart__key--received"></span>Modtaget</span>
                    <span><span class="overview-chart__key overview-chart__key--replied"></span>Sendt</span>
                </div>`;
}

// Ugedag for 7 dage, ellers dato. Ved 14/31 dage vises kun hver 2./5. etiket, talt fra i dag.
function dayLabel(dateString, index, count) {
    const [year, month, day] = dateString.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    if (count <= 7) {
        return date.toLocaleDateString("da-DK", {weekday: "short"}).replace(".", "");
    }
    const every = count <= 14 ? 2 : 5;
    return (count - 1 - index) % every === 0 ? `${day}/${month}` : "";
}

// Afstanden mellem linjerne bag søjlerne. Én linje pr. forespørgsel, indtil der bliver for mange linjer.
function gridStep(max) {
    if (max <= 10) return 1;
    if (max <= 20) return 2;
    if (max <= 50) return 5;
    return 10 * Math.ceil(max / 100);
}

// root er et element, der indeholder barChartMarkup()
export function renderBarChart(root, { days, received, replied, perDay }) {
    const chart = root.querySelector("[data-chart]");
    const axis = root.querySelector("[data-axis]");
    const labels = root.querySelector("[data-labels]");
    const max = Math.max(1, ...perDay.map(d => Math.max(d.received, d.replied)));
    const step = gridStep(max);
    const top = Math.ceil(max / step) * step;   // y-aksens øverste værdi
    const lines = top / step;

    chart.style.setProperty("--overview-days", perDay.length);
    chart.style.setProperty("--overview-lines", lines);
    labels.style.setProperty("--overview-days", perDay.length);
    chart.classList.toggle("overview-chart--dense", perDay.length > 14);
    chart.setAttribute("aria-label",
        `Søjlediagram over de sidste ${days} dage: ${received} modtaget og ${replied} sendt i alt.`);

    // Tal på y-aksen ud for hver linje
    axis.innerHTML = Array.from({length: lines + 1}, (_, i) => i * step)
        .map(value => `<span style="bottom: ${(value / top) * 100}%">${value}</span>`).join("");

    chart.innerHTML = perDay.map(d => `
        <div class="overview-chart__day" title="${d.date}: ${d.received} modtaget, ${d.replied} sendt">
            <span class="overview-chart__bar overview-chart__bar--received" style="height: ${(d.received / top) * 100}%"></span>
            <span class="overview-chart__bar overview-chart__bar--replied" style="height: ${(d.replied / top) * 100}%"></span>
        </div>`).join("");

    labels.innerHTML = perDay.map((d, i) => `<span>${dayLabel(d.date, i, perDay.length)}</span>`).join("");
}
