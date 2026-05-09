const COLORS = {
  realized: '#1f4e79',
  canceled: '#c0392b',
  accent: '#264653',
  highlight: '#e9c46a',
};

const FONT = {
  family: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  size: 13,
  color: '#1f1f1f',
};

const COMMON_LAYOUT = {
  margin: { l: 56, r: 24, t: 16, b: 56 },
  paper_bgcolor: '#ffffff',
  plot_bgcolor: '#ffffff',
  font: FONT,
  hoverlabel: { bgcolor: '#1f1f1f', font: { color: 'white', family: FONT.family } },
};

const PLOTLY_CONFIG = { displayModeBar: false, responsive: true };

const fmtPctES = (v) => `${(v * 100).toFixed(1).replace('.', ',')} %`;
const fmtIntES = (v) => Number(v).toLocaleString('es-ES');
const fmtMoneyES = (v) => `${(v / 1_000_000).toLocaleString('es-ES', { maximumFractionDigits: 1 })} M€`;

async function loadData() {
  if (window.PEC3_DATA) return window.PEC3_DATA;
  const res = await fetch('data/bundle.json');
  if (!res.ok) throw new Error(`No se pudo cargar bundle.json: ${res.status}`);
  return res.json();
}

function fillKpis(d) {
  const k = d.kpis;
  document.getElementById('kpiReservas').textContent = fmtIntES(k.n_reservas);
  document.getElementById('kpiPaises').textContent = `${k.n_paises}`;
  const [a, b] = k.rango_fechas;
  const da = new Date(a), db = new Date(b);
  const meses = (db.getFullYear() - da.getFullYear()) * 12 + (db.getMonth() - da.getMonth()) + 1;
  document.getElementById('kpiPeriodo').textContent = `${meses} meses`;
  document.getElementById('totalCanc').textContent = fmtIntES(k.n_canceladas);
  document.getElementById('ingresoPerd').textContent = fmtMoneyES(k.ingreso_perdido_total);
  document.getElementById('heroNumber').textContent = fmtPctES(k.tasa_cancelacion);
}

function drawDonut(d) {
  const k = d.kpis;
  const realizadas = k.n_reservas - k.n_canceladas;
  Plotly.newPlot('chartDonut', [{
    type: 'pie',
    hole: 0.65,
    labels: ['Estancia realizada', 'Reserva cancelada'],
    values: [realizadas, k.n_canceladas],
    marker: { colors: [COLORS.realized, COLORS.canceled], line: { color: 'white', width: 2 } },
    textinfo: 'label+percent',
    texttemplate: '<b>%{label}</b><br>%{percent}',
    insidetextorientation: 'horizontal',
    hovertemplate: '%{label}<br>%{value:,.0f} reservas<extra></extra>',
    sort: false,
  }], {
    ...COMMON_LAYOUT,
    showlegend: false,
    annotations: [{
      text: `<b style="font-size:36px;color:${COLORS.canceled}">${fmtPctES(k.tasa_cancelacion)}</b><br><span style="font-size:13px;color:#5b5b5b">canceladas</span>`,
      showarrow: false,
      font: { family: FONT.family },
    }],
  }, PLOTLY_CONFIG);
}

function drawHotel(d) {
  const rows = d.by_hotel;
  const labels = rows.map(r => r.hotel);
  const ratios = rows.map(r => r.tasa_cancelacion);
  const reservas = rows.map(r => r.reservas);
  const realized = rows.map(r => 1 - r.tasa_cancelacion);

  Plotly.newPlot('chartHotel', [
    {
      type: 'bar',
      orientation: 'h',
      y: labels,
      x: ratios.map(r => r * 100),
      marker: { color: COLORS.canceled },
      name: 'Cancelada',
      text: ratios.map(r => fmtPctES(r)),
      textposition: 'outside',
      hovertemplate: '<b>%{y}</b><br>%{x:.1f}% canceladas (%{customdata:,} reservas)<extra></extra>',
      customdata: reservas,
    },
    {
      type: 'bar',
      orientation: 'h',
      y: labels,
      x: realized.map(r => r * 100),
      marker: { color: COLORS.realized, opacity: 0.18 },
      name: 'Realizada',
      hoverinfo: 'skip',
      showlegend: false,
    },
  ], {
    ...COMMON_LAYOUT,
    barmode: 'stack',
    xaxis: { range: [0, 100], ticksuffix: ' %', gridcolor: '#eeeae0' },
    yaxis: { automargin: true },
    showlegend: false,
  }, PLOTLY_CONFIG);
}

