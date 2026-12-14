import { useState } from 'react';
import { ADAPTATION_ENGINE, type EngineMode } from '../../shared/env';
import { createModelScorer, rulesScorer } from '../context/guidanceScorer';
import { StaticRulesEngine, type AdaptationEngine } from '../engine/engine';
import { GenerativeUiEngine } from '../engine/generative/generativeEngine';

const rulesEngine = new StaticRulesEngine();
const aiEngine = new GenerativeUiEngine(rulesEngine);
const modelScorer = createModelScorer();

/** Bascule entre la solution à règles (par défaut) et la solution avec IA, sur les mêmes signaux. */
export function useEngineMode(override?: AdaptationEngine) {
  const [mode, setMode] = useState<EngineMode>(ADAPTATION_ENGINE);
  const ai = mode === 'ai';
  return {
    mode,
    setMode,
    engine: override ?? (ai ? aiEngine : rulesEngine),
    scorer: ai ? modelScorer : rulesScorer,
  };
}
