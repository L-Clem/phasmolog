// Local measurement, not a CI threshold. Keep the fixture and sample count
// constant across revisions. Run without other CPU-intensive tasks.
import { performance } from 'node:perf_hooks';
import { createHistory } from '../src/domain/rules/review.js';
import { newRound, factEvent } from '../src/domain/rules/engine.js';

const state = newRound();
const history = createHistory(state,0);
for (let i=1;i<=150;i++) {
  state.journal[i] = factEvent(i,i*5,{type:'age',level:i%10},1);
  history.record(state,i*5,{number:1});
}
const reader = history.freeze(760);
const times = [];
for (let i=0;i<110;i++) {
  const start = performance.now();
  reader.review(null,400+i);
  if (i>=10) times.push(performance.now()-start);
}
times.sort((a,b) => a-b);
console.log('Replay (100 samples, ms)',{p50:times[49].toFixed(2),p95:times[94].toFixed(2)});
