import java.util.HashMap;
import java.util.Map;

class TrieNode {
    Map<Character, TrieNode> children = new HashMap<>();
    boolean isEnd;
}

public class InsertAll {

    public static TrieNode insertAll(String[] words) { // @step enter
        TrieNode root = new TrieNode(); // @step init-root
        for (String word : words) { // @step loop
            TrieNode node = root; // @step start-word
            for (char ch : word.toCharArray()) { // @step chars
                if (!node.children.containsKey(ch)) { // @step check-child
                    node.children.put(ch, new TrieNode()); // @step create
                }
                node = node.children.get(ch); // @step descend
            }
            node.isEnd = true; // @step mark-end
        }
        return root; // @step return
    }
}
