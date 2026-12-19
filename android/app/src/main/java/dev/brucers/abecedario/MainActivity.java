package dev.brucers.abecedario;

import android.content.pm.ActivityInfo;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    // Los juegos están pensados en vertical: en un teléfono girado los botones quedan apretados.
    // En tabletas (lado corto >= 600 dp) hay espacio de sobra y se deja girar libremente.
    // Android 16 ignora de todos modos las restricciones de orientación en pantallas grandes.
    private static final int ANCHO_TABLETA_DP = 600;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        if (getResources().getConfiguration().smallestScreenWidthDp < ANCHO_TABLETA_DP) {
            setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
        }
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }
}
