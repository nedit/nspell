// ── Built-in document templates (inline JS, no server needed) ────────────────

export interface Template {
  id: string;
  name: string;
  category: TemplateCategory;
  preview: string;      // first few lines shown on the card
  content: string;      // full template text
  isUser?: boolean;     // true = saved by user in localStorage
}

export type TemplateCategory =
  | 'All' | 'Letter' | 'Report' | 'Finance'
  | 'Meeting' | 'Business' | 'Academic'
  | 'Personal' | 'Creative' | 'Legal';

export const CATEGORIES: TemplateCategory[] = [
  'All', 'Letter', 'Report', 'Finance', 'Meeting',
  'Business', 'Academic', 'Personal', 'Creative', 'Legal',
];

export type TemplateLang = 'el' | 'en';

export const BUILTIN_TEMPLATES_EL: Template[] = [
  {
    id: 'cv', name: 'Επαγγελματικό Βιογραφικό', category: 'Letter',
    preview: 'Ονοματεπώνυμο\nemail@example.com',
    content: `ΟΝΟΜΑΤΕΠΩΝΥΜΟ
Διεύθυνση
Πόλη, Ταχυδρομικός Κώδικας
Τηλέφωνο · Email

────────────────────────────────

ΕΠΑΓΓΕΛΜΑΤΙΚΟ ΠΡΟΦΙΛ
Επαγγελματίας με … χρόνια εμπειρίας στον τομέα … Αποδεδειγμένο ιστορικό επιτυχίας στο … Με πάθος για …

ΕΡΓΑΣΙΑΚΗ ΕΜΠΕΙΡΙΑ

Θέση Εργασίας — Εταιρεία
Ημερομηνία Έναρξης – Ημερομηνία Λήξης
• Βασική αρμοδιότητα ή επίτευγμα
• Βασική αρμοδιότητα ή επίτευγμα
• Βασική αρμοδιότητα ή επίτευγμα

Θέση Εργασίας — Εταιρεία
Ημερομηνία Έναρξης – Ημερομηνία Λήξης
• Βασική αρμοδιότητα ή επίτευγμα
• Βασική αρμοδιότητα ή επίτευγμα

ΕΚΠΑΙΔΕΥΣΗ

Πτυχίο — Πανεπιστήμιο
Έτος Αποφοίτησης

ΔΕΞΙΟΤΗΤΕΣ
• Δεξιότητα 1 · Δεξιότητα 2 · Δεξιότητα 3
• Δεξιότητα 4 · Δεξιότητα 5 · Δεξιότητα 6

ΓΛΩΣΣΕΣ
• Γλώσσα 1 — Επίπεδο
• Γλώσσα 2 — Επίπεδο`,
  },
  {
    id: 'cover-letter', name: 'Συνοδευτική Επιστολή', category: 'Letter',
    preview: 'Ονοματεπώνυμο\nΘέση Εργασίας',
    content: `Ονοματεπώνυμο
Διεύθυνση
Πόλη, Ταχυδρομικός Κώδικας
Ημερομηνία

Όνομα Υπευθύνου Προσλήψεων
Εταιρεία
Διεύθυνση Εταιρείας

Αγαπητέ/ή …,

Σας γράφω για να εκφράσω το ενδιαφέρον μου για τη θέση … στην εταιρεία … Με το υπόβαθρό μου στον τομέα … είμαι σίγουρος/η ότι μπορώ να συμβάλω ουσιαστικά στην ομάδα σας.

Στην προηγούμενη θέση μου στην εταιρεία … πέτυχα … Αυτή η εμπειρία μου έδωσε τις δεξιότητες …

Με ελκύει ιδιαίτερα η εταιρεία σας λόγω … Πιστεύω ότι τα προσόντα μου ταιριάζουν με τους στόχους της ομάδας σας.

Θα χαρούσα να συζητήσουμε πώς η εμπειρία και οι δεξιότητές μου μπορούν να ωφελήσουν την εταιρεία σας. Σας ευχαριστώ για την εξέταση της αίτησής μου.

Με εκτίμηση,
Ονοματεπώνυμο`,
  },
  {
    id: 'formal-letter', name: 'Επίσημη Επιστολή', category: 'Letter',
    preview: 'Ονοματεπώνυμο\nΔιεύθυνση\nΠόλη',
    content: `Ονοματεπώνυμο
Τίτλος
Εταιρεία
Διεύθυνση
Πόλη, Ταχυδρομικός Κώδικας

Ημερομηνία

Όνομα Παραλήπτη
Τίτλος Παραλήπτη
Εταιρεία Παραλήπτη
Διεύθυνση

Θέμα: Σύντομη περιγραφή θέματος

Αγαπητέ/ή …,

Σας γράφω σχετικά με … Σκοπός της επιστολής αυτής είναι …

Στη δεύτερη παράγραφο, αναφέρετε λεπτομέρειες, πλαίσιο ή υποστηρικτικές πληροφορίες.

Στην τρίτη παράγραφο, αναφέρετε τις ενέργειες που ζητάτε ή τα επόμενα βήματα.

Σας ευχαριστώ για τον χρόνο σας. Αναμένω την απάντησή σας.

Με εκτίμηση,

Ονοματεπώνυμο
Τίτλος`,
  },
  {
    id: 'resignation', name: 'Επιστολή Παραίτησης', category: 'Letter',
    preview: 'Παραίτηση\nΕπιστολή',
    content: `Ονοματεπώνυμο
Ημερομηνία

Όνομα Διευθυντή
Εταιρεία

Αγαπητέ/ή …,

Σας γράφω για να σας ενημερώσω επίσημα για την παραίτησή μου από τη θέση … στην εταιρεία … με ισχύ από … (συνήθως 2 εβδομάδες από σήμερα).

Εκτίμησα τον χρόνο μου στην εταιρεία και τις ευκαιρίες επαγγελματικής ανάπτυξης. Δεσμεύομαι να διασφαλίσω ομαλή μετάβαση και είμαι στη διάθεσή σας για την παράδοση εργασιών.

Σας ευχαριστώ για την υποστήριξη και την καθοδήγησή σας.

Με εκτίμηση,
Ονοματεπώνυμο`,
  },
  {
    id: 'business-report', name: 'Επιχειρηματική Αναφορά', category: 'Report',
    preview: 'Αναφορά\nΤίτλος',
    content: `ΤΙΤΛΟΣ ΑΝΑΦΟΡΑΣ
Συντάκτης: Ονοματεπώνυμο
Ημερομηνία: Ημερομηνία
Τμήμα: Τμήμα

────────────────────────────────

1. ΣΥΝΟΨΗ
Σύντομη επισκόπηση του σκοπού της αναφοράς, βασικών ευρημάτων και συστάσεων — 2-3 προτάσεις.

2. ΕΙΣΑΓΩΓΗ
Ιστορικό πλαίσιο. Γιατί δημιουργήθηκε αυτή η αναφορά. Εύρος και στόχοι.

3. ΜΕΘΟΔΟΛΟΓΙΑ
Πώς συλλέχθηκαν τα δεδομένα. Πηγές, χρονικό πλαίσιο, εργαλεία.

4. ΕΥΡΗΜΑΤΑ
4.1 Τομέας Ευρημάτων 1
Λεπτομέρειες και δεδομένα που υποστηρίζουν αυτό το εύρημα.

4.2 Τομέας Ευρημάτων 2
Λεπτομέρειες και δεδομένα που υποστηρίζουν αυτό το εύρημα.

5. ΑΝΑΛΥΣΗ
Ερμηνεία ευρημάτων. Τάσεις, συγκρίσεις, επιπτώσεις.

6. ΣΥΣΤΑΣΕΙΣ
• Σύσταση 1
• Σύσταση 2
• Σύσταση 3

7. ΣΥΜΠΕΡΑΣΜΑ
Σύνοψη βασικών σημείων και επόμενα βήματα.

────────────────────────────────
Παράρτημα / Αναφορές`,
  },
  {
    id: 'weekly-status', name: 'Εβδομαδιαία Αναφορά Προόδου', category: 'Report',
    preview: 'Εβδομαδιαία\nΑναφορά\nΠροόδου',
    content: `ΕΒΔΟΜΑΔΙΑΙΑ ΑΝΑΦΟΡΑ ΠΡΟΟΔΟΥ
Εβδομάδα: Εύρος Ημερομηνιών
Συντάκτης: Ονοματεπώνυμο
Ομάδα: Όνομα Ομάδας

═══════════════════════════════

✅ ΟΛΟΚΛΗΡΩΘΗΚΑΝ ΑΥΤΗ ΤΗΝ ΕΒΔΟΜΑΔΑ
• Εργασία ή ορόσημο που ολοκληρώθηκε
• Εργασία ή ορόσημο που ολοκληρώθηκε
• Εργασία ή ορόσημο που ολοκληρώθηκε

🔄 ΣΕ ΕΞΕΛΙΞΗ
• Εργασία — ποσοστό ολοκλήρωσης ή σχόλιο
• Εργασία — ποσοστό ολοκλήρωσης ή σχόλιο

📋 ΠΡΟΓΡΑΜΜΑΤΙΣΜΕΝΑ ΓΙΑ ΤΗΝ ΕΠΟΜΕΝΗ ΕΒΔΟΜΑΔΑ
• Προσεχής εργασία ή στόχος
• Προσεχής εργασία ή στόχος

⚠️ ΕΜΠΟΔΙΑ / ΚΙΝΔΥΝΟΙ
• Περιγραφή εμποδίου και τι απαιτείται για την επίλυσή του

📊 ΒΑΣΙΚΟΙ ΔΕΙΚΤΕΣ
• Δείκτης 1: Τιμή
• Δείκτης 2: Τιμή`,
  },
  {
    id: 'invoice', name: 'Τιμολόγιο', category: 'Finance',
    preview: 'ΤΙΜΟΛΟΓΙΟ\n#',
    content: `ΤΙΜΟΛΟΓΙΟ

Αριθμός: ΤΙΜ-001
Ημερομηνία: Ημερομηνία
Ημερομηνία Λήξης: Ημερομηνία Πληρωμής

────────────────────────────────

ΑΠΟ:
Επωνυμία Εταιρείας
Διεύθυνση
ΑΦΜ: XXXXXXXXX

ΠΡΟΣ:
Επωνυμία Πελάτη
Διεύθυνση Πελάτη
ΑΦΜ Πελάτη

────────────────────────────────

ΥΠΗΡΕΣΙΕΣ / ΠΡΟΪΟΝΤΑ:

Περιγραφή                      Ποσ.   Τιμή Μονάδας   Σύνολο
─────────────────────────────────────────────────────────
Υπηρεσία ή Προϊόν 1            1      €0,00          €0,00
Υπηρεσία ή Προϊόν 2            1      €0,00          €0,00
Υπηρεσία ή Προϊόν 3            1      €0,00          €0,00
─────────────────────────────────────────────────────────
                                     Υποσύνολο:      €0,00
                                     ΦΠΑ (24%):      €0,00
                                     ─────────────────────
                                     ΣΥΝΟΛΟ:         €0,00

────────────────────────────────

ΣΤΟΙΧΕΙΑ ΠΛΗΡΩΜΗΣ:
Τράπεζα: Όνομα Τράπεζας
IBAN: IBAN
BIC/SWIFT: BIC

Σημειώσεις: Η πληρωμή οφείλεται εντός 30 ημερών. Ευχαριστούμε για τη συνεργασία!`,
  },
  {
    id: 'meeting-notes', name: 'Πρακτικά Συνάντησης', category: 'Meeting',
    preview: 'Πρακτικά\nΣυνάντησης',
    content: `ΠΡΑΚΤΙΚΑ ΣΥΝΑΝΤΗΣΗΣ

Ημερομηνία: Ημερομηνία
Ώρα: Έναρξη – Λήξη
Τοποθεσία: Αίθουσα / Σύνδεσμος βιντεοκλήσης
Παρόντες: Όνομα 1, Όνομα 2, Όνομα 3
Γραμματέας: Ονοματεπώνυμο

═══════════════════════════════

ΗΜΕΡΗΣΙΑ ΔΙΑΤΑΞΗ
1. Θέμα 1
2. Θέμα 2
3. Θέμα 3

ΣΥΖΗΤΗΣΗ
Θέμα 1: Βασικά σημεία που συζητήθηκαν
Θέμα 2: Βασικά σημεία που συζητήθηκαν
Θέμα 3: Βασικά σημεία που συζητήθηκαν

ΑΠΟΦΑΣΕΙΣ
• Απόφαση 1
• Απόφαση 2

ΕΝΕΡΓΕΙΕΣ
• Εργασία — Υπεύθυνος: Ονοματεπώνυμο — Προθεσμία: Ημερομηνία
• Εργασία — Υπεύθυνος: Ονοματεπώνυμο — Προθεσμία: Ημερομηνία

ΕΠΟΜΕΝΗ ΣΥΝΑΝΤΗΣΗ
Ημερομηνία: Ημερομηνία | Ώρα: Ώρα`,
  },
  {
    id: 'meeting-agenda', name: 'Ημερήσια Διάταξη Συνάντησης', category: 'Meeting',
    preview: 'Ημερήσια\nΔιάταξη',
    content: `ΗΜΕΡΗΣΙΑ ΔΙΑΤΑΞΗ ΣΥΝΑΝΤΗΣΗΣ

Τίτλος Συνάντησης: Τίτλος
Ημερομηνία: Ημερομηνία | Ώρα: Έναρξη–Λήξη
Τοποθεσία: Αίθουσα / Σύνδεσμος βιντεοκλήσης
Διοργανωτής: Ονοματεπώνυμο

═══════════════════════════════

ΣΥΜΜΕΤΕΧΟΝΤΕΣ
• Όνομα 1 — Ρόλος
• Όνομα 2 — Ρόλος
• Όνομα 3 — Ρόλος

ΘΕΜΑΤΑ ΗΜΕΡΗΣΙΑΣ ΔΙΑΤΑΞΗΣ

1. Καλωσόρισμα (5 λεπτά)
   Συντονιστής: Ονοματεπώνυμο

2. Θέμα 1 (15 λεπτά)
   Παρουσιαστής: Ονοματεπώνυμο
   Στόχος: Τι πρέπει να αποφασιστεί ή να συζητηθεί

3. Θέμα 2 (15 λεπτά)
   Παρουσιαστής: Ονοματεπώνυμο
   Στόχος: Τι πρέπει να αποφασιστεί ή να συζητηθεί

4. Θέμα 3 (10 λεπτά)
   Παρουσιαστής: Ονοματεπώνυμο

5. Ανοιχτή Συζήτηση (10 λεπτά)

6. Ενέργειες και Επόμενα Βήματα (5 λεπτά)

ΠΡΟΕΤΟΙΜΑΣΙΑ
• Παρακαλώ μελετήστε το σχετικό έγγραφο πριν τη συνάντηση
• Φέρτε τις ενημερώσεις σας`,
  },
  {
    id: 'project-proposal', name: 'Πρόταση Έργου', category: 'Business',
    preview: 'Πρόταση\nΈργου',
    content: `ΠΡΟΤΑΣΗ ΕΡΓΟΥ

Όνομα Έργου: Όνομα
Συντάκτης: Ονοματεπώνυμο
Ημερομηνία: Ημερομηνία
Έκδοση: 1.0

═══════════════════════════════

1. ΕΠΙΣΚΟΠΗΣΗ ΕΡΓΟΥ
Σύντομη περιγραφή του έργου — τι είναι, γιατί είναι σημαντικό.

2. ΣΤΟΧΟΙ
• Στόχος 1
• Στόχος 2
• Στόχος 3

3. ΕΥΡΟΣ
Εντός Εύρους:
• Παραδοτέο 1
• Παραδοτέο 2

Εκτός Εύρους:
• Τι ΔΕΝ περιλαμβάνεται

4. ΧΡΟΝΟΔΙΑΓΡΑΜΜΑ
Φάση 1: Περιγραφή — Έναρξη έως Λήξη
Φάση 2: Περιγραφή — Έναρξη έως Λήξη
Φάση 3: Περιγραφή — Έναρξη έως Λήξη

5. ΠΡΟΫΠΟΛΟΓΙΣΜΟΣ
Εκτιμώμενο σύνολο: €XX.XXX
• Κατηγορία 1: €Ποσό
• Κατηγορία 2: €Ποσό

6. ΟΜΑΔΑ
• Ονοματεπώνυμο — Ρόλος
• Ονοματεπώνυμο — Ρόλος

7. ΚΙΝΔΥΝΟΙ
• Κίνδυνος 1 — Αντιμετώπιση: Σχέδιο
• Κίνδυνος 2 — Αντιμετώπιση: Σχέδιο

8. ΔΕΙΚΤΕΣ ΕΠΙΤΥΧΙΑΣ
• Δείκτης 1
• Δείκτης 2`,
  },
  {
    id: 'academic-essay', name: 'Ακαδημαϊκό Δοκίμιο', category: 'Academic',
    preview: 'Πανεπιστήμιο\nΤμήμα\nΜάθημα',
    content: `Πανεπιστήμιο
Τμήμα
Μάθημα: Όνομα Μαθήματος
Καθηγητής: Ονοματεπώνυμο
Φοιτητής: Ονοματεπώνυμο
Ημερομηνία

════════════════════════════════════

ΤΙΤΛΟΣ ΔΟΚΙΜΙΟΥ

ΕΙΣΑΓΩΓΗ
Αφετηρία — ένα εντυπωσιακό στοιχείο, απόσπασμα ή ερώτημα. Παρουσιάστε το πλαίσιο του θέματος. Διατυπώστε ξεκάθαρα τη θέση σας στο τέλος αυτής της παραγράφου.

ΚΥΡΙΟ ΜΕΡΟΣ

Ενότητα 1: Υποθέμα
Παρουσιάστε το πρώτο επιχείρημά σας. Υποστηρίξτε με στοιχεία, δεδομένα ή παραπομπές. Αναλύστε πώς αυτό ενισχύει τη θέση σας.

Ενότητα 2: Υποθέμα
Παρουσιάστε το δεύτερο επιχείρημά σας. Παρέχετε υποστηρικτικά στοιχεία. Δείξτε τη σύνδεση με τη γενική θέση σας.

Ενότητα 3: Υποθέμα
Τρίτο υποστηρικτικό επιχείρημα με στοιχεία και ανάλυση.

ΣΥΜΠΕΡΑΣΜΑ
Επαναδιατυπώστε τη θέση σας υπό το πρίσμα των στοιχείων. Συνοψίστε τα βασικά επιχειρήματα. Συζητήστε ευρύτερες επιπτώσεις ή προτείνετε τομείς για περαιτέρω έρευνα.

ΒΙΒΛΙΟΓΡΑΦΙΑ
1. Συγγραφέας, Τίτλος, Εκδότης, Έτος
2. Συγγραφέας, Τίτλος, Εκδότης, Έτος
3. Συγγραφέας, Τίτλος, Εκδότης, Έτος`,
  },
  {
    id: 'lecture-notes', name: 'Σημειώσεις Μαθήματος', category: 'Academic',
    preview: 'Σημειώσεις\nΜαθήματος',
    content: `ΣΗΜΕΙΩΣΕΙΣ ΜΑΘΗΜΑΤΟΣ

Μάθημα: Όνομα Μαθήματος
Διάλεξη: Θέμα ή Τίτλος
Ημερομηνία: Ημερομηνία
Καθηγητής: Ονοματεπώνυμο

═══════════════════════════════

ΒΑΣΙΚΕΣ ΕΝΝΟΙΕΣ
• Έννοια 1: Σύντομη επεξήγηση
• Έννοια 2: Σύντομη επεξήγηση
• Έννοια 3: Σύντομη επεξήγηση

ΑΝΑΛΥΤΙΚΕΣ ΣΗΜΕΙΩΣΕΙΣ
Ενότητα 1
Οι σημειώσεις σας εδώ — βασικά σημεία, επεξηγήσεις, παραδείγματα

Ενότητα 2
Συνέχεια σημειώσεων — τύποι, διαγράμματα, βασικά αποσπάσματα

Ενότητα 3
Επιπλέον σημειώσεις

ΕΡΩΤΗΣΕΙΣ ΓΙΑ ΠΑΡΑΚΟΛΟΥΘΗΣΗ
; Ερώτηση 1
; Ερώτηση 2

ΕΡΓΑΣΙΕΣ
• Περιγραφή εργασίας — Προθεσμία: Ημερομηνία

ΠΗΓΕΣ
• Κεφάλαιο εγχειριδίου ή ανάγνωσμα
• Σύνδεσμος ή πρόσθετη πηγή`,
  },
  {
    id: 'todo', name: 'Λίστα Εργασιών', category: 'Personal',
    preview: '✓ Λίστα\nΕργασιών',
    content: `ΛΙΣΤΑ ΕΡΓΑΣΙΩΝ
Ημερομηνία: Ημερομηνία

═══════════════════════════════

🔴 ΥΨΗΛΗ ΠΡΟΤΕΡΑΙΟΤΗΤΑ
☐ Εργασία 1
☐ Εργασία 2
☐ Εργασία 3

🟡 ΜΕΣΑΙΑ ΠΡΟΤΕΡΑΙΟΤΗΤΑ
☐ Εργασία 4
☐ Εργασία 5

🟢 ΧΑΜΗΛΗ ΠΡΟΤΕΡΑΙΟΤΗΤΑ
☐ Εργασία 6
☐ Εργασία 7

════════════════════

ΣΗΜΕΙΩΣΕΙΣ
• Πρόσθετες σημειώσεις ή πλαίσιο

ΟΛΟΚΛΗΡΩΜΕΝΑ ✅
☑ Ολοκληρωμένη εργασία 1
☑ Ολοκληρωμένη εργασία 2`,
  },
  {
    id: 'daily-planner', name: 'Ημερήσιος Προγραμματισμός', category: 'Personal',
    preview: 'Ημερήσιος\nΠρογραμματισμός',
    content: `ΗΜΕΡΗΣΙΟΣ ΠΡΟΓΡΑΜΜΑΤΙΣΜΟΣ
Ημερομηνία: Ημέρα, Ημερομηνία

═══════════════════════════════

🌅 ΠΡΩΙ
06:00  ─────────────────────
07:00  ─────────────────────
08:00  ─────────────────────
09:00  ─────────────────────
10:00  ─────────────────────
11:00  ─────────────────────

☀️ ΜΕΣΗΜΕΡΙ
12:00  ─────────────────────
13:00  ─────────────────────
14:00  ─────────────────────
15:00  ─────────────────────
16:00  ─────────────────────
17:00  ─────────────────────

🌙 ΒΡΑΔΥ
18:00  ─────────────────────
19:00  ─────────────────────
20:00  ─────────────────────
21:00  ─────────────────────

═══════════════════════════════

ΟΙ 3 ΚΟΡΥΦΑΙΕΣ ΠΡΟΤΕΡΑΙΟΤΗΤΕΣ ΣΗΜΕΡΑ
1. Πιο σημαντική εργασία
2. Δεύτερη προτεραιότητα
3. Τρίτη προτεραιότητα

ΣΗΜΕΙΩΣΕΙΣ
Ελεύθερος χώρος για σκέψεις`,
  },
  {
    id: 'blog-post', name: 'Άρθρο Ιστολογίου', category: 'Creative',
    preview: 'Άρθρο\nΙστολογίου',
    content: `ΤΙΤΛΟΣ ΑΡΘΡΟΥ
Υπότιτλος — Μια υποστηρικτική γραμμή που προσθέτει πλαίσιο

Συγγραφέας: Ονοματεπώνυμο
Ημερομηνία: Ημερομηνία
Κατηγορία: Κατηγορία ή Ετικέτα

────────────────────────────────

Εισαγωγική παράγραφος — Τραβήξτε τον αναγνώστη με ένα εκπληκτικό στοιχείο, μια ερώτηση ή μια τολμηρή δήλωση. Ορίστε τον τόνο και εισαγάγετε το θέμα.

ΕΠΙΚΕΦΑΛΙΔΑ ΕΝΟΤΗΤΑΣ 1
Αναπτύξτε το πρώτο σημείο σας. Χρησιμοποιήστε σύντομες παραγράφους. Συμπεριλάβετε παραδείγματα, δεδομένα ή προσωπικά περιστατικά.

ΕΠΙΚΕΦΑΛΙΔΑ ΕΝΟΤΗΤΑΣ 2
Συνεχίστε να χτίζετε το επιχείρημά σας. Προσθέστε ένα απόσπασμα, στατιστικό στοιχείο ή αναφορά.

ΕΠΙΚΕΦΑΛΙΔΑ ΕΝΟΤΗΤΑΣ 3
Τελευταίο βασικό σημείο. Ενώστε τα πάντα.

ΣΥΜΠΕΡΑΣΜΑ
Συνοψίστε το βασικό μήνυμα. Κλείστε με πρόσκληση σε δράση — κάντε μια ερώτηση, προτείνετε επόμενα βήματα ή ζητήστε σχόλια.

────────────────────────────────
Ετικέτες: ετικέτα1, ετικέτα2, ετικέτα3`,
  },
  {
    id: 'press-release', name: 'Δελτίο Τύπου', category: 'Creative',
    preview: 'ΔΕΛΤΙΟ\nΤΥΠΟΥ\nΓΙΑ ΑΜΕΣΗ\nΔΗΜΟΣΙΕΥΣΗ',
    content: `ΔΕΛΤΙΟ ΤΥΠΟΥ
ΓΙΑ ΑΜΕΣΗ ΔΗΜΟΣΙΕΥΣΗ

Ημερομηνία

────────────────────────────────

ΤΙΤΛΟΣ — Σαφής, Ελκυστικός, Ειδησεογραφικός

ΥΠΟΤΙΤΛΟΣ — Πρόσθετο πλαίσιο σε μία γραμμή

ΠΟΛΗ, ΧΩΡΑ — Εισαγωγική παράγραφος: Ποιος, Τι, Πότε, Πού, Γιατί. Συνοψίστε τα νέα σε 2-3 προτάσεις. Κάντε δυνατή αρχή.

Δεύτερη παράγραφος: Αναπτύξτε τις λεπτομέρειες. Δώστε πλαίσιο, ιστορικό ή σημασία της ανακοίνωσης.

«Δήλωση βασικού προσώπου — Διευθύνων Σύμβουλος, ιδρυτής ή υπεύθυνος έργου,» δήλωσε ο/η Ονοματεπώνυμο, Τίτλος στην Εταιρεία.

Τρίτη παράγραφος: Πρόσθετες λεπτομέρειες, στοιχεία, αριθμοί ή χαρακτηριστικά.

Τέταρτη παράγραφος: Μελλοντικές προοπτικές, διαθεσιμότητα, επόμενα βήματα.

ΣΧΕΤΙΚΑ ΜΕ ΤΗΝ ΕΤΑΙΡΕΙΑ
Σύντομη περιγραφή εταιρείας — 2-3 προτάσεις για τη δραστηριότητα και την αποστολή της.

ΕΠΙΚΟΙΝΩΝΙΑ
Ονοματεπώνυμο
Email
Τηλέφωνο
Ιστοσελίδα

###`,
  },
  {
    id: 'nda', name: 'Συμφωνία Εμπιστευτικότητας', category: 'Legal',
    preview: 'ΣΥΜΦΩΝΙΑ\nΕΜΠΙΣΤΕΥ\nΤΙΚΟΤΗΤΑΣ',
    content: `ΣΥΜΦΩΝΙΑ ΕΜΠΙΣΤΕΥΤΙΚΟΤΗΤΑΣ (NDA)

Ημερομηνία: Ημερομηνία

────────────────────────────────

ΜΕΤΑΞΥ:

Μέρος Α (Αποκαλύπτον Μέρος):
Πλήρης Επωνυμία
Διεύθυνση

ΚΑΙ

Μέρος Β (Αποδέκτης):
Πλήρης Επωνυμία
Διεύθυνση

────────────────────────────────

1. ΟΡΙΣΜΟΣ ΕΜΠΙΣΤΕΥΤΙΚΩΝ ΠΛΗΡΟΦΟΡΙΩΝ
«Εμπιστευτικές Πληροφορίες» σημαίνει κάθε πληροφορία που αποκαλύπτεται από το Μέρος Α στο Μέρος Β, είτε προφορικά, είτε γραπτά, είτε ηλεκτρονικά, συμπεριλαμβανομένων ενδεικτικά: επιχειρηματικών σχεδίων, οικονομικών δεδομένων, τεχνικών προδιαγραφών, πελατολογίου, εμπορικών μυστικών και ιδιόκτητων διαδικασιών.

2. ΥΠΟΧΡΕΩΣΕΙΣ ΑΠΟΔΕΚΤΗ
Το Μέρος Β συμφωνεί:
α) Να τηρεί αυστηρά εμπιστευτικές όλες τις Εμπιστευτικές Πληροφορίες
β) Να μην τις αποκαλύπτει σε τρίτους χωρίς προηγούμενη γραπτή συγκατάθεση
γ) Να τις χρησιμοποιεί αποκλειστικά για τον σκοπό που αναφέρεται
δ) Να λαμβάνει εύλογα μέτρα για την προστασία τους

3. ΕΞΑΙΡΕΣΕΙΣ
Η παρούσα συμφωνία δεν ισχύει για πληροφορίες που:
α) Είναι δημόσια διαθέσιμες χωρίς υπαιτιότητα του Μέρους Β
β) Ήταν γνωστές στο Μέρος Β πριν την αποκάλυψη
γ) Αναπτύχθηκαν ανεξάρτητα από το Μέρος Β
δ) Πρέπει να αποκαλυφθούν βάσει νόμου

4. ΔΙΑΡΚΕΙΑ
Η παρούσα συμφωνία ισχύει για … έτη από την παραπάνω ημερομηνία.

5. ΕΦΑΡΜΟΣΤΕΟ ΔΙΚΑΙΟ
Η παρούσα συμφωνία διέπεται από το δίκαιο της Ελληνικής Δημοκρατίας.

────────────────────────────────

ΥΠΟΓΡΑΦΕΣ

Μέρος Α: ________________________  Ημερομηνία: __________

Μέρος Β: ________________________  Ημερομηνία: __________

ΣΗΜΕΙΩΣΗ: Αυτό είναι μόνο υπόδειγμα. Συμβουλευτείτε νομικό επαγγελματία πριν τη χρήση.`,
  },
  {
    id: 'job-description', name: 'Περιγραφή Θέσης Εργασίας', category: 'Business',
    preview: 'Θέση\nΕργασίας',
    content: `ΠΕΡΙΓΡΑΦΗ ΘΕΣΗΣ ΕΡΓΑΣΙΑΣ

Θέση: Τίτλος Θέσης
Τμήμα: Τμήμα
Τοποθεσία: Πόλη / Εξ αποστάσεως / Υβριδικό
Αναφέρεται σε: Τίτλος Διευθυντή
Τύπος Απασχόλησης: Πλήρης / Μερική / Σύμβαση

────────────────────────────────

ΣΧΕΤΙΚΑ ΜΕ ΤΗΝ ΕΤΑΙΡΕΙΑ
2-3 προτάσεις για την εταιρεία, την αποστολή και την κουλτούρα της.

ΕΠΙΣΚΟΠΗΣΗ ΡΟΛΟΥ
Σύντομη περιγραφή του ρόλου και της σημασίας του για την ομάδα — 2-3 προτάσεις.

ΑΡΜΟΔΙΟΤΗΤΕΣ
• Βασική αρμοδιότητα 1
• Βασική αρμοδιότητα 2
• Βασική αρμοδιότητα 3
• Βασική αρμοδιότητα 4
• Βασική αρμοδιότητα 5

ΑΠΑΙΤΗΣΕΙΣ
• Απαιτούμενο προσόν 1
• Απαιτούμενο προσόν 2
• … χρόνια εμπειρίας στον τομέα …
• Απαιτούμενη δεξιότητα ή πιστοποίηση

ΕΠΙΘΥΜΗΤΑ ΠΡΟΣΟΝΤΑ
• Επιθυμητή δεξιότητα 1
• Επιθυμητή δεξιότητα 2

ΤΙ ΠΡΟΣΦΕΡΟΥΜΕ
• Ανταγωνιστικός μισθός
• Ευέλικτο ωράριο εργασίας
• Ευκαιρίες επαγγελματικής ανάπτυξης
• Ασφάλιση υγείας

ΠΩΣ ΝΑ ΚΑΝΕΤΕ ΑΙΤΗΣΗ
Στείλτε το βιογραφικό και τη συνοδευτική σας επιστολή στο email με θέμα «Αίτηση για Τίτλο Θέσης».

Προθεσμία: Ημερομηνία`,
  },
];

