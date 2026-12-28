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
        for (int i = 0; i < AZAMI; i++) am.cancel(niyet(c, i, new Intent(c, Alarm.class)));
        try {
            JSONArray l = new JSONArray(c.getSharedPreferences("zb", 0).getString("liste", "[]"));
            long simdi = System.currentTimeMillis();
            for (int i = 0; i < l.length() && i < AZAMI; i++) {
                JSONObject o = l.getJSONObject(i);
                long t = o.getLong("t");
                if (t <= simdi) continue;
                Intent n = new Intent(c, Alarm.class).putExtra("b", o.getString("b")).putExtra("m", o.getString("m")).putExtra("id", i);
                PendingIntent p = niyet(c, i, n);
                try { am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, p); }
                catch (SecurityException e) { am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, p); }
            }
        } catch (Exception e) { android.util.Log.w("zb", e); }
    }

    private static PendingIntent niyet(Context c, int id, Intent n) {
        return PendingIntent.getBroadcast(c, id, n, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
