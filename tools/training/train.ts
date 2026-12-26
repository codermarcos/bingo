/** Treina a rede com as amostras geradas. Uso: npm run train -- [épocas] [arquivo de saída] */
import { writeFileSync } from 'node:fs';
import { mostLikely } from '../../src/reader/classifier.ts';
import { createState, forward, INPUT_SIZE, splitWeights, WEIGHT_COUNT } from '../../src/reader/network.ts';
import { createBackpropagation } from './backpropagation.ts';
import { loadSamples, readSample, type Samples } from './samples.ts';

const BATCH = 32;
const LEARNING_RATE = 0.002;

const epochs = Number(process.argv[2] ?? 5);
const output = process.argv[3] ?? 'src/reader/weights.bin';

const values = new Float32Array(WEIGHT_COUNT);
const gradients = new Float32Array(WEIGHT_COUNT);
const momentum = new Float32Array(WEIGHT_COUNT);
const variance = new Float32Array(WEIGHT_COUNT);
const weights = splitWeights(values);
const backpropagate = createBackpropagation(weights, splitWeights(gradients));
const input = new Float32Array(INPUT_SIZE ** 2);

const gaussian = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());

/** Inicialização de He: mantém a escala do sinal ao passar pelas camadas. */
function initialize(layer: Float32Array, inputs: number) {
  layer.forEach((_, i) => (layer[i] = Math.sqrt(2 / inputs) * gaussian()));
}

/** Passo do otimizador Adam. */
function update(step: number, rate: number) {
  const momentumScale = 1 - 0.9 ** step;
  const varianceScale = 1 - 0.999 ** step;
  for (let i = 0; i < WEIGHT_COUNT; i++) {
    const gradient = gradients[i] / BATCH;
    momentum[i] = 0.9 * momentum[i] + 0.1 * gradient;
    variance[i] = 0.999 * variance[i] + 0.001 * gradient ** 2;
    values[i] -= (rate * momentum[i]) / momentumScale / (Math.sqrt(variance[i] / varianceScale) + 1e-8);
  }
}

function shuffle(order: Uint32Array) {
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
}

function accuracy(samples: Samples): number {
  const state = createState();
  let correct = 0;
  samples.labels.forEach((_, i) => {
    const label = readSample(samples, i, input);
    if (mostLikely([...forward(weights, input, state)]) === label) correct++;
  });
  return correct / samples.labels.length;
}

initialize(weights.conv1, 25);
initialize(weights.conv2, 72);
initialize(weights.hidden, 256);
initialize(weights.output, 48);

const train = loadSamples('train');
const test = loadSamples('test');
const order = Uint32Array.from(train.labels, (_, i) => i);
const batches = Math.floor(order.length / BATCH);
let step = 0;

for (let epoch = 1; epoch <= epochs; epoch++) {
  shuffle(order);
  let loss = 0;
  for (let batch = 0; batch < batches; batch++) {
    gradients.fill(0);
    for (let i = 0; i < BATCH; i++) loss += backpropagate(input, readSample(train, order[batch * BATCH + i], input));
    step++;
    const progress = step / (epochs * batches);
    update(step, LEARNING_RATE * (0.5 + 0.5 * Math.cos(Math.PI * progress)) + 1e-5);
  }
  const percent = (100 * accuracy(test)).toFixed(2);
  console.log(`época ${epoch}: perda ${(loss / (batches * BATCH)).toFixed(4)}, acerto em fontes novas ${percent}%`);
}

writeFileSync(output, new Uint8Array(values.buffer));
console.log(`Pesos gravados em ${output}`);
