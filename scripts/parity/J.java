import java.util.*;

/** Minimal JSON reader/writer for the parity harness (no dependencies). */
public final class J {
    private final String s;
    private int p;

    private J(String s) { this.s = s; }

    public static Object parse(String text) {
        J j = new J(text);
        Object v = j.value();
        return v;
    }

    private void ws() { while (p < s.length() && Character.isWhitespace(s.charAt(p))) p++; }

    private Object value() {
        ws();
        char c = s.charAt(p);
        if (c == '{') {
            p++;
            Map<String, Object> m = new LinkedHashMap<>();
            ws();
            if (s.charAt(p) == '}') { p++; return m; }
            while (true) {
                ws();
                String k = (String) value();
                ws(); p++; // :
                m.put(k, value());
                ws();
                if (s.charAt(p++) == '}') return m;
            }
        }
        if (c == '[') {
            p++;
            List<Object> l = new ArrayList<>();
            ws();
            if (s.charAt(p) == ']') { p++; return l; }
            while (true) {
                l.add(value());
                ws();
                if (s.charAt(p++) == ']') return l;
            }
        }
        if (c == '"') {
            StringBuilder b = new StringBuilder();
            p++;
            while (s.charAt(p) != '"') {
                char ch = s.charAt(p++);
                if (ch == '\\') {
                    char e = s.charAt(p++);
                    if (e == 'n') b.append('\n'); else if (e == 't') b.append('\t'); else if (e == 'u') { b.append((char) Integer.parseInt(s.substring(p, p + 4), 16)); p += 4; } else b.append(e);
                } else b.append(ch);
            }
            p++;
            return b.toString();
        }
        if (s.startsWith("true", p)) { p += 4; return Boolean.TRUE; }
        if (s.startsWith("false", p)) { p += 5; return Boolean.FALSE; }
        if (s.startsWith("null", p)) { p += 4; return null; }
        int start = p;
        while (p < s.length() && "+-0123456789.eE".indexOf(s.charAt(p)) >= 0) p++;
        String num = s.substring(start, p);
        if (num.contains(".") || num.contains("e") || num.contains("E")) return Double.parseDouble(num);
        return Long.parseLong(num);
    }

    // ---- readers
    @SuppressWarnings("unchecked")
    public static Object get(Object m, String k) { return ((Map<String, Object>) m).get(k); }
    public static int i(Object o) { return ((Number) o).intValue(); }
    public static String s(Object o) { return (String) o; }
    public static boolean b(Object o) { return (Boolean) o; }
    @SuppressWarnings("unchecked")
    public static List<Object> l(Object o) { return (List<Object>) o; }
    public static int[] ints(Object o) { List<Object> l = l(o); int[] a = new int[l.size()]; for (int k = 0; k < a.length; k++) a[k] = i(l.get(k)); return a; }
    public static int[][] intss(Object o) { List<Object> l = l(o); int[][] a = new int[l.size()][]; for (int k = 0; k < a.length; k++) a[k] = ints(l.get(k)); return a; }
    public static String[] strs(Object o) { List<Object> l = l(o); String[] a = new String[l.size()]; for (int k = 0; k < a.length; k++) a[k] = s(l.get(k)); return a; }
    public static List<Integer> list(Object o) { List<Integer> out = new ArrayList<>(); for (Object x : l(o)) out.add(i(x)); return out; }

    // ---- writer
    public static String out(Object o) {
        StringBuilder b = new StringBuilder();
        write(b, o);
        return b.toString();
    }

    private static void write(StringBuilder b, Object o) {
        if (o == null) b.append("null");
        else if (o instanceof Boolean || o instanceof Integer || o instanceof Long || o instanceof Short) b.append(o);
        else if (o instanceof Double || o instanceof Float) b.append(o);
        else if (o instanceof Character) write(b, o.toString());
        else if (o instanceof String) {
            b.append('"');
            for (char c : ((String) o).toCharArray()) { if (c == '"' || c == '\\') b.append('\\'); b.append(c); }
            b.append('"');
        } else if (o instanceof int[]) {
            int[] a = (int[]) o;
            b.append('[');
            for (int k = 0; k < a.length; k++) { if (k > 0) b.append(','); b.append(a[k]); }
            b.append(']');
        } else if (o instanceof int[][]) {
            int[][] a = (int[][]) o;
            b.append('[');
            for (int k = 0; k < a.length; k++) { if (k > 0) b.append(','); write(b, a[k]); }
            b.append(']');
        } else if (o instanceof Object[]) {
            Object[] a = (Object[]) o;
            b.append('[');
            for (int k = 0; k < a.length; k++) { if (k > 0) b.append(','); write(b, a[k]); }
            b.append(']');
        } else if (o instanceof Collection) {
            b.append('[');
            boolean first = true;
            for (Object x : (Collection<?>) o) { if (!first) b.append(','); first = false; write(b, x); }
            b.append(']');
        } else if (o instanceof Map) {
            b.append('{');
            boolean first = true;
            for (Map.Entry<?, ?> e : ((Map<?, ?>) o).entrySet()) {
                if (!first) b.append(',');
                first = false;
                write(b, String.valueOf(e.getKey()));
                b.append(':');
                write(b, e.getValue());
            }
            b.append('}');
        } else throw new IllegalArgumentException("Cannot serialise " + o.getClass());
    }
}
