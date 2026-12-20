function containsDuplicate(nums) { // @step enter
  const seen = new Set(); // @step init-set
  for (const x of nums) { // @step loop
    if (seen.has(x)) { // @step check
      return true; // @step return-true
    }
    seen.add(x); // @step add
  }
  return false; // @step return-false
}
