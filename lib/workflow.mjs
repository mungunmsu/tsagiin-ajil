export function splitPay(amount) {
  if (!Number.isSafeInteger(amount) || amount < 1000 || amount > 10000000) throw new Error('Invalid amount');
  const fee = Math.floor(amount / 10);
  return {gross:amount,fee,net:amount-fee};
}
export const transitions = {selected:{worker:'submitted'},submitted:{employer:'approved'},approved:{admin:'paid'}};
export function nextStatus(status,role) { const next=transitions[status]?.[role]; if (!next) throw new Error('Invalid transition'); return next; }
