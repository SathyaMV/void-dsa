function subsets(nums) { // @step enter
  const result = []; // @step init-result
  const path = []; // @step init-path
  backtrack(nums, 0, path, result); // @step call
  return result; // @step return
}

function backtrack(nums, start, path, result) { // @step bt-enter
  result.push([...path]); // @step record
  for (let i = start; i < nums.length; i++) { // @step loop
    path.push(nums[i]); // @step choose
    backtrack(nums, i + 1, path, result); // @step explore
    path.pop(); // @step undo
  }
}
