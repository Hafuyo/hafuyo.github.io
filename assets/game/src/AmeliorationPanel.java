import javax.swing.*;
import javax.swing.border.EmptyBorder;
import java.awt.*;

public class AmeliorationPanel extends JPanel {
    private final JLabel lblArgent;
    private final JButton[] boutonsAction;
    private final JButton[] boutonsPalier;
    private final JLabel[] labelsInfos;
    private final JLabel[] labelsUlt;

    public AmeliorationPanel(SpaceShooterFrame fenetre) {
        ResolutionJeu res = fenetre.getResolutionActuelle();
        setPreferredSize(new Dimension(res.largeur, res.hauteur));
        setBackground(Color.BLACK);
        setLayout(new BorderLayout(0, 10));
        setBorder(new EmptyBorder(15, 15, 15, 15));

        JPanel hautPanel = new JPanel();
        hautPanel.setLayout(new BoxLayout(hautPanel, BoxLayout.Y_AXIS));
        hautPanel.setBackground(Color.BLACK);

        JLabel titre = new JLabel("GARAGE & PALIERS", SwingConstants.CENTER);
        titre.setAlignmentX(Component.CENTER_ALIGNMENT);
        titre.setForeground(Color.WHITE);
        titre.setFont(new Font("Arial", Font.BOLD, 24));

        lblArgent = new JLabel("", SwingConstants.CENTER);
        lblArgent.setAlignmentX(Component.CENTER_ALIGNMENT);
        lblArgent.setForeground(Color.YELLOW);
        lblArgent.setFont(new Font("Arial", Font.BOLD, 16));
        lblArgent.setBorder(new EmptyBorder(6, 0, 4, 0));

        hautPanel.add(titre);
        hautPanel.add(lblArgent);
        add(hautPanel, BorderLayout.NORTH);

        JPanel listePanel = new JPanel();
        listePanel.setLayout(new BoxLayout(listePanel, BoxLayout.Y_AXIS));
        listePanel.setBackground(Color.BLACK);

        int count = JoueurStats.VAISSEAUX.size();
        boutonsAction = new JButton[count];
        boutonsPalier = new JButton[count];
        labelsInfos = new JLabel[count];
        labelsUlt = new JLabel[count];

        for (int i = 0; i < count; i++) {
            final int idx = i;
            VaisseauType v = JoueurStats.VAISSEAUX.get(i);

            JPanel carte = new JPanel();
            carte.setLayout(new BoxLayout(carte, BoxLayout.Y_AXIS));
            carte.setBackground(new Color(22, 24, 32));
            carte.setBorder(BorderFactory.createCompoundBorder(
                    BorderFactory.createLineBorder(v.couleur, 1),
                    new EmptyBorder(10, 12, 10, 12)
            ));

            carte.setLayout(new BoxLayout(carte, BoxLayout.Y_AXIS));
            carte.setBackground(new Color(22, 24, 32));
            carte.setBorder(BorderFactory.createCompoundBorder(
                    BorderFactory.createLineBorder(Color.DARK_GRAY, 1),
                    new EmptyBorder(10, 12, 10, 12)
            ));
            carte.setMaximumSize(new Dimension(Integer.MAX_VALUE, 130));
            carte.setAlignmentX(Component.CENTER_ALIGNMENT);

            labelsInfos[i] = new JLabel();
            labelsInfos[i].setAlignmentX(Component.CENTER_ALIGNMENT);
            labelsInfos[i].setForeground(Color.WHITE);
            labelsInfos[i].setFont(new Font("Arial", Font.BOLD, 12));

            labelsUlt[i] = new JLabel();
            labelsUlt[i].setAlignmentX(Component.CENTER_ALIGNMENT);
            labelsUlt[i].setForeground(Color.LIGHT_GRAY);
            labelsUlt[i].setFont(new Font("Arial", Font.ITALIC, 12));
            labelsUlt[i].setBorder(new EmptyBorder(2, 0, 6, 0));

            JPanel ligneBoutons = new JPanel(new FlowLayout(FlowLayout.CENTER, 8, 0));
            ligneBoutons.setOpaque(false);

            boutonsAction[i] = new JButton();
            boutonsAction[i].setFont(new Font("Arial", Font.BOLD, 12));
            boutonsAction[i].setFocusPainted(false);
            boutonsAction[i].addActionListener(e -> {
                JoueurStats.acheterOuSelectionner(idx);
                mettreAJourAffichage();
            });

            boutonsPalier[i] = new JButton();
            boutonsPalier[i].setFont(new Font("Arial", Font.BOLD, 12));
            boutonsPalier[i].setFocusPainted(false);
            boutonsPalier[i].addActionListener(e -> {
                JoueurStats.ameliorerPalier(idx);
                mettreAJourAffichage();
            });

            ligneBoutons.add(boutonsAction[i]);
            ligneBoutons.add(boutonsPalier[i]);

            carte.add(labelsInfos[i]);
            carte.add(labelsUlt[i]);
            carte.add(ligneBoutons);

            listePanel.add(carte);
            if (i < count - 1) {
                listePanel.add(Box.createRigidArea(new Dimension(0, 10)));
            }
        }

        JScrollPane scrollPane = new JScrollPane(listePanel);
        scrollPane.setBorder(BorderFactory.createLineBorder(Color.DARK_GRAY, 1));
        scrollPane.getViewport().setBackground(Color.BLACK);
        scrollPane.getVerticalScrollBar().setUnitIncrement(16);
        scrollPane.setHorizontalScrollBarPolicy(ScrollPaneConstants.HORIZONTAL_SCROLLBAR_NEVER);
        scrollPane.setVerticalScrollBarPolicy(ScrollPaneConstants.VERTICAL_SCROLLBAR_AS_NEEDED);

        add(scrollPane, BorderLayout.CENTER);

        JButton btnRetour = new JButton("RETOUR");
        btnRetour.setAlignmentX(Component.CENTER_ALIGNMENT);
        btnRetour.setBackground(Color.WHITE);
        btnRetour.setForeground(Color.BLACK);
        btnRetour.setFont(new Font("Arial", Font.BOLD, 16));
        btnRetour.setPreferredSize(new Dimension(200, 46));
        btnRetour.setFocusPainted(false);
        btnRetour.addActionListener(e -> fenetre.afficherMenu());

        JPanel basPanel = new JPanel(new FlowLayout(FlowLayout.CENTER));
        basPanel.setBackground(Color.BLACK);
        basPanel.add(btnRetour);
        add(basPanel, BorderLayout.SOUTH);

        mettreAJourAffichage();
    }

