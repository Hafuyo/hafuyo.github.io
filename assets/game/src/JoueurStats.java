import java.awt.Color;
import java.util.ArrayList;
import java.util.List;

public class JoueurStats {
    public static int argent = 0;
    public static final int PALIER_MAX = 10;
    public static final double MULTIPLICATEUR_MAX_PALIER = 2.2;

    public static final List<VaisseauType> VAISSEAUX = new ArrayList<>();
    public static final boolean[] DEBLOQUES;
    public static final int[] PALIERS;
    public static int indexVaisseauActif = 0;

    static {
        VAISSEAUX.add(new VaisseauType(
                "Intercepteur", 0, 100, 1, Color.CYAN,
                "Obus à Zone", "ZONE_LENT"
        ));
        VAISSEAUX.add(new VaisseauType(
                "Faucon", 25000, 230, 3, Color.GREEN,
                "Rafale Perforante", "RAFALE_PERFORANTE"
        ));
        VAISSEAUX.add(new VaisseauType(
                "Cuirasse", 60000, 480, 7, Color.MAGENTA,
                "Bombardier Lourd", "BOMBARDIER_LOURD"
        ));
        VAISSEAUX.add(new VaisseauType(
                "Valkyrie", 150000, 980, 15, Color.YELLOW,
                "Salve Jumelle", "RAFALE_DOUBLE"
        ));
        VAISSEAUX.add(new VaisseauType(
                "Nova", 400000, 2000, 31, Color.ORANGE,
                "Onde Nova", "NOVA_CIRCULAIRE"
        ));
        VAISSEAUX.add(new VaisseauType(
                "Spectre", 1000000, 5000, 63, Color.PINK,
                "Rayon Eclair", "TIR_ECLAIR"
        ));
        VAISSEAUX.add(new VaisseauType(
                "Leviathan", 2500000, 11000, 127, Color.RED,
                "Cataclysme Lent", "OBUS_GEANT"
        ));

        int nb = VAISSEAUX.size();
        DEBLOQUES = new boolean[nb];
        PALIERS = new int[nb];
        DEBLOQUES[0] = true;
    }

    public static VaisseauType getVaisseauActif() {
        return VAISSEAUX.get(indexVaisseauActif);
    }

    public static int getPalier(int index) {
        if (index < 0 || index >= PALIERS.length) {
            return 0;
        }
        return PALIERS[index];
    }

    public static double getMultiplicateurPalier(int index) {
        int palier = Math.max(0, Math.min(PALIER_MAX, getPalier(index)));
        double incrementParPalier = (MULTIPLICATEUR_MAX_PALIER - 1.0) / PALIER_MAX;
        return 1.0 + (palier * incrementParPalier);
    }

    public static int getVieMaxPourIndex(int index) {
        VaisseauType v = VAISSEAUX.get(index);
        return Math.max(1, (int) Math.round(v.vieMax * getMultiplicateurPalier(index)));
    }

    public static int getDegatsPourIndex(int index) {
        VaisseauType v = VAISSEAUX.get(index);
        return Math.max(1, (int) Math.round(v.degats * getMultiplicateurPalier(index)));
    }

    public static int getVieMax() {
        return getVieMaxPourIndex(indexVaisseauActif);
    }

    public static int getDegats() {
        return getDegatsPourIndex(indexVaisseauActif);
    }

    public static int getPrixPalierSuivant(int index) {
        if (index < 0 || index >= VAISSEAUX.size()) {
            return 0;
        }
        int palierActuel = getPalier(index);
        if (palierActuel >= PALIER_MAX) {
            return 0;
        }

        int prixVaisseauSuivant = (index + 1 < VAISSEAUX.size())
                ? VAISSEAUX.get(index + 1).prix
                : (int) (VAISSEAUX.get(index).prix * 1.6);

        double budgetDernierPalier = Math.max(2000.0, prixVaisseauSuivant * 0.65);
        double ratioPalier = (palierActuel + 1) / (double) PALIER_MAX;
        double facteur = 0.12 + 0.88 * Math.pow(ratioPalier, 1.35);

        return Math.max(250, (int) Math.round(budgetDernierPalier * facteur));
    }

    public static boolean acheterOuSelectionner(int index) {
        if (index < 0 || index >= VAISSEAUX.size()) {
            return false;
        }
        if (DEBLOQUES[index]) {
            indexVaisseauActif = index;
            return true;
        }
        int prix = VAISSEAUX.get(index).prix;
        if (argent >= prix) {
            argent -= prix;
            DEBLOQUES[index] = true;
            indexVaisseauActif = index;
            return true;
        }
        return false;
    }

    public static boolean ameliorerPalier(int index) {
        if (index < 0 || index >= VAISSEAUX.size()) {
            return false;
        }
        if (!DEBLOQUES[index]) {
            return false;
        }
        int palierActuel = PALIERS[index];
        if (palierActuel >= PALIER_MAX) {
            return false;
        }
        int cout = getPrixPalierSuivant(index);
        if (argent >= cout) {
            argent -= cout;
            PALIERS[index] = palierActuel + 1;
            return true;
        }
        return false;
    }
}