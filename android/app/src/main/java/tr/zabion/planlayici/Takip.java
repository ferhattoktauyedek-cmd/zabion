package tr.zabion.planlayici;

import android.app.*;
import android.content.Intent;
import android.location.*;
import android.os.*;
import java.io.*;

// Koşu sırasında konumu ekran kapalıyken de dosyaya yazar
public class Takip extends Service implements LocationListener {
    @Override public IBinder onBind(Intent i) { return null; }

    @Override
    public int onStartCommand(Intent i, int f, int id) {
        NotificationManager m = getSystemService(NotificationManager.class);
        m.createNotificationChannel(new NotificationChannel("takip", "Koşu takibi", NotificationManager.IMPORTANCE_LOW));
        startForeground(950, new Notification.Builder(this, "takip").setSmallIcon(R.drawable.ic_bildirim)
                .setContentTitle("Koşu takip ediliyor").setContentText("Bitirmek için uygulamayı aç.")
                .setContentIntent(PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class), PendingIntent.FLAG_IMMUTABLE)).build());
        try {
            LocationManager l = getSystemService(LocationManager.class);
            l.removeUpdates(this);
            l.requestLocationUpdates(LocationManager.GPS_PROVIDER, 2000, 3, this, Looper.getMainLooper());
        } catch (Exception e) { stopSelf(); }
        return START_STICKY;
    }

    @Override
    public void onLocationChanged(Location k) {
        if (k.getAccuracy() > 30) return;
        try (FileWriter w = new FileWriter(new File(getFilesDir(), "iz.txt"), true)) {
            w.write(k.getLatitude() + "," + k.getLongitude() + "," + k.getTime() + "\n");
        } catch (IOException e) { android.util.Log.w("zb", e); }
    }
    @Override public void onProviderEnabled(String p) {}
    @Override public void onProviderDisabled(String p) {}
    @Override public void onStatusChanged(String p, int s, Bundle b) {}

    @Override
    public void onDestroy() { getSystemService(LocationManager.class).removeUpdates(this); }
}