function drawLead(d) {
  const rows = d.by_lead_time;
  const labels = rows.map(r => r.categoria);
  const ratios = rows.map(r => r.tasa_cancelacion * 100);
  const reservas = rows.map(r => r.reservas);

  Plotly.newPlot('chartLead', [{
    type: 'bar',
    orientation: 'h',
    x: ratios,
    y: labels,
    marker: { color: ratios.map(r => `rgba(192, 57, 43, ${0.35 + (r / 100) * 0.65})`) },
    text: ratios.map(r => `${r.toFixed(0)} %`),
    textposition: 'outside',
    hovertemplate: '<b>%{y}</b><br>%{x:.1f}% canceladas<br>%{customdata:,} reservas<extra></extra>',
    customdata: reservas,
  }], {
    ...COMMON_LAYOUT,
    margin: { ...COMMON_LAYOUT.margin, l: 220 },
    xaxis: { range: [0, 70], ticksuffix: ' %', gridcolor: '#eeeae0' },
    yaxis: { autorange: 'reversed', automargin: true },
  }, PLOTLY_CONFIG);
}

function drawDeposit(d) {
  const order = ['Refundable', 'No Deposit', 'Non Refund'];
  const sorted = order.map(o => d.by_deposit.find(r => r.deposit_type === o)).filter(Boolean);
  const labels = sorted.map(r => r.deposit_type);
  const ratios = sorted.map(r => r.tasa_cancelacion * 100);
  const reservas = sorted.map(r => r.reservas);
  const colors = sorted.map(r => r.deposit_type === 'Non Refund' ? COLORS.canceled : 'rgba(192, 57, 43, 0.35)');

  Plotly.newPlot('chartDeposit', [{
    type: 'bar',
    orientation: 'h',
    x: ratios,
    y: labels,
    marker: { color: colors },
    text: ratios.map(r => `${r.toFixed(1).replace('.', ',')} %`),
    textposition: 'outside',
    hovertemplate: '<b>%{y}</b><br>%{x:.2f}% canceladas<br>%{customdata:,} reservas<extra></extra>',
    customdata: reservas,
  }], {
    ...COMMON_LAYOUT,
    margin: { ...COMMON_LAYOUT.margin, l: 130 },
    xaxis: { range: [0, 110], ticksuffix: ' %', gridcolor: '#eeeae0' },
    yaxis: { automargin: true },
  }, PLOTLY_CONFIG);
}

function drawSegment(d) {
  const rows = d.by_market_segment
    .filter(r => r.market_segment !== 'Undefined')
    .sort((a, b) => a.tasa_cancelacion - b.tasa_cancelacion);
  const labels = rows.map(r => r.market_segment);
  const ratios = rows.map(r => r.tasa_cancelacion * 100);
  const reservas = rows.map(r => r.reservas);

  Plotly.newPlot('chartSegment', [{
    type: 'bar',
    orientation: 'h',
    x: ratios,
    y: labels,
    marker: {
      color: rows.map(r => r.market_segment === 'Groups' ? COLORS.canceled
        : r.market_segment === 'Direct' ? COLORS.realized
        : '#7f8c8d'),
    },
    text: ratios.map(r => `${r.toFixed(1).replace('.', ',')} %`),
    textposition: 'outside',
    hovertemplate: '<b>%{y}</b><br>%{x:.1f}% canceladas<br>%{customdata:,} reservas<extra></extra>',
    customdata: reservas,
  }], {
    ...COMMON_LAYOUT,
    margin: { ...COMMON_LAYOUT.margin, l: 130 },
    xaxis: { range: [0, 75], ticksuffix: ' %', gridcolor: '#eeeae0' },
    yaxis: { automargin: true },
  }, PLOTLY_CONFIG);
}

