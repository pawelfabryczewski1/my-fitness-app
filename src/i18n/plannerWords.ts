// Small helpers the planner's word lists share.
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const auNum = (n: number) => Math.round(n).toLocaleString('en-GB');
