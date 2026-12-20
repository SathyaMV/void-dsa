import java.util.List;

public class DeleteAt {

    public static List<Integer> deleteAt(List<Integer> arr, int index) { // @step enter
        for (int i = index; i < arr.size() - 1; i++) { // @step loop
            arr.set(i, arr.get(i + 1)); // @step shift
        }
        arr.remove(arr.size() - 1); // @step shrink
        return arr; // @step return
    }
}
