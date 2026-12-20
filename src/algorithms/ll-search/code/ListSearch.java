class ListNode {
    int val;
    ListNode next;

    ListNode(int val) {
        this.val = val;
    }
}

public class ListSearch {

    public static int search(ListNode head, int target) { // @step enter
        ListNode curr = head; // @step init-curr
        int index = 0; // @step init-index
        while (curr != null) { // @step loop
            if (curr.val == target) { // @step check
                return index; // @step return-found
            }
            curr = curr.next; // @step advance
            index++; // @step inc-index
        }
        return -1; // @step return-not-found
    }
}
