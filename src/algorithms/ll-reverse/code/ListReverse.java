class ListNode {
    int val;
    ListNode next;

    ListNode(int val) {
        this.val = val;
    }
}

public class ListReverse {

    public static ListNode reverse(ListNode head) { // @step enter
        ListNode prev = null; // @step init-prev
        ListNode curr = head; // @step init-curr
        while (curr != null) { // @step loop
            ListNode nxt = curr.next; // @step save-next
            curr.next = prev; // @step flip
            prev = curr; // @step move-prev
            curr = nxt; // @step move-curr
        }
        return prev; // @step return
    }
}
