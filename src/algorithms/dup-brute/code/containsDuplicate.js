function containsDuplicate(nums) { // @step enter
  for (let i = 0; i < nums.length; i++) { // @step outer
    for (let j = i + 1; j < nums.length; j++) { // @step inner
      if (nums[i] === nums[j]) { // @step check
        return true; // @step return-true
      }
    }
  }
  return false; // @step return-false
}
