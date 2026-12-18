import observed from '../data/eg-world-summary.json';
export function hasObservedTrainer(id:number|null|undefined){return observed.trainerIds.some(value=>value===id)}
