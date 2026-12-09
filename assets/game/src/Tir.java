public class Tir {
    public double x, y;
    public double vitesseY;
    public int degats;
    public int rayonExplosion; // 0 = pas de dégâts de zone
    public boolean perforant;

    public Tir(double x, double y, double vitesseY, int degats, int rayonExplosion, boolean perforant) {
        this.x = x;
        this.y = y;
        this.vitesseY = vitesseY;
        this.degats = degats;
        this.rayonExplosion = rayonExplosion;
        this.perforant = perforant;
    }
}