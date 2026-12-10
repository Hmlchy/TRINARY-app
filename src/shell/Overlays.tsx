/** Toasts, iOS-style alerts and the Trian tint. */
import { AnimatePresence, motion } from 'framer-motion';
import { useOs } from '../store/os';
import { useClock } from '../lib/useClock';
import { isTrian } from '../lib/time';

export function Toast() {
  const toast = useOs((s) => s.toast);
  return (
    <div className="pointer-events-none absolute inset-x-0 z-[95] flex justify-center" style={{ top: 'calc(var(--sat) + 6px)' }}>
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ y: -16, opacity: 0, scale: 0.9 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -10, opacity: 0, scale: 0.95 }}
            className="material-dark max-w-[80%] rounded-full px-4 py-2 text-center text-[14px] font-semibold text-white shadow-lg"
          >
            {toast.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function AlertDialog() {
  const alert = useOs((s) => s.alert);
  const dismiss = useOs((s) => s.dismissAlert);
  const actions = alert?.actions?.length ? alert.actions : [{ label: 'OK', style: 'default' as const }];
  return (
    <AnimatePresence>
      {alert && (
        <motion.div className="absolute inset-0 z-[97] flex items-center justify-center bg-black/35" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div
            role="alertdialog"
            initial={{ scale: 1.15, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            className="material-light w-[270px] overflow-hidden rounded-[14px] text-center text-black"
          >
            <div className="px-4 pb-4 pt-5">
              <div className="text-[17px] font-semibold">{alert.title}</div>
              <div className="mt-1 text-[13px] leading-snug">{alert.message}</div>
            </div>
            <div className={`flex border-t border-black/15 ${actions.length > 2 ? 'flex-col' : ''}`}>
              {actions.map((a, i) => (
                <button
                  key={a.label}
                  className={`flex-1 py-[11px] text-[17px] active:bg-black/5 ${i ? (actions.length > 2 ? 'border-t' : 'border-l') + ' border-black/15' : ''} ${a.style === 'destructive' ? 'text-[#FF3B30]' : 'text-[#007AFF]'} ${a.style === 'cancel' ? 'font-semibold' : ''}`}
                  onClick={() => {
                    dismiss();
                    a.onPress?.();
                  }}
                >
                  {a.label}
                </button>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** During Trian everything turns (slightly) green. */
export function TrianTint() {
  const now = useClock(10_000);
  useOs((s) => s.settings.forceTrian);
  if (!isTrian(now)) return null;
  return <div className="pointer-events-none absolute inset-0 z-[85]" style={{ background: 'rgba(46,224,111,0.09)' }} />;
}