function drawCountry(d) {
  const rows = d.by_country_top15.slice(0, 10);
  const labels = rows.map(r => r.country);
  const reservas = rows.map(r => r.reservas);
  const ratios = rows.map(r => r.tasa_cancelacion * 100);

  Plotly.newPlot('chartCountry', [{
    type: 'bar',
    x: labels,
    y: reservas,
    marker: { color: ratios.map(r => r >= 50 ? COLORS.canceled : 'rgba(31, 78, 121, 0.85)') },
    text: reservas.map(r => fmtIntES(r)),
    textposition: 'outside',
    customdata: ratios,
    hovertemplate: '<b>%{x}</b><br>%{y:,} reservas<br>%{customdata:.1f}% canceladas<extra></extra>',
  }], {
    ...COMMON_LAYOUT,
    title: { text: 'Top 10 países por volumen', x: 0, font: { ...FONT, size: 14, color: '#264653' } },
    yaxis: { gridcolor: '#eeeae0', tickformat: ',d' },
    margin: { ...COMMON_LAYOUT.margin, t: 40 },
  }, PLOTLY_CONFIG);
}

function drawRepeat() {
  const x = ['Sin cancelaciones previas', 'Con cancelación previa'];
  const y = [34.3, 92.4];
  const colors = ['rgba(192, 57, 43, 0.45)', COLORS.canceled];
  Plotly.newPlot('chartRepeat', [{
    type: 'bar',
    x,
    y,
    marker: { color: colors },
    text: y.map(v => `${v.toFixed(1).replace('.', ',')} %`),
    textposition: 'outside',
    hovertemplate: '<b>%{x}</b><br>%{y:.1f}% probabilidad de cancelar<extra></extra>',
  }], {
    ...COMMON_LAYOUT,
    title: { text: 'Tasa de cancelación según historial', x: 0, font: { ...FONT, size: 14, color: '#264653' } },
    yaxis: { range: [0, 105], ticksuffix: ' %', gridcolor: '#eeeae0' },
    margin: { ...COMMON_LAYOUT.margin, t: 40 },
  }, PLOTLY_CONFIG);
}

function setupReveal() {
  const sections = document.querySelectorAll('section.scene');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
  }, { threshold: 0.18 });
  sections.forEach(s => observer.observe(s));
  setTimeout(() => {
    sections.forEach(s => {
      const r = s.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) s.classList.add('visible');
    });
  }, 600);
}

function setupProgressBar() {
  const bar = document.getElementById('progressBar');
  const update = () => {
    const h = document.documentElement;
    const scrolled = h.scrollTop / (h.scrollHeight - h.clientHeight);
    bar.style.width = `${Math.min(100, Math.max(0, scrolled * 100))}%`;
  };
  document.addEventListener('scroll', update, { passive: true });
  update();
}

(async function main() {
  try {
    const data = await loadData();
    fillKpis(data);
    drawDonut(data);
    drawHotel(data);
    drawLead(data);
    drawDeposit(data);
    drawSegment(data);
    drawCountry(data);
    drawRepeat();
    setupReveal();
    setupProgressBar();
  } catch (err) {
    console.error(err);
    const banner = document.createElement('div');
    banner.style.cssText = 'background:#c0392b;color:white;padding:16px;font-family:sans-serif;position:fixed;top:0;left:0;right:0;z-index:9999';
    banner.innerHTML = `No se han podido cargar los datos: ${err.message}. Asegúrate de que el archivo <code>data/bundle.js</code> está disponible.`;
    document.body.prepend(banner);
  }
})();
