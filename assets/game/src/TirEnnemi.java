public class TirEnnemi {
    public double x, y;
    public double vx, vy;
    public int degats;
    public boolean guide;
    public double vitesse;
    public int dureeVie;

    public TirEnnemi(double x, double y, double vx, double vy, int degats, boolean guide, double vitesse, int dureeVie) {
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.degats = degats;
        this.guide = guide;
        this.vitesse = vitesse;
        this.dureeVie = dureeVie;
    }

    public void mettreAJour(double cibleX, double cibleY) {
        dureeVie--;
        if (guide && dureeVie > 0) {
            double dx = cibleX - x;
            double dy = cibleY - y;
            double distance = Math.hypot(dx, dy);
            if (distance > 0) {
                double dirX = dx / distance;
                double dirY = dy / distance;
                // Virage progressif pour rester esquivable
                vx = vx * 0.96 + (dirX * vitesse) * 0.04;
                vy = vy * 0.96 + (dirY * vitesse) * 0.04;
            }
        }
        x += vx;
        y += vy;
    }

    public boolean estExpire() {
        return dureeVie <= 0;
    }
}