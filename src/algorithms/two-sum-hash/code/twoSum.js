function twoSum(nums, target) { // @step enter
  const seen = new Map(); // @step init-map
  for (let i = 0; i < nums.length; i++) { // @step loop
    const need = target - nums[i]; // @step need
    if (seen.has(need)) { // @step check
      return [seen.get(need), i]; // @step return-found
    }
    seen.set(nums[i], i); // @step store
  }
  return []; // @step return-none
}
