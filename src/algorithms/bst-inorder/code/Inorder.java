import java.util.ArrayList;
import java.util.List;

class TreeNode {
    int val;
    TreeNode left;
    TreeNode right;

    TreeNode(int val) {
        this.val = val;
    }
}

public class Inorder {

    public static List<Integer> inorder(TreeNode root) { // @step start
        List<Integer> out = new ArrayList<>(); // @step init-out
        visit(root, out); // @step call
        return out; // @step return
    }

    static void visit(TreeNode node, List<Integer> out) { // @step enter
        if (node == null) { // @step check-null
            return; // @step return-null
        }
        visit(node.left, out); // @step go-left
        out.add(node.val); // @step record
        visit(node.right, out); // @step go-right
    }
}