export const BUILTIN_TEMPLATES_EN: Template[] = [
  {
    id: 'cv-en', name: 'Professional CV', category: 'Letter',
    preview: 'Full Name\nemail@example.com',
    content: `FULL NAME
Address
City, Postcode
Phone · Email

────────────────────────────────

PROFESSIONAL PROFILE
Professional with … years of experience in the field of … Proven track record of success in … Passionate about …

WORK EXPERIENCE

Job Title — Company
Start Date – End Date
• Key responsibility or achievement
• Key responsibility or achievement
• Key responsibility or achievement

Job Title — Company
Start Date – End Date
• Key responsibility or achievement
• Key responsibility or achievement

EDUCATION

Degree — University
Year of Graduation

SKILLS
• Skill 1 · Skill 2 · Skill 3
• Skill 4 · Skill 5 · Skill 6

LANGUAGES
• Language 1 — Level
• Language 2 — Level`,
  },
  {
    id: 'cover-letter-en', name: 'Cover Letter', category: 'Letter',
    preview: 'Full Name\nJob Title',
    content: `Full Name
Address
City, Postcode
Date

Hiring Manager's Name
Company
Company Address

Dear …,

I am writing to express my interest in the … position at … With my background in … I am confident I can make a meaningful contribution to your team.

In my previous role at … I achieved … This experience gave me the skills …

I am particularly drawn to your company because of … I believe my qualifications align with your team's goals.

I would welcome the opportunity to discuss how my experience and skills can benefit your company. Thank you for considering my application.

Yours sincerely,
Full Name`,
  },
  {
    id: 'formal-letter-en', name: 'Formal Letter', category: 'Letter',
    preview: 'Full Name\nAddress\nCity',
    content: `Full Name
Title
Company
Address
City, Postcode

Date

Recipient's Name
Recipient's Title
Recipient's Company
Address

Subject: Brief description of the matter

Dear …,

I am writing regarding … The purpose of this letter is …

In the second paragraph, provide details, context, or supporting information.

In the third paragraph, state the actions you are requesting or the next steps.

Thank you for your time. I look forward to your reply.

Yours sincerely,

Full Name
Title`,
  },
  {
    id: 'resignation-en', name: 'Resignation Letter', category: 'Letter',
    preview: 'Resignation\nLetter',
    content: `Full Name
Date

Manager's Name
Company

Dear …,

I am writing to formally notify you of my resignation from the position of … at … effective from … (usually 2 weeks from today).

I have valued my time at the company and the opportunities for professional development. I am committed to ensuring a smooth transition and am available for handover of duties.

Thank you for your support and guidance.

Yours sincerely,
Full Name`,
  },
  {
    id: 'business-report-en', name: 'Business Report', category: 'Report',
    preview: 'Report\nTitle',
    content: `REPORT TITLE
Author: Full Name
Date: Date
Department: Department

────────────────────────────────

1. EXECUTIVE SUMMARY
Brief overview of the report's purpose, key findings, and recommendations — 2-3 sentences.

2. INTRODUCTION
Background context. Why this report was created. Scope and objectives.

3. METHODOLOGY
How data was collected. Sources, time frame, tools.

4. FINDINGS
4.1 Finding Area 1
Details and data supporting this finding.

4.2 Finding Area 2
Details and data supporting this finding.

5. ANALYSIS
Interpretation of findings. Trends, comparisons, implications.

6. RECOMMENDATIONS
• Recommendation 1
• Recommendation 2
• Recommendation 3

7. CONCLUSION
Summary of key points and next steps.

────────────────────────────────
Appendix / References`,
  },
  {
    id: 'weekly-status-en', name: 'Weekly Progress Report', category: 'Report',
    preview: 'Weekly\nProgress\nReport',
    content: `WEEKLY PROGRESS REPORT
Week: Date Range
Author: Full Name
Team: Team Name

═══════════════════════════════

✅ COMPLETED THIS WEEK
• Task or milestone completed
• Task or milestone completed
• Task or milestone completed

🔄 IN PROGRESS
• Task — completion percentage or comment
• Task — completion percentage or comment

📋 PLANNED FOR NEXT WEEK
• Upcoming task or goal
• Upcoming task or goal

⚠️ BLOCKERS / RISKS
• Description of blocker and what is needed to resolve it

📊 KEY METRICS
• Metric 1: Value
• Metric 2: Value`,
  },
  {
    id: 'invoice-en', name: 'Invoice', category: 'Finance',
    preview: 'INVOICE\n#',
    content: `INVOICE

Number: INV-001
Date: Date
Due Date: Payment Date

────────────────────────────────

FROM:
Company Name
Address
VAT No: XXXXXXXXX

TO:
Client Name
Client Address
Client VAT No

────────────────────────────────

SERVICES / PRODUCTS:

Description                     Qty    Unit Price    Total
─────────────────────────────────────────────────────────
Service or Product 1            1      £0.00         £0.00
Service or Product 2            1      £0.00         £0.00
Service or Product 3            1      £0.00         £0.00
─────────────────────────────────────────────────────────
                                     Subtotal:       £0.00
                                     VAT (20%):      £0.00
                                     ─────────────────────
                                     TOTAL:          £0.00

────────────────────────────────

PAYMENT DETAILS:
Bank: Bank Name
IBAN: IBAN
BIC/SWIFT: BIC

Notes: Payment is due within 30 days. Thank you for your business!`,
  },
  {
    id: 'meeting-notes-en', name: 'Meeting Minutes', category: 'Meeting',
    preview: 'Meeting\nMinutes',
    content: `MEETING MINUTES

Date: Date
Time: Start – End
Location: Room / Video Call Link
Attendees: Name 1, Name 2, Name 3
Secretary: Full Name

═══════════════════════════════

AGENDA
1. Topic 1
2. Topic 2
3. Topic 3

DISCUSSION
Topic 1: Key points discussed
Topic 2: Key points discussed
Topic 3: Key points discussed

DECISIONS
• Decision 1
• Decision 2

ACTION ITEMS
• Task — Owner: Full Name — Deadline: Date
• Task — Owner: Full Name — Deadline: Date

NEXT MEETING
Date: Date | Time: Time`,
  },
  {
    id: 'meeting-agenda-en', name: 'Meeting Agenda', category: 'Meeting',
    preview: 'Meeting\nAgenda',
    content: `MEETING AGENDA

Meeting Title: Title
Date: Date | Time: Start–End
Location: Room / Video Call Link
Organiser: Full Name

═══════════════════════════════

ATTENDEES
• Name 1 — Role
• Name 2 — Role
• Name 3 — Role

AGENDA ITEMS

1. Welcome (5 minutes)
   Facilitator: Full Name

2. Topic 1 (15 minutes)
   Presenter: Full Name
   Objective: What needs to be decided or discussed

3. Topic 2 (15 minutes)
   Presenter: Full Name
   Objective: What needs to be decided or discussed

4. Topic 3 (10 minutes)
   Presenter: Full Name

5. Open Discussion (10 minutes)

6. Action Items and Next Steps (5 minutes)

PREPARATION
• Please review the relevant document before the meeting
• Bring your updates`,
  },
  {
    id: 'project-proposal-en', name: 'Project Proposal', category: 'Business',
    preview: 'Project\nProposal',
    content: `PROJECT PROPOSAL

Project Name: Name
Author: Full Name
Date: Date
Version: 1.0

═══════════════════════════════

1. PROJECT OVERVIEW
Brief description of the project — what it is, why it matters.

2. OBJECTIVES
• Objective 1
• Objective 2
• Objective 3

3. SCOPE
In Scope:
• Deliverable 1
• Deliverable 2

Out of Scope:
• What is NOT included

4. TIMELINE
Phase 1: Description — Start to End
Phase 2: Description — Start to End
Phase 3: Description — Start to End

5. BUDGET
Estimated total: £XX,XXX
• Category 1: £Amount
• Category 2: £Amount

6. TEAM
• Full Name — Role
• Full Name — Role

7. RISKS
• Risk 1 — Mitigation: Plan
• Risk 2 — Mitigation: Plan

8. SUCCESS METRICS
• Metric 1
• Metric 2`,
  },
  {
    id: 'academic-essay-en', name: 'Academic Essay', category: 'Academic',
    preview: 'University\nDepartment\nCourse',
    content: `University
Department
Course: Course Name
Lecturer: Full Name
Student: Full Name
Date

════════════════════════════════════

ESSAY TITLE

INTRODUCTION
Opening — a striking fact, quotation, or question. Present the context of the topic. Clearly state your thesis at the end of this paragraph.

MAIN BODY

Section 1: Subtopic
Present your first argument. Support with evidence, data, or citations. Analyse how this strengthens your thesis.

Section 2: Subtopic
Present your second argument. Provide supporting evidence. Show the connection to your overall thesis.

Section 3: Subtopic
Third supporting argument with evidence and analysis.

CONCLUSION
Restate your thesis in light of the evidence. Summarise the key arguments. Discuss broader implications or suggest areas for further research.

BIBLIOGRAPHY
1. Author, Title, Publisher, Year
2. Author, Title, Publisher, Year
3. Author, Title, Publisher, Year`,
  },
  {
    id: 'lecture-notes-en', name: 'Lecture Notes', category: 'Academic',
    preview: 'Lecture\nNotes',
    content: `LECTURE NOTES

Course: Course Name
Lecture: Topic or Title
Date: Date
Lecturer: Full Name

═══════════════════════════════

KEY CONCEPTS
• Concept 1: Brief explanation
• Concept 2: Brief explanation
• Concept 3: Brief explanation

DETAILED NOTES
Section 1
Your notes here — key points, explanations, examples

Section 2
Continued notes — formulae, diagrams, key quotes

Section 3
Additional notes

FOLLOW-UP QUESTIONS
? Question 1
? Question 2

ASSIGNMENTS
• Assignment description — Deadline: Date

SOURCES
• Textbook chapter or reading
• Link or additional source`,
  },
  {
    id: 'todo-en', name: 'To-Do List', category: 'Personal',
    preview: '✓ To-Do\nList',
    content: `TO-DO LIST
Date: Date

═══════════════════════════════

🔴 HIGH PRIORITY
☐ Task 1
☐ Task 2
☐ Task 3

🟡 MEDIUM PRIORITY
☐ Task 4
☐ Task 5

🟢 LOW PRIORITY
☐ Task 6
☐ Task 7

════════════════════

NOTES
• Additional notes or context

COMPLETED ✅
☑ Completed task 1
☑ Completed task 2`,
  },
  {
    id: 'daily-planner-en', name: 'Daily Planner', category: 'Personal',
    preview: 'Daily\nPlanner',
    content: `DAILY PLANNER
Date: Day, Date

═══════════════════════════════

🌅 MORNING
06:00  ─────────────────────
07:00  ─────────────────────
08:00  ─────────────────────
09:00  ─────────────────────
10:00  ─────────────────────
11:00  ─────────────────────

☀️ AFTERNOON
12:00  ─────────────────────
13:00  ─────────────────────
14:00  ─────────────────────
15:00  ─────────────────────
16:00  ─────────────────────
17:00  ─────────────────────

🌙 EVENING
18:00  ─────────────────────
19:00  ─────────────────────
20:00  ─────────────────────
21:00  ─────────────────────

═══════════════════════════════

TODAY'S TOP 3 PRIORITIES
1. Most important task
2. Second priority
3. Third priority

NOTES
Free space for thoughts`,
  },
  {
    id: 'blog-post-en', name: 'Blog Post', category: 'Creative',
    preview: 'Blog\nPost',
    content: `POST TITLE
Subtitle — A supporting line that adds context

Author: Full Name
Date: Date
Category: Category or Tag

────────────────────────────────

Opening paragraph — Hook the reader with a surprising fact, a question, or a bold statement. Set the tone and introduce the topic.

SECTION HEADING 1
Develop your first point. Use short paragraphs. Include examples, data, or personal anecdotes.

SECTION HEADING 2
Continue building your argument. Add a quote, statistic, or reference.

SECTION HEADING 3
Final key point. Tie everything together.

CONCLUSION
Summarise the key message. Close with a call to action — ask a question, suggest next steps, or invite comments.

────────────────────────────────
Tags: tag1, tag2, tag3`,
  },
  {
    id: 'press-release-en', name: 'Press Release', category: 'Creative',
    preview: 'PRESS\nRELEASE\nFOR IMMEDIATE\nRELEASE',
    content: `PRESS RELEASE
FOR IMMEDIATE RELEASE

Date

────────────────────────────────

HEADLINE — Clear, Engaging, Newsworthy

SUBHEADLINE — Additional context in one line

CITY, COUNTRY — Opening paragraph: Who, What, When, Where, Why. Summarise the news in 2-3 sentences. Start strong.

Second paragraph: Expand on the details. Provide context, background, or the significance of the announcement.

"Quote from a key person — CEO, founder, or project lead," said Full Name, Title at Company.

Third paragraph: Additional details, figures, numbers, or features.

Fourth paragraph: Future outlook, availability, next steps.

ABOUT THE COMPANY
Brief company description — 2-3 sentences about what it does and its mission.

CONTACT
Full Name
Email
Phone
Website

###`,
  },
  {
    id: 'nda-en', name: 'Non-Disclosure Agreement', category: 'Legal',
    preview: 'NON-\nDISCLOSURE\nAGREEMENT',
    content: `NON-DISCLOSURE AGREEMENT (NDA)

Date: Date

────────────────────────────────

BETWEEN:

Party A (Disclosing Party):
Full Name
Address

AND

Party B (Recipient):
Full Name
Address

────────────────────────────────

1. DEFINITION OF CONFIDENTIAL INFORMATION
"Confidential Information" means any information disclosed by Party A to Party B, whether orally, in writing, or electronically, including but not limited to: business plans, financial data, technical specifications, client lists, trade secrets, and proprietary processes.

2. OBLIGATIONS OF RECIPIENT
Party B agrees:
a) To keep all Confidential Information strictly confidential
b) Not to disclose it to third parties without prior written consent
c) To use it solely for the stated purpose
d) To take reasonable measures to protect it

3. EXCEPTIONS
This agreement does not apply to information that:
a) Is publicly available without fault of Party B
b) Was known to Party B prior to disclosure
c) Was independently developed by Party B
d) Must be disclosed by law

4. DURATION
This agreement shall remain in effect for … years from the date above.

5. GOVERNING LAW
This agreement shall be governed by the laws of England and Wales.

────────────────────────────────

SIGNATURES

Party A: ________________________  Date: __________

Party B: ________________________  Date: __________

NOTE: This is a template only. Consult a legal professional before use.`,
  },
  {
    id: 'job-description-en', name: 'Job Description', category: 'Business',
    preview: 'Job\nDescription',
    content: `JOB DESCRIPTION

Position: Job Title
Department: Department
Location: City / Remote / Hybrid
Reports to: Manager Title
Employment Type: Full-time / Part-time / Contract

────────────────────────────────

ABOUT THE COMPANY
2-3 sentences about the company, its mission, and culture.

ROLE OVERVIEW
Brief description of the role and its importance to the team — 2-3 sentences.

RESPONSIBILITIES
• Key responsibility 1
• Key responsibility 2
• Key responsibility 3
• Key responsibility 4
• Key responsibility 5

REQUIREMENTS
• Required qualification 1
• Required qualification 2
• … years of experience in …
• Required skill or certification

DESIRABLE QUALIFICATIONS
• Desirable skill 1
• Desirable skill 2

WHAT WE OFFER
• Competitive salary
• Flexible working hours
• Professional development opportunities
• Health insurance

HOW TO APPLY
Send your CV and cover letter to email with the subject "Application for Job Title".

Deadline: Date`,
  },
];

