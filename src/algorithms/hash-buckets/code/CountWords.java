import java.util.ArrayList;
import java.util.List;

class Entry {
    String key;
    int count;

    Entry(String key) {
        this.key = key;
    }
}

public class CountWords {

    static int hashOf(String key, int size) { // @step hash-enter
        int h = 0; // @step hash-init
        for (char ch : key.toCharArray()) { // @step hash-loop
            h = (h * 31 + ch) % size; // @step hash-mix
        }
        return h; // @step hash-return
    }

    public static List<List<Entry>> countWords(String[] words, int size) { // @step enter
        List<List<Entry>> buckets = new ArrayList<>(); // @step init-buckets
        for (int i = 0; i < size; i++) { // @step make-loop
            buckets.add(new ArrayList<>()); // @step make-bucket
        }
        for (String word : words) { // @step loop
            int b = hashOf(word, size); // @step hash-call
            Entry entry = null; // @step init-entry
            for (Entry e : buckets.get(b)) { // @step scan
                if (e.key.equals(word)) { // @step scan-check
                    entry = e; // @step scan-hit
                }
            }
            if (entry == null) { // @step check-new
                entry = new Entry(word); // @step create
                buckets.get(b).add(entry); // @step append
            }
            entry.count++; // @step increment
        }
        return buckets; // @step return
    }
}
