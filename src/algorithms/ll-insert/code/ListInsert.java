class ListNode {
    int val;
    ListNode next;

    ListNode(int val) {
        this.val = val;
    }
}

public class ListInsert {

    public static ListNode insertAt(ListNode head, int index, int value) { // @step enter
        ListNode node = new ListNode(value); // @step create
        if (index == 0) { // @step check-head
            node.next = head; // @step link-head
            return node; // @step return-new-head
        }
        ListNode prev = head; // @step init-prev
        for (int i = 0; i < index - 1; i++) { // @step walk-loop
            prev = prev.next; // @step walk
        }
        node.next = prev.next; // @step link-next
        prev.next = node; // @step link-prev
        return head; // @step return-head
    }
}
