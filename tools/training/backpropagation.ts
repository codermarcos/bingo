import {
  CONV1,
  CONV2,
  type ConvShape,
  createState,
  DIGITS,
  FEATURES,
  filterSize,
  forward,
  HIDDEN,
  type NetworkWeights,
  outputSize,
} from '../../src/reader/network.ts';

/** Alvo um pouco abaixo de 1: evita que a rede fique confiante demais. */
const SMOOTHING = 0.005;

interface ConvPass {
  input: Float32Array;
  shape: ConvShape;
  weights: Float32Array;
  weightGradient: Float32Array;
  biasGradient: Float32Array;
}

function backPatch(pass: ConvPass, delta: number, start: number, offset: number, inputDelta?: Float32Array) {
  const { size, kernel } = pass.shape;
  for (let i = 0; i < filterSize(pass.shape); i++) {
    const channel = Math.floor(i / kernel ** 2);
    const row = Math.floor(i / kernel) % kernel;
    const at = start + (channel * size + row) * size + (i % kernel);
    pass.weightGradient[offset + i] += delta * pass.input[at];
    if (inputDelta) inputDelta[at] += delta * pass.weights[offset + i];
  }
}

function backConvolve(pass: ConvPass, delta: Float32Array, inputDelta?: Float32Array) {
  const { shape, biasGradient } = pass;
  const outSize = outputSize(shape);
  for (let out = 0; out < delta.length; out++) {
    if (delta[out] === 0) continue;
    const filter = Math.floor(out / outSize ** 2);
    const cell = out % outSize ** 2;
    const start = Math.floor(cell / outSize) * shape.size + (cell % outSize);
    biasGradient[filter] += delta[out];
    backPatch(pass, delta[out], start, filter * filterSize(shape), inputDelta);
  }
}

/** Camada densa: acumula os gradientes e devolve o erro para a camada anterior. */
function backDense(
  input: Float32Array,
  delta: Float32Array,
  weights: Float32Array,
  gradient: Float32Array,
): Float32Array {
  const inputDelta = new Float32Array(input.length);
  for (let out = 0; out < delta.length; out++) {
    if (delta[out] === 0) continue;
    const row = out * input.length;
    for (let i = 0; i < input.length; i++) {
      gradient[row + i] += delta[out] * input[i];
      inputDelta[i] += delta[out] * weights[row + i];
    }
  }
  return inputDelta;
}

/** Desfaz o max pool: o erro volta só para o pixel que venceu, se ele estava ativo. */
function backPool(pooled: Float32Array, from: Int32Array, delta: Float32Array, size: number): Float32Array {
  const target = new Float32Array(size);
  delta.forEach((value, i) => {
    if (pooled[i] > 0) target[from[i]] += value;
  });
  return target;
}

const addTo = (target: Float32Array, values: Float32Array) => {
  values.forEach((value, i) => (target[i] += value));
};

/** Cria a função que soma os gradientes de uma amostra e devolve a perda dela. */
export function createBackpropagation(weights: NetworkWeights, gradient: NetworkWeights) {
  const state = createState();
  return (input: Float32Array, label: number): number => {
    const output = forward(weights, input, state);
    const delta = output.map((p, digit) => p - (digit === label ? 1 - (DIGITS - 1) * SMOOTHING : SMOOTHING));
    addTo(gradient.outputBias, delta);

    const hiddenError = backDense(state.hidden, delta, weights.output, gradient.output);
    const hiddenDelta = hiddenError.map((value, i) => (i < HIDDEN && state.hidden[i] > 0 ? value : 0));
    addTo(gradient.hiddenBias, hiddenDelta);

    const pool2Delta = backDense(state.pool2, hiddenDelta, weights.hidden, gradient.hidden).subarray(0, FEATURES);
    const pool1Delta = new Float32Array(state.pool1.length);
    backConvolve(
      {
        input: state.pool1,
        shape: CONV2,
        weights: weights.conv2,
        weightGradient: gradient.conv2,
        biasGradient: gradient.conv2Bias,
      },
      backPool(state.pool2, state.pool2From, pool2Delta, state.conv2.length),
      pool1Delta,
    );
    backConvolve(
      { input, shape: CONV1, weights: weights.conv1, weightGradient: gradient.conv1, biasGradient: gradient.conv1Bias },
      backPool(state.pool1, state.pool1From, pool1Delta, state.conv1.length),
    );
    return -Math.log(output[label] + 1e-9);
  };
}
