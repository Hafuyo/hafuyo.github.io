public enum ResolutionJeu {
    MOBILE_450x800("450 x 800 (Mobile)", 450, 800),
    HD_540x960("540 x 960 (Grand)", 540, 960),
    TABLETTE_600x900("600 x 900 (Large)", 600, 900);

    public final String libelle;
    public final int largeur;
    public final int hauteur;

    ResolutionJeu(String libelle, int largeur, int hauteur) {
        this.libelle = libelle;
        this.largeur = largeur;
        this.hauteur = hauteur;
    }

    public ResolutionJeu suivante() {
        ResolutionJeu[] vals = values();
        return vals[(this.ordinal() + 1) % vals.length];
    }
}