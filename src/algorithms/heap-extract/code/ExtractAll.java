import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class ExtractAll {

    public static List<Integer> extractAll(List<Integer> heap) { // @step enter
        List<Integer> out = new ArrayList<>(); // @step init-out
        while (heap.size() > 0) { // @step loop
            out.add(heap.get(0)); // @step take-min
            int last = heap.remove(heap.size() - 1); // @step pop-last
            if (heap.size() > 0) { // @step check-empty
                heap.set(0, last); // @step move-last
                int i = 0; // @step init-i
                while (2 * i + 1 < heap.size()) { // @step down-loop
                    int l = 2 * i + 1, r = 2 * i + 2; // @step children
                    int smallest = i; // @step init-smallest
                    if (heap.get(l) < heap.get(smallest)) { // @step check-left
                        smallest = l; // @step pick-left
                    }
                    if (r < heap.size() && heap.get(r) < heap.get(smallest)) { // @step check-right
                        smallest = r; // @step pick-right
                    }
                    if (smallest == i) { // @step check-done
                        break; // @step stop
                    }
                    Collections.swap(heap, i, smallest); // @step swap
                    i = smallest; // @step move-down
                }
            }
        }
        return out; // @step return
    }
}
