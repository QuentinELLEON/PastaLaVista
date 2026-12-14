import { compareChains, formatReport } from './report';
import { trainDifficultyModel } from './training';

/* Outil hors application : `npm run ai:report -w @pastalavista/web`. */
console.log('Poids à recopier dans difficultyModel.weights.ts :');
console.log(JSON.stringify(trainDifficultyModel(), null, 2));
const { rules, ai } = compareChains();
console.log(formatReport(rules, ai));
