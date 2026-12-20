function twoSum(nums, target) { // @step enter
  for (let i = 0; i < nums.length; i++) { // @step outer
    for (let j = i + 1; j < nums.length; j++) { // @step inner
      if (nums[i] + nums[j] === target) { // @step check
        return [i, j]; // @step return-found
      }
    }
  }
  return []; // @step return-none
}
