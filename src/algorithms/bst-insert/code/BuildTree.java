class TreeNode {
    int val;
    TreeNode left;
    TreeNode right;

    TreeNode(int val) {
        this.val = val;
    }
}

public class BuildTree {

    public static TreeNode buildTree(int[] values) { // @step build
        TreeNode root = null; // @step init-root
        for (int x : values) { // @step loop
            root = insert(root, x); // @step insert-call
        }
        return root; // @step return-root
    }

    static TreeNode insert(TreeNode node, int val) { // @step enter
        if (node == null) { // @step check-null
            return new TreeNode(val); // @step create
        }
        if (val < node.val) { // @step check-less
            node.left = insert(node.left, val); // @step go-left
        } else {
            node.right = insert(node.right, val); // @step go-right
        }
        return node; // @step return-node
    }
}
