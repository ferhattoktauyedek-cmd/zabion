package tr.zabion.planlayici;

import android.app.*;
import android.content.*;

public class Alarm extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent n) {
        NotificationManager m = c.getSystemService(NotificationManager.class);
        m.createNotificationChannel(new NotificationChannel("plan", "Plan hatırlatmaları", NotificationManager.IMPORTANCE_HIGH));
        PendingIntent ac = PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
        m.notify(n.getIntExtra("id", 0), new Notification.Builder(c, "plan")
                .setSmallIcon(android.R.drawable.ic_popup_reminder)
                .setContentTitle(n.getStringExtra("b"))
                .setContentText(n.getStringExtra("m"))
                .setContentIntent(ac)
                .setAutoCancel(true)
                .build());
    }
}
