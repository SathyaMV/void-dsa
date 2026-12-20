import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class BuildHeap {

    public static List<Integer> buildHeap(int[] values) { // @step enter
        List<Integer> heap = new ArrayList<>(); // @step init
        for (int x : values) { // @step loop
            heap.add(x); // @step push
            int i = heap.size() - 1; // @step init-i
            while (i > 0) { // @step up-loop
                int parent = (i - 1) / 2; // @step parent
                if (heap.get(parent) <= heap.get(i)) { // @step check-order
                    break; // @step stop
                }
                Collections.swap(heap, parent, i); // @step swap
                i = parent; // @step move-up
            }
        }
        return heap; // @step return
    }
}