export function getBuiltinTemplates(lang: TemplateLang): Template[] {
  return lang === 'en' ? BUILTIN_TEMPLATES_EN : BUILTIN_TEMPLATES_EL;
}

/** @deprecated Use getBuiltinTemplates(lang) instead */
export const BUILTIN_TEMPLATES = BUILTIN_TEMPLATES_EL;

// ── User templates (localStorage) ───────────────────────────────────────────

const USER_TEMPLATES_KEY = 'gragazin-user-templates';

export function getUserTemplates(): Template[] {
  try {
    const raw = localStorage.getItem(USER_TEMPLATES_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as Template[];
  } catch { return []; }
}

export function saveUserTemplate(name: string, category: TemplateCategory, content: string): Template {
  const templates = getUserTemplates();
  const t: Template = {
    id: `user-${Date.now()}`,
    name,
    category,
    preview: content.split('\n').slice(0, 3).join('\n').slice(0, 60),
    content,
    isUser: true,
  };
  templates.push(t);
  localStorage.setItem(USER_TEMPLATES_KEY, JSON.stringify(templates));
  return t;
}

export function deleteUserTemplate(id: string) {
  const templates = getUserTemplates().filter(t => t.id !== id);
  localStorage.setItem(USER_TEMPLATES_KEY, JSON.stringify(templates));
}
