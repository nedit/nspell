import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, PenLine, BookOpen, Keyboard, LayoutTemplate } from 'lucide-react';
import { Button } from '@project/components/ui/button';

const TIPS = [
  'Γράψε πρώτα. Διόρθωσε μετά. Ποτέ ταυτόχρονα.',
  'Η καλή γραφή είναι ουσιαστικά ξαναγραφή.',
  'Κάθε μεγάλο κείμενο ξεκινά με μία μοναδική πρόταση.',
  'Η σαφήνεια είναι η υψηλότερη μορφή ευφυΐας.',
  'Γράψε ό,τι γνωρίζεις. Διόρθωσε ό,τι αγαπάς.',
  'Οι λέξεις που αφαιρείς είναι εξίσου σημαντικές με αυτές που κρατάς.',
];

const SAMPLE = `Η Ελληνική γλώσσα ειναι μια από τις πλουσιότερες γλώσσες του κόσμου. Εχει πολλές λεπτές διαφορές στη γραμματική και στο συντακτικό που πρεπει να τις κατανοήσουμε καλά.

Αυτό το κείμενο εχει αρκετα λάθη που θα εντοπίσει ο έλεγχος ορθογραφίας. Η γραμματική ελεγχος θα βρει επίσης λάθη λάθη και προβλήματα με τη στίξη ,τα κενά  , και άλλα.

Η πρόταση αυτή είναι πολυ μακριά και εχει πολλές λεπτομέρειες που μπορούν ουσιαστικά να χωριστούν σε μικρότερες και πιο κατανοητές προτάσεις ώστε να γίνεται πιο εύκολη η ανάγνωση από τον αναγνώστη.`;

interface Props {
  show: boolean;
  onStartWriting: () => void;
  onLoadSample: () => void;
  onOpenTemplates?: () => void;
}

export default function WelcomeScreen({ show, onStartWriting, onLoadSample, onOpenTemplates }: Props) {
  const tip = TIPS[Math.floor(Date.now() / 86400000) % TIPS.length];

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.15 } }}
          transition={{ duration: 0.25 }}
          className="absolute inset-0 z-20 flex items-center justify-center bg-card overflow-auto cursor-text"
          onClick={onStartWriting}
        >
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ delay: 0.05, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col items-center max-w-md px-8 text-center py-12"
            onClick={e => e.stopPropagation()}
          >
            {/* Logo glow */}
            <div className="relative mb-8">
              <div className="absolute inset-0 bg-primary/20 rounded-3xl blur-2xl scale-150" />
              <motion.div
                initial={{ scale: 0.8, rotate: -10 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ delay: 0.1, type: 'spring', stiffness: 200 }}
                className="relative w-16 h-16 bg-primary rounded-2xl flex items-center justify-center shadow-2xl"
              >
                <Sparkles className="h-7 w-7 text-primary-foreground" />
              </motion.div>
            </div>

            <h1 className="text-4xl font-bold text-foreground mb-2 tracking-tight">
              <span className="text-[hsl(25,95%,53%)]">GR</span><span className="text-[hsl(217,91%,60%)]">magazin Office</span>
            </h1>
            <p className="text-base text-muted-foreground mb-1">Δωρεάν ορθογραφικός &amp; γραμματικός έλεγχος</p>
            <p className="text-sm text-muted-foreground/60 mb-10 font-mono">
              el · en · de · fr · es · it · pt
            </p>

            <div className="flex flex-wrap gap-3 mb-10 justify-center">
              <Button onClick={onStartWriting} size="lg" className="gap-2 shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-shadow">
                <PenLine className="h-4 w-4" />
                Ξεκινήστε να γράφετε
              </Button>
              {onOpenTemplates && (
                <Button onClick={() => { onOpenTemplates(); }}
                  variant="outline" size="lg" className="gap-2">
                  <LayoutTemplate className="h-4 w-4" />
                  Πρότυπα
                </Button>
              )}
              <Button onClick={() => { onLoadSample(); onStartWriting(); }}
                variant="outline" size="lg" className="gap-2">
                <BookOpen className="h-4 w-4" />
                Δείγμα κειμένου
              </Button>
            </div>

            {/* Writing tip */}
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="w-full border-l-2 border-primary/25 pl-4 mb-8 text-left"
            >
              <p className="text-[13px] text-muted-foreground italic leading-relaxed">«{tip}»</p>
            </motion.div>

            {/* Shortcuts */}
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}
              className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground/45">
              <span className="flex items-center gap-1"><Keyboard className="h-3 w-3" /> Ctrl+Enter = Έλεγχος</span>
              <span>·</span>
              <span>Κλικ σε highlight = Popup</span>
              <span>·</span>
              <span>↑↓ Enter Esc = Πλοήγηση</span>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export { SAMPLE as SAMPLE_TEXT };
