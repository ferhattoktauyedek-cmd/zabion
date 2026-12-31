package tr.zabion.planlayici;

import android.app.*;
import android.app.job.*;
import android.content.*;
import android.os.Build;
import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;
import java.text.SimpleDateFormat;
import java.util.*;
import org.json.JSONArray;
import org.json.JSONObject;

// 05:00 incelemesi: takvimi yapay zekâya gönderir, cevabı onay için saklar.
public class SabahIsi extends JobService {
    public static void baslat(Context c) {
        c.getSharedPreferences("zb", 0).edit().putInt("deneme", 0).apply();
        JobInfo.Builder b = new JobInfo.Builder(905, new ComponentName(c, SabahIsi.class))
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setPersisted(true);
        if (Build.VERSION.SDK_INT >= 31) b.setExpedited(true);
        c.getSystemService(JobScheduler.class).schedule(b.build());
    }

    @Override
    public boolean onStartJob(final JobParameters is) {
        new Thread(() -> {
            SharedPreferences p = getSharedPreferences("zb", 0);
            try {
                JSONObject a = new JSONObject(p.getString("sabah", "{}"));
                String soru = a.optString("soru"), gmn = a.optString("gmn"), groq = a.optString("groq");
                if (soru.isEmpty() || (gmn.isEmpty() && groq.isEmpty())) {
                    bildir("Sabah incelemesi yapılamadı", "Uygulamayı açıp yapay zekâ anahtarını kontrol et.");
                    jobFinished(is, false);
                    return;
                }
                soru += "\nŞimdi: " + new SimpleDateFormat("yyyy-MM-dd HH:mm EEEE", new Locale("tr")).format(new Date());
                String cevap = null;
                if (!gmn.isEmpty()) try { cevap = gemini(gmn, soru); }
                    catch (Exception e) { if (groq.isEmpty()) throw e; }
                if (cevap == null) cevap = groq(groq, soru);
                JSONObject o = new JSONObject(cevap.substring(cevap.indexOf('{'), cevap.lastIndexOf('}') + 1));
                p.edit().putString("oneri", o.toString()).apply();
                bildir("Günaydın · Plan önerilerin hazır", o.optString("cevap", "Dokunup incele."));
                jobFinished(is, false);
            } catch (Exception e) {
                android.util.Log.w("zb", e);
                int d = p.getInt("deneme", 0) + 1;
                p.edit().putInt("deneme", d).apply();
                if (d >= 4) bildir("Sabah incelemesi yapılamadı", "Yapay zekâ yanıt vermedi. Uygulamadan tekrar sorabilirsin.");
                jobFinished(is, d < 4);
            }
        }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters is) { return true; }

    private static JSONObject gonder(String adres, String baslik, String deger, JSONObject govde) throws Exception {
        HttpURLConnection h = (HttpURLConnection) new URL(adres).openConnection();
        h.setRequestMethod("POST");
        h.setConnectTimeout(15000);
        h.setReadTimeout(60000);
        h.setDoOutput(true);
        h.setRequestProperty("Content-Type", "application/json");
        h.setRequestProperty(baslik, deger);
        try {
            try (OutputStream c = h.getOutputStream()) { c.write(govde.toString().getBytes("UTF-8")); }
            if (h.getResponseCode() != 200) throw new IOException("hata " + h.getResponseCode());
            try (InputStream g = h.getInputStream(); ByteArrayOutputStream c = new ByteArrayOutputStream()) {
                byte[] t = new byte[8192];
                for (int n; (n = g.read(t)) > 0; ) c.write(t, 0, n);
                return new JSONObject(c.toString("UTF-8"));
            }
        } finally { h.disconnect(); }
    }

    private static String gemini(String anahtar, String soru) throws Exception {
        JSONObject govde = new JSONObject()
                .put("contents", new JSONArray().put(new JSONObject().put("parts", new JSONArray().put(new JSONObject().put("text", soru)))))
                .put("generationConfig", new JSONObject().put("responseMimeType", "application/json"));
        JSONArray parca = gonder("https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent", "x-goog-api-key", anahtar, govde)
                .getJSONArray("candidates").getJSONObject(0).getJSONObject("content").getJSONArray("parts");
        StringBuilder t = new StringBuilder();
        for (int i = 0; i < parca.length(); i++) t.append(parca.getJSONObject(i).optString("text"));
        return t.toString();
    }

    private static String groq(String anahtar, String soru) throws Exception {
        JSONObject govde = new JSONObject()
                .put("model", "openai/gpt-oss-120b")
                .put("messages", new JSONArray().put(new JSONObject().put("role", "user").put("content", soru)))
                .put("response_format", new JSONObject().put("type", "json_object"));
        return gonder("https://api.groq.com/openai/v1/chat/completions", "Authorization", "Bearer " + anahtar, govde)
                .getJSONArray("choices").getJSONObject(0).getJSONObject("message").getString("content");
    }

    private void bildir(String baslik, String yazi) {
        NotificationManager m = getSystemService(NotificationManager.class);
        // Uyandırmaması için sessiz kanal
        m.createNotificationChannel(new NotificationChannel("sabah", "Sabah incelemesi", NotificationManager.IMPORTANCE_LOW));
        PendingIntent ac = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
        m.notify(901, new Notification.Builder(this, "sabah")
                .setSmallIcon(R.drawable.ic_bildirim)
                .setColor(0xFF00A698)
                .setContentTitle(baslik)
                .setContentText(yazi)
                .setStyle(new Notification.BigTextStyle().bigText(yazi))
                .setContentIntent(ac)
                .setAutoCancel(true)
                .build());
    }
}
