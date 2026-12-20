class ListNode {
    int val;
    ListNode next;

    ListNode(int val) {
        this.val = val;
    }
}

public class ListDelete {

    public static ListNode deleteValue(ListNode head, int target) { // @step enter
        if (head.val == target) { // @step check-head
            return head.next; // @step return-next
        }
        ListNode prev = head; // @step init-prev
        while (prev.next != null) { // @step loop
            if (prev.next.val == target) { // @step check
                prev.next = prev.next.next; // @step unlink
                return head; // @step return-head
            }
            prev = prev.next; // @step advance
        }
        return head; // @step return-unchanged
    }
}
