/**
 * Rede neural que reconhece um dígito em 24x24. É escrita à mão, sem biblioteca,
 * para caber em poucos KB: conv 5x5x8 → pool → conv 3x3x16 → pool → densa 48 → 10.
 */
export const INPUT_SIZE = 24;
export const DIGITS = 10;

export interface ConvShape {
  channels: number;
  size: number;
  kernel: number;
  filters: number;
}

export const CONV1: ConvShape = { channels: 1, size: INPUT_SIZE, kernel: 5, filters: 8 };
export const CONV2: ConvShape = { channels: 8, size: 10, kernel: 3, filters: 16 };
export const FEATURES = 256;
export const HIDDEN = 48;

const LAYER_SIZES = {
  conv1: CONV1.filters * CONV1.channels * CONV1.kernel ** 2,
  conv1Bias: CONV1.filters,
  conv2: CONV2.filters * CONV2.channels * CONV2.kernel ** 2,
  conv2Bias: CONV2.filters,
  hidden: HIDDEN * FEATURES,
  hiddenBias: HIDDEN,
  output: DIGITS * HIDDEN,
  outputBias: DIGITS,
};

type Layer = keyof typeof LAYER_SIZES;
export type NetworkWeights = Record<Layer, Float32Array>;

export const WEIGHT_COUNT = Object.values(LAYER_SIZES).reduce((sum, size) => sum + size, 0);

/** Divide o vetor único de pesos em camadas, sem copiar memória. */
export function splitWeights(values: Float32Array): NetworkWeights {
  if (values.length !== WEIGHT_COUNT) throw new RangeError('Quantidade de pesos inesperada.');
  let start = 0;
  const next = (layer: Layer) => {
    start += LAYER_SIZES[layer];
    return values.subarray(start - LAYER_SIZES[layer], start);
  };
  return {
    conv1: next('conv1'),
    conv1Bias: next('conv1Bias'),
    conv2: next('conv2'),
    conv2Bias: next('conv2Bias'),
    hidden: next('hidden'),
    hiddenBias: next('hiddenBias'),
    output: next('output'),
    outputBias: next('outputBias'),
  };
}

/** Ativações de cada camada. São reaproveitadas entre leituras para não gerar lixo. */
export const createState = () => ({
  conv1: new Float32Array(3200),
  pool1: new Float32Array(800),
  pool1From: new Int32Array(800),
  conv2: new Float32Array(1024),
  pool2: new Float32Array(FEATURES),
  pool2From: new Int32Array(FEATURES),
  hidden: new Float32Array(HIDDEN),
  output: new Float32Array(DIGITS),
});
export type NetworkState = ReturnType<typeof createState>;

function patchSum(input: Float32Array, start: number, weights: Float32Array, offset: number, shape: ConvShape): number {
  const { channels, size, kernel } = shape;
  let sum = 0;
  let weight = offset;
  for (let channel = 0; channel < channels; channel++) {
    for (let row = 0; row < kernel; row++) {
      const from = start + channel * size * size + row * size;
      for (let col = 0; col < kernel; col++) sum += input[from + col] * weights[weight++];
    }
  }
  return sum;
}

export const outputSize = ({ size, kernel }: ConvShape) => size - kernel + 1;
export const filterSize = ({ channels, kernel }: ConvShape) => channels * kernel ** 2;

function convolve(
  input: Float32Array,
  shape: ConvShape,
  weights: Float32Array,
  bias: Float32Array,
  output: Float32Array,
) {
  const outSize = outputSize(shape);
  let out = 0;
  for (let filter = 0; filter < shape.filters; filter++) {
    for (let row = 0; row < outSize; row++) {
      for (let col = 0; col < outSize; col++) {
        const sum = patchSum(input, row * shape.size + col, weights, filter * filterSize(shape), shape);
        output[out++] = Math.max(0, sum + bias[filter]);
      }
    }
  }
}

/** Fica com o maior de cada bloco 2x2 e guarda de onde ele veio (usado no treino). */
function maxPool(input: Float32Array, channels: number, size: number, output: Float32Array, from: Int32Array) {
  let out = 0;
  for (let channel = 0; channel < channels; channel++) {
    for (let row = 0; row < size; row += 2) {
      for (let col = 0; col < size; col += 2) {
        const corner = (channel * size + row) * size + col;
        let best = corner;
        if (input[corner + 1] > input[best]) best = corner + 1;
        if (input[corner + size] > input[best]) best = corner + size;
        if (input[corner + size + 1] > input[best]) best = corner + size + 1;
        output[out] = input[best];
        from[out++] = best;
      }
    }
  }
}

function dense(input: Float32Array, weights: Float32Array, bias: Float32Array, output: Float32Array) {
  for (let out = 0; out < output.length; out++) {
    let sum = bias[out];
    const row = out * input.length;
    for (let i = 0; i < input.length; i++) sum += input[i] * weights[row + i];
    output[out] = sum;
  }
}

function softmax(values: Float32Array) {
  const top = Math.max(...values);
  let total = 0;
  for (let i = 0; i < values.length; i++) total += values[i] = Math.exp(values[i] - top);
  for (let i = 0; i < values.length; i++) values[i] /= total;
}

/** Devolve a probabilidade de cada dígito. O vetor é reutilizado na próxima chamada. */
export function forward(weights: NetworkWeights, input: Float32Array, state: NetworkState): Float32Array {
  convolve(input, CONV1, weights.conv1, weights.conv1Bias, state.conv1);
  maxPool(state.conv1, CONV1.filters, 20, state.pool1, state.pool1From);
  convolve(state.pool1, CONV2, weights.conv2, weights.conv2Bias, state.conv2);
  maxPool(state.conv2, CONV2.filters, 8, state.pool2, state.pool2From);
  dense(state.pool2, weights.hidden, weights.hiddenBias, state.hidden);
  for (let i = 0; i < HIDDEN; i++) state.hidden[i] = Math.max(0, state.hidden[i]);
  dense(state.hidden, weights.output, weights.outputBias, state.output);
  softmax(state.output);
  return state.output;
}
