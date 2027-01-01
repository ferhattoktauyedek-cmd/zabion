package tr.zabion.planlayici;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import org.json.JSONArray;
import org.json.JSONObject;

// Hatırlatmaları telefona kurar. Liste saklanır, yeniden başlatınca tekrar kurulur.
public class Zamanlayici {
    private static final int AZAMI = 200;

    public static synchronized void kaydet(Context c, String liste) {
        c.getSharedPreferences("zb", 0).edit().putString("liste", liste).apply();
        kur(c);
    }

    public static synchronized void kur(Context c) {
        AlarmManager am = c.getSystemService(AlarmManager.class);
        sabahKur(c);
        for (int i = 0; i < AZAMI; i++) am.cancel(niyet(c, i, new Intent(c, Alarm.class)));
        try {
            JSONArray l = new JSONArray(c.getSharedPreferences("zb", 0).getString("liste", "[]"));
            long simdi = System.currentTimeMillis();
            for (int i = 0; i < l.length() && i < AZAMI; i++) {
                JSONObject o = l.getJSONObject(i);
                long t = o.getLong("t");
                if (t <= simdi) continue;
                Intent n = new Intent(c, Alarm.class).putExtra("b", o.getString("b")).putExtra("t", o.has("baslik") ? o.optString("baslik") : null).putExtra("m", o.getString("m")).putExtra("id", i);
                PendingIntent p = niyet(c, i, n);
                try { am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, p); }
                catch (SecurityException e) { am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, p); }
            }
        } catch (Exception e) { android.util.Log.w("zb", e); }
    }

    // Bir sonraki 05:00 incelemesini kurar
    public static void sabahKur(Context c) {
        AlarmManager am = c.getSystemService(AlarmManager.class);
        java.util.Calendar g = java.util.Calendar.getInstance();
        g.set(java.util.Calendar.HOUR_OF_DAY, 5);
        g.set(java.util.Calendar.MINUTE, 0);
        g.set(java.util.Calendar.SECOND, 0);
        g.set(java.util.Calendar.MILLISECOND, 0);
        if (g.getTimeInMillis() <= System.currentTimeMillis()) g.add(java.util.Calendar.DATE, 1);
        PendingIntent p = niyet(c, 901, new Intent(c, Alarm.class).putExtra("sabah", true));
        try { am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, g.getTimeInMillis(), p); }
        catch (SecurityException e) { am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, g.getTimeInMillis(), p); }
    }

    private static PendingIntent niyet(Context c, int id, Intent n) {
        return PendingIntent.getBroadcast(c, id, n, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
