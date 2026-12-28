package tr.zabion.planlayici;

import android.content.*;

public class Acilis extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent n) { Zamanlayici.kur(c); }
}
