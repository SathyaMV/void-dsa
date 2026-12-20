import java.util.List;

public class InsertAt {

    public static List<Integer> insertAt(List<Integer> arr, int index, int value) { // @step enter
        arr.add(0); // @step grow
        for (int i = arr.size() - 1; i > index; i--) { // @step loop
            arr.set(i, arr.get(i - 1)); // @step shift
        }
        arr.set(index, value); // @step place
        return arr; // @step return
    }
}
