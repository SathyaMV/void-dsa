class TreeNode {
    int val;
    TreeNode left;
    TreeNode right;

    TreeNode(int val) {
        this.val = val;
    }
}

public class BstSearch {

    public static boolean search(TreeNode root, int target) { // @step enter
        TreeNode curr = root; // @step init
        while (curr != null) { // @step loop
            if (target == curr.val) { // @step check-equal
                return true; // @step return-true
            }
            if (target < curr.val) { // @step check-less
                curr = curr.left; // @step go-left
            } else {
                curr = curr.right; // @step go-right
            }
        }
        return false; // @step return-false
    }
}
