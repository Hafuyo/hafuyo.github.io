import java.awt.Color;

public class VaisseauType {
    public final String nom;
    public final int prix;
    public final int vieMax;
    public final int degats;
    public final Color couleur;
    public final String nomUlt;
    public final String modeUlt;

    public VaisseauType(String nom, int prix, int vieMax, int degats,
                        Color couleur, String nomUlt, String modeUlt) {
        this.nom = nom;
        this.prix = prix;
        this.vieMax = vieMax;
        this.degats = degats;
        this.couleur = couleur;
        this.nomUlt = nomUlt;
        this.modeUlt = modeUlt;
    }
}