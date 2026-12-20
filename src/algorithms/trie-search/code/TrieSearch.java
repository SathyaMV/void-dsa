import java.util.HashMap;
import java.util.Map;

class TrieNode {
    Map<Character, TrieNode> children = new HashMap<>();
    boolean isEnd;
}

public class TrieSearch {

    public static boolean search(TrieNode root, String word) { // @step enter
        TrieNode node = root; // @step init
        for (char ch : word.toCharArray()) { // @step chars
            if (!node.children.containsKey(ch)) { // @step check-child
                return false; // @step return-missing
            }
            node = node.children.get(ch); // @step descend
        }
        return node.isEnd; // @step return-end
    }
}
