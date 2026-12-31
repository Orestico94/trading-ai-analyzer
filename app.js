
const API_URL = "https://trading-ai-apicloudflareaad.tradingexpress.workers.dev";

function ema(values, period) {
  const k = 2 / (period + 1);
  const result = [];
  let previous = values.slice(0, period)
    .reduce((a, b) => a + b, 0) / period;

  for (let i = 0; i < period - 1; i++) result.push(null);
  result.push(previous);

  for (let i = period; i < values.length; i++) {
    previous = values[i] * k + previous * (1 - k);
    result.push(previous);
  }
  return result;
}

function rsi(values, period = 14) {
  let gains = 0;
  let losses = 0;

  for (let i = 1; i <= period; i++) {
    const change = values[i] - values[i - 1];
    gains += Math.max(change, 0);
    losses += Math.max(-change, 0);
  }

  let avgGain = gains / period;
  let avgLoss = losses / period;

  for (let i = period + 1; i < values.length; i++) {
    const change = values[i] - values[i - 1];
    avgGain = (avgGain * (period - 1) +
      Math.max(change, 0)) / period;
    avgLoss = (avgLoss * (period - 1) +
      Math.max(-change, 0)) / period;
  }

  if (avgLoss === 0) return avgGain === 0 ? 50 : 100;

  return 100 - (100 / (1 + avgGain / avgLoss));
}

async function analyze() {
  const button = document.getElementById("analyze");
  const signal = document.getElementById("signal");
  const confidence = document.getElementById("confidence");
  const pair = document.getElementById("pair").value;
  const timeframe = document.getElementById("tf").value;

  const supportedPairs = ["EUR/USD", "GBP/USD", "USD/JPY"];

  if (!supportedPairs.includes(pair)) {
    signal.textContent = "PAR NO DISPONIBLE";
    confidence.textContent = "Este par todavía no está habilitado en el servidor.";
    return;
  }

  if (timeframe !== "60") {
    signal.textContent = "TEMPORALIDAD NO DISPONIBLE";
    confidence.textContent = "Por ahora solo recibimos velas reales de 1 minuto.";
    return;
  }

  button.disabled = true;
  button.textContent = "Consultando mercado...";
  signal.textContent = "CARGANDO";

  try {
    const url = new URL(API_URL);
    url.searchParams.set("symbol", pair);
    url.searchParams.set("interval", "1min");

    const response = await fetch(url.toString());
    const data = await response.json();

    if (!response.ok || !data.success || !Array.isArray(data.values)) {
      throw new Error(data.error || "No se pudieron obtener los datos.");
    }

    if (data.values.length < 30) {
      throw new Error("No hay suficientes velas para calcular los indicadores.");
    }

    // Twelve Data entrega las velas de la más reciente a la más antigua.
    // Las invertimos para calcular los indicadores cronológicamente.
    const candles = [...data.values].reverse();
    const closes = candles.map(c => Number(c.close));

    if (closes.some(value => !Number.isFinite(value))) {
      throw new Error("Los precios recibidos no son válidos.");
    }

    const ema9 = ema(closes, 9);
    const ema21 = ema(closes, 21);
    const ema12 = ema(closes, 12);
    const ema26 = ema(closes, 26);

    const currentEma9 = ema9.at(-1);
    const currentEma21 = ema21.at(-1);
    const currentRsi = rsi(closes, 14);
    const currentMacd = ema12.at(-1) - ema26.at(-1);

    const bullishTrend = currentEma9 > currentEma21;

    const conditions = [
      {
        ok: bullishTrend,
        yes: "EMA 9 por encima de EMA 21: sesgo alcista",
        no: "EMA 9 por debajo de EMA 21: sesgo bajista"
      },
      {
        ok: currentRsi > 50,
        yes: "RSI por encima de 50: impulso positivo",
        no: "RSI por debajo de 50: impulso negativo"
      },
      {
        ok: currentMacd > 0,
        yes: "MACD positivo: momentum positivo",
        no: "MACD negativo: momentum negativo"
      }
    ];

    const count = conditions.filter(item => item.ok).length;
    const direction = bullishTrend ? "CALL" : "PUT";
    const result = count === 3 ? direction : "NO OPERAR";

    signal.textContent = result;
    signal.className =
      result === "CALL" ? "good" :
      result === "PUT" ? "bad" : "warn";

    confidence.textContent =
      `${count}/3 condiciones alineadas · No es porcentaje de acierto`;

    document.getElementById("ema9").textContent =
      currentEma9.toFixed(5);

    document.getElementById("ema21").textContent =
      currentEma21.toFixed(5);

    document.getElementById("rsi").textContent =
      currentRsi.toFixed(1);

    document.getElementById("macd").textContent =
      currentMacd.toFixed(6);

    document.getElementById("reasons").innerHTML =
      conditions.map(item =>
        `<li class="${item.ok ? "good" : "warn"}">${
          item.ok ? item.yes : item.no
        }</li>`
      ).join("");

    document.getElementById("mode").textContent =
      `${pair} · 60s · Twelve Data · ${data.count} velas`;

    document.querySelector(".note[style]")?.replaceChildren(
      document.createTextNode(
        "Conectado a Twelve Data. Datos Forex reales de un minuto. Sin conexión a Pocket Option ni Grok."
      )
    );

  } catch (error) {
    signal.textContent = "ERROR DE DATOS";
    signal.className = "warn";
    confidence.textContent = error.message;
    console.error("Error de análisis:", error);

  } finally {
    button.disabled = false;
    button.textContent = "Analizar datos reales";
  }
}

document.getElementById("analyze")
  .addEventListener("click", analyze);
