export type UpiPaymentParams = {
  payeeVpa: string;
  payeeName: string;
  amount: number;
  note: string;
  transactionId?: string;
};

export function buildUpiLink({ payeeVpa, payeeName, amount, note, transactionId }: UpiPaymentParams) {
  const params = new URLSearchParams({
    pa: payeeVpa,
    pn: payeeName,
    am: amount.toFixed(2),
    cu: 'INR',
    tn: note.slice(0, 80),
  });

  if (transactionId) {
    params.set('tr', transactionId.slice(0, 35));
  }

  return `upi://pay?${params.toString()}`;
}

export function isLikelyUpiVpa(value: string) {
  return /^[a-z0-9.\-_]{2,256}@[a-z][a-z0-9.\-_]{1,64}$/i.test(value.trim());
}
