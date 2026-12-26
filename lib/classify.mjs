import model from './model.generated.mjs';
import { features } from './features.mjs';
import { categories } from './categories.mjs';

const vocabulary = new Set(model.classes.flatMap(item => Object.keys(item.counts)));
const exampleCount = model.classes.reduce((sum, item) => sum + item.examples, 0);

export function classify(text) {
  const tokens = [...features(text)].filter(token => vocabulary.has(token));
  const scores = model.classes.map(item => {
    const normalization = Math.log(item.total + model.vocabularySize);
    const score = tokens.reduce(
      (sum, token) => sum + Math.log((item.counts[token] ?? 0) + 1) - normalization,
      Math.log(item.examples / exampleCount),
    );
    return { id: item.id, score };
  }).sort((first, second) => second.score - first.score);
  const strongest = scores[0];
  const temperature = 4 + Math.sqrt(tokens.length);
  const weights = scores.map(item => Math.exp((item.score - strongest.score) / temperature));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const alternatives = scores.map(({ id }, i) => ({
    id, label: categories[id]?.label ?? 'ข้อมูลยังไม่ชัดเจน', score: Math.round(weights[i] / total * 100),
  }));
  const review = strongest.id === 'unclear' || tokens.length < 8 || alternatives[0].score < 48;
  return {
    category: review ? null : { id: strongest.id, ...categories[strongest.id] },
    alternatives, review, model: model.version,
  };
}
