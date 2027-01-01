package tr.zabion.planlayici;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.speech.RecognizerIntent;
import android.webkit.*;
import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.*;
import java.util.regex.*;

public class MainActivity extends Activity {
    private ValueCallback<Uri[]> dosya;
    private WebView ekran;

    // Her APK sürümünün kendi klasörü: yeni APK eski indirilenleri kullanmaz
    private File klasor() {
        return new File(getFilesDir(), "panel-" + BuildConfig.VERSION_CODE);
    }

    private byte[] indir(String ad) throws IOException {
        URL u = new URL("https://" + BuildConfig.SAHIP + ".github.io/" + BuildConfig.DEPO
                + "/planlayici/" + ad + "?t=" + System.currentTimeMillis());
        HttpURLConnection h = (HttpURLConnection) u.openConnection();
        h.setConnectTimeout(4000);
        h.setReadTimeout(4000);
        h.setUseCaches(false);
        try {
            if (h.getResponseCode() != 200) throw new IOException("hata " + h.getResponseCode());
            try (InputStream g = h.getInputStream(); ByteArrayOutputStream c = new ByteArrayOutputStream()) {
                byte[] t = new byte[8192];
                for (int n; (n = g.read(t)) > 0; ) c.write(t, 0, n);
                return c.toByteArray();
            }
        } finally { h.disconnect(); }
    }

    // Önce hepsini indirir; biri bile eksikse eldeki sürüm kalır
    private void guncelle() {
        try {
            Map<String, byte[]> yeni = new LinkedHashMap<>();
            byte[] panel = indir("panel.html");
            String metin = new String(panel, "UTF-8");
            if (!metin.trim().endsWith("</html>")) return;
            Matcher m = Pattern.compile("<script src=\"([a-z0-9_-]+\\.js)\"").matcher(metin);
            while (m.find()) yeni.put(m.group(1), indir(m.group(1)));
            yeni.put("panel.html", panel);
            File k = klasor();
            k.mkdirs();
            for (Map.Entry<String, byte[]> e : yeni.entrySet())
                try (FileOutputStream f = new FileOutputStream(new File(k, e.getKey() + ".yeni"))) { f.write(e.getValue()); }
            for (String ad : yeni.keySet()) new File(k, ad + ".yeni").renameTo(new File(k, ad));
        } catch (IOException e) { android.util.Log.i("zb", "güncellenemedi: " + e); }
    }

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        Zamanlayici.kur(getApplicationContext());
        if (Build.VERSION.SDK_INT >= 33)
            requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 1);
        final String host = BuildConfig.SAHIP + ".github.io";
        WebView w = new WebView(this);
        ekran = w;
        w.setFitsSystemWindows(true);
        w.getSettings().setJavaScriptEnabled(true);
        w.getSettings().setDomStorageEnabled(true);
        w.addJavascriptInterface(new Object() {
            @JavascriptInterface
            public void kur(String liste) { Zamanlayici.kaydet(getApplicationContext(), liste); }
            @JavascriptInterface
            public void bildir(String baslik, String metin) {
                new Alarm().onReceive(getApplicationContext(), new Intent().putExtra("t", baslik).putExtra("b", "").putExtra("m", metin).putExtra("id", 900));
            }
            @JavascriptInterface
            public void sabahKaydet(String j) { getSharedPreferences("zb", 0).edit().putString("sabah", j).apply(); }
            @JavascriptInterface
            public String sabahOku() { return getSharedPreferences("zb", 0).getString("oneri", ""); }
            @JavascriptInterface
            public void sabahSil() { getSharedPreferences("zb", 0).edit().remove("oneri").apply(); }
            @JavascriptInterface
            public boolean takipBasla() {
                if (checkSelfPermission("android.permission.ACCESS_FINE_LOCATION") != 0) {
                    requestPermissions(new String[]{"android.permission.ACCESS_FINE_LOCATION", "android.permission.ACCESS_COARSE_LOCATION"}, 4);
                    return false;
                }
                new File(getFilesDir(), "iz.txt").delete();
                startForegroundService(new Intent(MainActivity.this, Takip.class));
                return true;
            }
            @JavascriptInterface
            public void takipDur() { stopService(new Intent(MainActivity.this, Takip.class)); }
            @JavascriptInterface
            public String takipOku() {
                try { return new String(java.nio.file.Files.readAllBytes(new File(getFilesDir(), "iz.txt").toPath()), "UTF-8"); }
                catch (IOException e) { return ""; }
            }
            @JavascriptInterface
            public void dinle() {
                runOnUiThread(() -> {
                    Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
                            .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                            .putExtra(RecognizerIntent.EXTRA_LANGUAGE, "tr-TR");
                    try { startActivityForResult(i, 3); }
                    catch (Exception e) { android.widget.Toast.makeText(MainActivity.this, "Ses tanıma bulunamadı", android.widget.Toast.LENGTH_LONG).show(); }
                });
            }
        }, "ZB");
        w.setWebViewClient(new WebViewClient() {
            // Panel dosyaları uygulamanın içinden verilir, internetsiz açılır
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                String yol = u.getPath();
                if (!host.equals(u.getHost()) || yol == null || !yol.startsWith("/planlayici/")) return null;
                try {
                    String tur = yol.endsWith(".js") ? "text/javascript" : "text/html";
                    File f = new File(klasor(), yol.substring("/planlayici/".length()));
                    InputStream g = f.isFile() ? new FileInputStream(f) : getAssets().open(yol.substring(1));
                    return new WebResourceResponse(tur, "utf-8", g);
                } catch (IOException e) { return null; }
            }
            // Uygulamanın içinde yalnız panel açılır
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return !host.equals(r.getUrl().getHost());
            }
        });
        w.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onGeolocationPermissionsShowPrompt(String o, GeolocationPermissions.Callback c) {
                boolean izin = checkSelfPermission("android.permission.ACCESS_FINE_LOCATION") == 0;
                if (!izin) requestPermissions(new String[]{"android.permission.ACCESS_FINE_LOCATION", "android.permission.ACCESS_COARSE_LOCATION"}, 4);
                c.invoke(o, izin, false);
            }
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> c, FileChooserParams p) {
                if (dosya != null) dosya.onReceiveValue(null);
                dosya = c;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT).setType("*/*").addCategory(Intent.CATEGORY_OPENABLE);
                try { startActivityForResult(i, 2); }
                catch (Exception e) { dosya = null; return false; }
                return true;
            }
        });
        setContentView(w);
        new Thread(() -> {
            guncelle();
            runOnUiThread(() -> w.loadUrl("https://" + host + "/planlayici/panel.html"));
        }).start();
    }

    // Uygulama açıkken bildirime dokunulursa öneriyi gösterir
    @Override
    protected void onResume() {
        super.onResume();
        if (ekran != null) ekran.evaluateJavascript("window.zbSabah&&zbSabah()", null);
    }

    @Override
    protected void onActivityResult(int kod, int sonuc, Intent d) {
        if (kod == 3 && d != null) {
            ArrayList<String> s = d.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            if (s != null && !s.isEmpty()) ekran.evaluateJavascript("window.zbSes&&zbSes(" + org.json.JSONObject.quote(s.get(0)) + ")", null);
        }
        if (kod == 2 && dosya != null) {
            dosya.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(sonuc, d));
            dosya = null;
        }
    }
}
