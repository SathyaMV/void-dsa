function minCoins(coins, amount) { // @step enter
  const ordered = [...coins].sort((a, b) => a - b); // @step sort
  let count = 0; // @step init-count
  let remaining = amount; // @step init-remaining
  for (let k = ordered.length - 1; k >= 0; k--) { // @step loop
    while (remaining >= ordered[k]) { // @step fit
      remaining -= ordered[k]; // @step take
      count++; // @step count
    }
  }
  return remaining === 0 ? count : -1; // @step return
}
