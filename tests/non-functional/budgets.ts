/**
 * Limites que o app não pode passar. Os tempos valem com a CPU 4x mais lenta,
 * para imitar um celular intermediário. Aumentar um limite é decisão de revisão.
 */
export const BUDGETS = {
  bundle: {
    totalKb: 1300,
    gzipKb: 800,
    /** Sem as vozes e os pesos da rede: só código, React e estilos. */
    codeGzipKb: 85,
  },
  load: {
    firstPaintMs: 1500,
    readyMs: 2000,
    layoutShift: 0.05,
  },
  runtime: {
    drawMs: 200,
    readPhotoMs: 8000,
    heapMb: 60,
  },
  reader: {
    cellAccuracy: 0.99,
    seriesAccuracy: 0.8,
    /** Erro sem aviso é o único que engana quem joga, por isso é zero. */
    silentErrors: 0,
  },
};