    public void mettreAJourAffichage() {
        lblArgent.setText("Argent disponible : " + JoueurStats.argent + " pts");

        for (int i = 0; i < JoueurStats.VAISSEAUX.size(); i++) {
            VaisseauType v = JoueurStats.VAISSEAUX.get(i);
            int palier = JoueurStats.getPalier(i);
            int vieActuelle = JoueurStats.getVieMaxPourIndex(i);
            int degatsActuels = JoueurStats.getDegatsPourIndex(i);
            double mult = JoueurStats.getMultiplicateurPalier(i);

            labelsInfos[i].setText(String.format(
                    "%s [Palier %d/%d, x%.2f] — PV: %d | DGT: %d",
                    v.nom, palier, JoueurStats.PALIER_MAX, mult, vieActuelle, degatsActuels
            ));
            labelsUlt[i].setText("Ult (10s) : " + v.nomUlt);

            if (JoueurStats.indexVaisseauActif == i) {
                boutonsAction[i].setText("ÉQUIPÉ");
                boutonsAction[i].setBackground(Color.GREEN);
                boutonsAction[i].setForeground(Color.BLACK);
            } else if (JoueurStats.DEBLOQUES[i]) {
                boutonsAction[i].setText("ÉQUIPER");
                boutonsAction[i].setBackground(Color.CYAN);
                boutonsAction[i].setForeground(Color.BLACK);
            } else {
                boolean peutAcheter = JoueurStats.argent >= v.prix;
                boutonsAction[i].setText("ACHETER (" + v.prix + ")");
                boutonsAction[i].setBackground(peutAcheter ? Color.ORANGE : Color.DARK_GRAY);
                boutonsAction[i].setForeground(peutAcheter ? Color.BLACK : Color.LIGHT_GRAY);
            }

            if (!JoueurStats.DEBLOQUES[i]) {
                boutonsPalier[i].setText("Palier bloqué");
                boutonsPalier[i].setEnabled(false);
                boutonsPalier[i].setBackground(Color.DARK_GRAY);
                boutonsPalier[i].setForeground(Color.GRAY);
            } else if (palier >= JoueurStats.PALIER_MAX) {
                boutonsPalier[i].setText("PALIER MAX (x2.2)");
                boutonsPalier[i].setEnabled(false);
                boutonsPalier[i].setBackground(new Color(70, 70, 90));
                boutonsPalier[i].setForeground(Color.YELLOW);
            } else {
                int coutPalier = JoueurStats.getPrixPalierSuivant(i);
                boolean peutAmeliorer = JoueurStats.argent >= coutPalier;
                boutonsPalier[i].setText("+1 Palier (" + coutPalier + ")");
                boutonsPalier[i].setEnabled(true);
                boutonsPalier[i].setBackground(peutAmeliorer ? Color.YELLOW : Color.DARK_GRAY);
                boutonsPalier[i].setForeground(peutAmeliorer ? Color.BLACK : Color.LIGHT_GRAY);
            }
        }
    }
}