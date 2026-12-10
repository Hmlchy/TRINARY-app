/** Visual flourishes: like/plecc bursts and confetti. */
import { AnimatePresence, motion } from 'framer-motion';
import { useMemo } from 'react';
import { Heart } from 'lucide-react';
import { PordGlyph } from './Glyphs';

export function Burst({ kind, nonce }: { kind: 'heart' | 'pord'; nonce: number }) {
  return (
    <AnimatePresence>
      {nonce > 0 && (
        <motion.div
          key={`${kind}-${nonce}`}
          className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
          initial={{ opacity: 1 }}
          animate={{ opacity: [1, 1, 0] }}
          transition={{ duration: 1, times: [0, 0.7, 1] }}
        >
          {kind === 'heart' ? (
            <motion.div initial={{ scale: 0, rotate: -12 }} animate={{ scale: [0, 1.25, 0.95, 1.05], rotate: [-12, 6, 0] }} transition={{ duration: 0.55 }}>
              <Heart size={104} fill="#fff" stroke="none" style={{ filter: 'drop-shadow(0 4px 18px rgba(0,0,0,.35))' }} />
            </motion.div>
          ) : (
            <PordBurst />
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function PordBurst() {
  const motes = useMemo(() => Array.from({ length: 14 }, (_, i) => ({ a: (i / 14) * Math.PI * 2, d: 70 + Math.random() * 60, s: 8 + Math.random() * 12 })), []);
  return (
    <div className="relative h-0 w-0">
      <motion.div className="absolute -left-12 -top-12 text-pord" initial={{ scale: 0, rotate: 0 }} animate={{ scale: [0, 1.3, 1], rotate: 120 }} transition={{ duration: 0.6 }}>
        <PordGlyph size={96} filled strokeWidth={2.4} style={{ filter: 'drop-shadow(0 0 14px rgba(46,224,111,.8))' }} />
      </motion.div>
      {motes.map((m, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full bg-pord"
          style={{ width: m.s, height: m.s, left: -m.s / 2, top: -m.s / 2, boxShadow: '0 0 10px #2EE06F' }}
          initial={{ x: 0, y: 0, opacity: 1 }}
          animate={{ x: Math.cos(m.a) * m.d + 40, y: Math.sin(m.a) * m.d, opacity: 0 }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
        />
      ))}
    </div>
  );
}

const CONFETTI = ['#2EE06F', '#FFD43B', '#FF6B6B', '#4D96FF', '#9B5CFF', '#FFFFFF'];

export function Confetti({ nonce, green }: { nonce: number; green?: boolean }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: 70 }, () => ({
        x: Math.random() * 100,
        delay: Math.random() * 0.25,
        rot: Math.random() * 720 - 360,
        drift: Math.random() * 120 - 60,
        color: green ? ['#2EE06F', '#14B455', '#B8F5CB', '#9B5CFF'][Math.floor(Math.random() * 4)] : CONFETTI[Math.floor(Math.random() * CONFETTI.length)],
        w: 6 + Math.random() * 6,
        h: 8 + Math.random() * 10,
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [nonce, green],
  );
  if (!nonce) return null;
  return (
    <div className="pointer-events-none absolute inset-0 z-[70] overflow-hidden" key={nonce}>
      {pieces.map((p, i) => (
        <motion.div
          key={i}
          className="absolute top-0 rounded-[2px]"
          style={{ left: `${p.x}%`, width: p.w, height: p.h, background: p.color }}
          initial={{ y: -30, rotate: 0, opacity: 1 }}
          animate={{ y: 900, x: p.drift, rotate: p.rot, opacity: [1, 1, 0] }}
          transition={{ duration: 2.2 + Math.random(), delay: p.delay, ease: [0.2, 0.6, 0.4, 1] }}
        />
      ))}
    </div>
  );
}
