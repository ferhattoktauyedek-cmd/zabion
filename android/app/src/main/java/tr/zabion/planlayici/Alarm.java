package tr.zabion.planlayici;

import android.app.*;
import android.content.*;

public class Alarm extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent n) {
        if (n.getBooleanExtra("sabah", false)) {
            Zamanlayici.sabahKur(c);
            SabahIsi.baslat(c);
            return;
        }
        NotificationManager m = c.getSystemService(NotificationManager.class);
        int no = n.getIntExtra("id", 0);
        Intent tekrar = new Intent(c, Alarm.class).putExtra("t", n.getStringExtra("t")).putExtra("b", n.getStringExtra("b")).putExtra("m", n.getStringExtra("m")).putExtra("id", no);
        if (n.getBooleanExtra("ertele", false)) {
            m.cancel(no);
            c.getSystemService(AlarmManager.class).setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, System.currentTimeMillis() + 600000,
                PendingIntent.getBroadcast(c, 2000 + no, tekrar, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
            return;
        }
        PendingIntent sonra = PendingIntent.getBroadcast(c, 1000 + no, new Intent(tekrar).putExtra("ertele", true), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        // Titreşim ayarı kanal açılınca kilitlendiği için yeni kanal kullanılır
        NotificationChannel k = new NotificationChannel("plan2", "Plan hatırlatmaları", NotificationManager.IMPORTANCE_HIGH);
        k.enableVibration(true);
        k.setVibrationPattern(new long[]{0, 400, 250, 400});
        m.deleteNotificationChannel("plan");
        m.createNotificationChannel(k);
        PendingIntent ac = PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
        m.notify(n.getIntExtra("id", 0), new Notification.Builder(c, "plan2")
                .setSmallIcon(R.drawable.ic_bildirim)
                .setColor(0xFF00A698)
                .setContentTitle(n.getStringExtra("t") != null ? n.getStringExtra("t") : "Sıradaki görevin var: " + n.getStringExtra("b"))
                .setContentText(n.getStringExtra("t") != null ? n.getStringExtra("m") : "Başlamaya hazır mısın? · " + n.getStringExtra("m"))
                .setStyle(new Notification.BigTextStyle().bigText(n.getStringExtra("t") != null ? n.getStringExtra("m") : "Başlamaya hazır mısın?\n" + n.getStringExtra("m")))
                .setContentIntent(ac)
                .addAction(new Notification.Action.Builder(null, "10 dk ertele", sonra).build())
                .setAutoCancel(true)
                .build());
    }
}
